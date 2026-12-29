/** One match on screen: what is shown, what is asked, and what the player has prepared as an answer. */
import { createStore } from 'zustand/vanilla';
import type { Answer, Decision, DecisionKind, PlayerView } from '#engine';
import type { ConnectionStatus, MatchClient, Note, Update } from '#match/protocol.ts';
import { useSettings } from '../../state/settings.ts';
import { Board } from '../core/board.ts';
import type { Pose } from '../core/frame.ts';
import { type LogLine, sentenceFor } from '../core/log.ts';
import type { AbilityBeat, Moment } from '../core/pace.ts';
import { Playback } from '../core/playback.ts';
import { DOUBLE_CLICK } from '../core/presses.ts';
import { BLANK_STORY, continueStory, type Story } from '../core/story.ts';
import { automatic } from '../modes/automatic.ts';
import { forecast } from '../modes/battle.ts';
import { modeFor, startDraft } from '../modes/index.ts';
import { dropCard, placesFor, tapCard, tapPlace } from '../modes/touch.ts';
import {
  type Action,
  type Draft,
  type Goal,
  isAbout,
  type Move,
  NOTHING,
  type Q,
  type Target,
} from '../modes/types.ts';

export interface MatchState {
  /** What is on the table right now. */
  view: PlayerView | null;
  /** The happening being shown, or `null` once everything has been. */
  moment: Moment | null;
  /** Goes up with every moment, so that two equal ones can be told apart. */
  tick: number;
  /** How many times faster than usual it runs, because the player has seen enough. */
  haste: number;
  /** What you are being asked. */
  decision: Decision | null;
  draft: Draft;
  /** The attack you have decided on, until it is announced. Your units rest first, which must not look like a no. */
  plan: { held: number; target: number; attack: number } | null;
  /** The ability that everything that happens now comes from. */
  cause: AbilityBeat | null;
  /** An answer is on its way; everything stays put until the match replies. */
  sent: boolean;
  /** The opponent is deciding. */
  waiting: boolean;
  /** Why your last answer was not accepted. */
  problem: string | null;
  /** In the tutorial: what there is to say about the question, one after the other. */
  notes: Note[];
  status: ConnectionStatus;
  log: LogLine[];
  story: Story;
  /** How many decisions can be taken back. */
  past: number;
  /** One has been taken back, so the match is only for practice. */
  practice: boolean;
}

/** What has been written about the match up to some moment. */
type Page = Pick<MatchState, 'log' | 'story'>;
const BLANK_PAGE: Page = { log: [], story: BLANK_STORY };

/** The player has just answered. A question that is settled without them never gets as far as the screen. */
export const hasAnswered = ({ sent, decision }: MatchState): boolean => sent && decision !== null;

/** There is a decision to take back. A match that is over stays so. */
export const canUndo = ({ past, view }: MatchState): boolean => past > 0 && view?.winner === null;

/** Something the player did before the match was ready for it. */
interface Early {
  kind: DecisionKind;
  until: number;
  redo: () => void;
}
const EARLY_FOR = 2500;
/** Somebody who has been hurrying the show along has to pause this long before a press means anything else again. */
const PAUSE = 400;
const LOG_LENGTH = 400;

/** What the rules or a player do, and not an ability. */
const STEPS = new Set<string>(['turn', 'phase', 'attack', 'check', 'outcome', 'over']);
const OWN_MOVES = new Set<string | null>(['ride', 'normal', 'guard', 'intercept', 'check', 'damage']);
/** Whatever happens is the doing of the ability used last, until the match itself goes on. */
function causeOf({ beat, above }: Moment, before: AbilityBeat | null): AbilityBeat | null {
  if (beat.t === 'ability') return beat;
  // A unit that has to go because another one is called to its circle is no ability's doing either.
  const goesOn = STEPS.has(beat.t) || (beat.t === 'move' && OWN_MOVES.has(beat.why)) || above !== null;
  return goesOn ? null : before;
}

function planOf({ d, board }: Q, answer: Answer): MatchState['plan'] {
  if (d.kind !== 'battle' || answer.kind !== 'battle' || answer.target === undefined) return null;
  const { attacker, target, boost = false } = answer;
  const option = d.attackers.find(({ uid }) => uid === attacker);
  return option ? { held: option.uid, target, attack: forecast(board, option, target, boost).attack } : null;
}

/** Whether the player is helped with guarding: if they want to be, and the room they play in allows it. */
export const hasGuardHelp = ({ guardHelp }: { guardHelp: boolean }, { rules }: MatchClient): boolean =>
  guardHelp && rules?.guardHelp !== false;

/** A note that asks for nothing has to be read before anything else can be done. */
export const isInTheWay = (note: Note | undefined): note is Note => note !== undefined && !note.task;

export class ShownMatch {
  readonly client: MatchClient;
  readonly store = createStore<MatchState>(() => ({
    view: null,
    moment: null,
    tick: 0,
    haste: 1,
    decision: null,
    draft: NOTHING,
    plan: null,
    cause: null,
    sent: false,
    waiting: true,
    problem: null,
    notes: [],
    status: 'live',
    ...BLANK_PAGE,
    past: 0,
    practice: false,
  }));
  /** Where cards were last seen outside the table, so that they can start their way from there. */
  readonly origins = new Map<number, Pose>();
  /** Lets an open tray note where its cards lie before it disappears. */
  beforeAnswer: (() => void) | null = null;
  private readonly playback: Playback;
  private readonly stop: (() => void)[] = [];
  private early: Early | null = null;
  /** The question you answered last. */
  private answered: Q | null = null;
  private pressedAt = Number.NEGATIVE_INFINITY;
  private hurriedAt = Number.NEGATIVE_INFINITY;
  private lines = 0;
  /** Up to where the match was written down at each decision, by how many there had been before it. */
  private readonly pages = new Map<number, Page>();
  /** A decision is being taken back. Whatever arrives until that is done has never happened. */
  private returning = false;

  constructor(client: MatchClient) {
    this.client = client;
    this.playback = new Playback({
      record: (step, before) => {
        const sentence = sentenceFor(step, before, client.players);
        this.store.setState((s) => ({
          story: continueStory(s.story, step),
          ...(sentence && { log: [...s.log, { ...sentence, id: ++this.lines }].slice(-LOG_LENGTH) }),
        }));
      },
      show: (moment, haste) =>
        this.store.setState((s) => ({
          view: moment.view,
          moment,
          tick: s.tick + 1,
          haste,
          decision: null,
          draft: NOTHING,
          plan: moment.beat.t === 'pose' ? s.plan : null,
          cause: causeOf(moment, s.cause),
          sent: false,
          problem: null,
        })),
      hasten: (haste) => this.store.setState({ haste }),
      settle: (update) => this.settle(update),
      now: () => performance.now(),
      after: (ms, run) => {
        const timer = setTimeout(run, ms);
        return () => clearTimeout(timer);
      },
      speed: () => useSettings.getState().speed,
    });
  }

  /** Starts listening. Returns a function that stops everything again. */
  start(): () => void {
    this.store.setState({ status: this.client.status });
    this.stop.push(
      this.client.onStatus((status) => this.store.setState({ status })),
      this.client.subscribe((update) => this.hear(update)),
    );
    return () => {
      for (const stop of this.stop.splice(0)) stop();
      this.playback.dispose();
    };
  }

  private hear(update: Update): void {
    if (this.returning && !update.undone) return;
    this.returning = false;
    this.store.setState({ past: update.past ?? 0, practice: update.practice ?? false });
    this.playback.push(update);
  }

  /** Turns back to where a decision that has been taken back was made, or marks how far things have come. */
  private turnPage({ past = 0, undone }: Update): Page {
    const { log, story } = this.store.getState();
    const page = undone ? (this.pages.get(past) ?? BLANK_PAGE) : { log, story };
    this.pages.set(past, page);
    return page;
  }

  private settle(update: Update): void {
    const { view, decision, waiting, refused, undone, notes } = update;
    const board = new Board(view, this.client.players);
    // Whoever has come back to a decision wants to make it themselves.
    const settled =
      decision && !refused && !undone && !notes?.length ? this.settledAnswer(decision, board) : null;
    const page = this.turnPage(update);
    this.store.setState((s) => ({
      ...page,
      view,
      moment: null,
      tick: s.tick + 1,
      haste: 1,
      waiting,
      sent: settled !== null,
      problem: refused ?? null,
      plan: null,
      cause: null,
      decision: settled ? null : decision,
      // After a refusal the player goes on from where they were.
      draft:
        refused && s.decision?.id === decision?.id
          ? s.draft
          : decision
            ? startDraft(decision, board)
            : NOTHING,
      // They are not given again with an answer that was refused.
      ...(!refused && { notes: notes ?? [] }),
    }));
    if (settled) {
      this.client.answer(settled, true);
      return;
    }
    const { early } = this;
    this.early = null;
    if (decision && early && early.kind === decision.kind && performance.now() < early.until) early.redo();
  }

  /** The answer to a question that is settled without the player. `null` if they have to decide. */
  private settledAnswer(decision: Decision, board: Board): Answer | null {
    const settings = useSettings.getState();
    return automatic(decision, board, { ...settings, guardHelp: hasGuardHelp(settings, this.client) });
  }

  // ── Reading ──────────────────────────────────────────────────────────────────────────────────

  /** The open question with everything needed to work on it, unless something else has to be done first. */
  question(): Q | null {
    const { decision, draft, view, sent, notes } = this.store.getState();
    if (!decision || !view || sent || isInTheWay(notes[0])) return null;
    return { d: decision, draft, board: new Board(view, this.client.players) };
  }
  /** The question everything on its way to the screen leads to, unless it will be settled without the player. */
  private questionAhead(): Q | null {
    const { ahead } = this.playback;
    if (!ahead?.decision || ahead.notes?.length) return null;
    const board = new Board(ahead.view, this.client.players);
    if (this.settledAnswer(ahead.decision, board)) return null;
    return { d: ahead.decision, draft: startDraft(ahead.decision, board), board };
  }
  /**
   * Where a card could be dragged, now or in a moment: while things are still moving the next question counts,
   * and as long as that is unknown, the one that has just been answered.
   */
  goalsFor(uid: number): Goal[] {
    if (isInTheWay(this.store.getState().notes[0])) return [];
    const q = this.question() ?? this.questionAhead() ?? (this.expecting ? this.answered : null);
    return q ? placesFor(q, uid) : [];
  }
  /** You have just acted and it is still your turn, so the next question is about to come. */
  private get expecting(): boolean {
    const { view, sent, moment } = this.store.getState();
    return view !== null && view.active === view.you && (sent || moment !== null);
  }

  // ── Doing ────────────────────────────────────────────────────────────────────────────────────

  /** A card was tapped. Returns `false` if that means nothing now, so that it can be looked at instead. */
  tap(uid: number): boolean {
    const q = this.question();
    if (!q)
      return this.soon(
        (ahead) => tapCard(ahead, uid) !== null,
        () => this.tap(uid),
      );
    return this.move(tapCard(q, uid));
  }

  /** An empty circle or another place was tapped. */
  tapPlace(at: Target): boolean {
    const q = this.question();
    return q !== null && this.move(tapPlace(q, at));
  }

  /**
   * A card is picked up to be dragged. Returns `false`, and changes nothing, if it can go nowhere. Whatever was about
   * to be put somewhere is put back, so that a unit that would have boosted can attack on its own.
   */
  pickUp(uid: number): boolean {
    const q = this.question();
    if (!q) return this.goalsFor(uid).length > 0;
    const { held } = q.draft;
    const free = {
      ...q,
      draft: held === null || held === uid ? { ...q.draft, fork: null, aim: null } : startDraft(q.d, q.board),
    };
    if (!placesFor(free, uid).length) return false;
    this.change(free.draft);
    // An attacker is chosen at once, and shows what it would do.
    if (isAbout(free, 'battle') && free.draft.held !== uid) this.move(modeFor(free).tap(uid));
    return true;
  }

  /** A card was dragged to a place. Returns whether it may stay there for now. */
  drop(uid: number, at: Target): boolean {
    const q = this.question();
    if (!q)
      return this.soon(
        (ahead) => dropCard(ahead, uid, at) !== null,
        () => this.drop(uid, at),
      );
    const move = dropCard(q, uid, at);
    this.move(move);
    return move !== null && 'answer' in move;
  }

  /**
   * Input that comes while things are still moving is not lost: if it fits the question that is on its way,
   * the rest of the show is skipped and it is carried out; if that question has not arrived yet, it waits.
   */
  private soon(fits: (ahead: Q) => boolean, redo: () => boolean): boolean {
    const ahead = this.questionAhead();
    if (ahead) {
      if (!fits(ahead)) return false;
      this.playback.flush();
      return redo();
    }
    if (!this.expecting || !this.answered || !fits(this.answered)) return false;
    this.early = { kind: this.answered.d.kind, until: performance.now() + EARLY_FOR, redo };
    return true;
  }

  /**
   * A button was pressed. Neither the second half of a double click nor the last of many impatient presses may answer
   * what has only just been asked.
   */
  press({ move, off, look }: Pick<Action, 'move' | 'off' | 'look'>): void {
    if (off || !this.question() || this.hurryOn()) return;
    const now = performance.now();
    if (now - this.pressedAt < DOUBLE_CLICK) return;
    this.pressedAt = now;
    // The button now asks whether that was meant, and somebody who hammers on a key has not read that either.
    if (look === 'main' && move && 'draft' in move) this.hurriedAt = now;
    this.move(move);
  }
  /** Presses the main button, as Enter and Space do. */
  pressMain(): boolean {
    const q = this.question();
    const action =
      q &&
      modeFor(q)
        .actions()
        .find((a) => a.look === 'main');
    if (!action) return false;
    this.press(action);
    return true;
  }

  /** Returns `false` if there was nothing to do. */
  move(move: Move): boolean {
    if (!move) return false;
    if ('answer' in move) this.answer(move.answer);
    else this.change(move.draft);
    return true;
  }
  private change(draft: Partial<Draft>): void {
    this.store.setState((s) => ({ draft: { ...s.draft, ...draft }, problem: null }));
  }
  private answer(answer: Answer): void {
    const q = this.question();
    if (!q) return;
    this.answered = q;
    this.beforeAnswer?.();
    this.store.setState({ sent: true, plan: planOf(q, answer) });
    this.client.answer(answer);
  }

  /** Takes back whatever has been prepared. Returns `false` if there was nothing. */
  cancel(): boolean {
    const q = this.question();
    if (!q) return false;
    const fresh = startDraft(q.d, q.board);
    if (JSON.stringify(q.draft) === JSON.stringify(fresh)) return false;
    this.store.setState({ draft: fresh, problem: null });
    return true;
  }

  /** Takes back the last decision that has been answered. What has come of it need not be seen to the end. */
  undo(): void {
    if (this.returning || !canUndo(this.store.getState())) return;
    this.returning = true;
    this.early = null;
    this.playback.dispose();
    this.store.setState({
      moment: null,
      decision: null,
      draft: NOTHING,
      plan: null,
      cause: null,
      sent: true,
      waiting: true,
      problem: null,
    });
    this.client.undo?.();
  }

  /** The note has been read, or done. A second tap must not press what comes to light beneath it. */
  nextNote(): void {
    this.pressedAt = performance.now();
    this.store.setState(({ notes }) => ({ notes: notes.slice(1) }));
  }

  // ── Watching ─────────────────────────────────────────────────────────────────────────────────

  /** Something is still being shown. */
  get playing(): boolean {
    return this.playback.busy;
  }
  /** On to the next thing there is to see. Returns `false` if there is nothing. */
  next(): boolean {
    if (!this.playing) return false;
    this.hurriedAt = performance.now();
    this.playback.next();
    return true;
  }
  /** One more press of somebody who hurries the show along. Returns `false` if nobody does, or has paused since. */
  hurryOn(): boolean {
    const now = performance.now();
    if (now - this.hurriedAt >= PAUSE) return false;
    // As long as the presses go on, so does the impatience.
    this.hurriedAt = now;
    return true;
  }
  /** Everything passes quickly for as long as a key or a finger is held down. */
  rush(on: boolean): void {
    if (on) this.hurriedAt = performance.now();
    this.playback.rush(on);
  }
  /** This card is held up large at the moment. */
  isShowing(uid: number): boolean {
    return this.store.getState().moment?.feature.some((card) => card.uid === uid) ?? false;
  }
  /** Which card this is, if it may be read: not one that nobody knows, and not one that is still being turned over. */
  readable(uid: number): string | undefined {
    const { view, moment } = this.store.getState();
    return moment?.concealed === uid ? undefined : view?.cards[uid]?.def;
  }

  concede(): void {
    this.client.concede();
  }
}
