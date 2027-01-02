/**
 * Runs a match. The same state and the same answers always lead to the same place, so a match is stored, resumed and
 * copied as the state of its last quiet moment and the answers since.
 */
import { readAnswer } from './answers.ts';
import type { Beat } from './beats.ts';
import { besideRide, type DeckList, inRideDeck, isStarter } from './deck.ts';
import { type CardDb, Game } from './game.ts';
import type { Answer, Decision, Flow, Question } from './questions.ts';
import { nextInt, seedRng } from './rng.ts';
import { addCard, cloneState, emptyState, type GameState } from './state.ts';
import { playMatch } from './turn.ts';
import { type CardDef, other, type Side } from './types.ts';
import { type PlayerView, viewFor } from './view.ts';

export interface MatchSetup {
  seed: string;
  decks: [DeckList, DeckList];
  /** When left out, a player drawn by lot decides. */
  first?: Side;
  /** Card ids to find on top of each deck, first card first. For tutorials. */
  stack?: [string[], string[]];
}

/** One visible happening, with the match as each watching player sees it right afterwards. */
interface Frame {
  beat: Beat;
  views: [PlayerView | null, PlayerView | null];
}

/** What everybody who was asked at the same moment answered; `null` stands for an answer that is still missing. */
type Round = (Answer | null)[];

/** A match as plain data: how things were at the last moment between two actions, and what was answered since. */
export interface SavedMatch {
  state: GameState;
  since: Round[];
  /** Who then gave up. That is no answer to anything, so it stands on its own. */
  conceded?: Side;
}

export class IllegalAnswer extends Error {}

/** Which players somebody is watching for. Beats and views are only produced for them. */
export type Watching = [boolean, boolean];

export class Match {
  readonly game: Game;
  private readonly flow: Flow;
  private open: { id: number; question: Question; answer: Answer | null }[] = [];
  private decisionId = 0;
  private frames: Frame[] = [];
  /** The last moment between actions, and the answers given since: enough to rebuild the present. A copy has none. */
  private record: SavedMatch | null = null;
  /** Who is being told what happens. This may change at any time. */
  watching: Watching;

  private constructor(saved: SavedMatch, db: CardDb, watching: Watching, isCopy = false) {
    const state = cloneState(saved.state);
    const note = (): void => {
      this.record = { state: cloneState(state), since: [] };
    };
    this.game = new Game(state, db, isCopy ? undefined : note);
    if (!isCopy) note();
    this.watching = watching;
    this.game.watch((beat) => {
      if (this.watching.includes(true)) this.frames.push(frame(this.game, beat, this.watching));
    });
    this.flow = playMatch(this.game);
    this.step(null);
    for (const round of saved.since) {
      for (const [i, slot] of this.open.entries()) slot.answer = round[i] ?? null;
      this.proceed();
    }
    if (saved.conceded !== undefined) this.concede(saved.conceded);
  }

  static create(setup: MatchSetup, db: CardDb, watching: Watching = [false, false]): Match {
    return new Match({ state: initialState(setup, db), since: [] }, db, watching);
  }

  /** Continues a saved match. Any state between two actions can be one, such as one set up by a test. */
  static resume(saved: SavedMatch, db: CardDb, watching: Watching = [false, false]): Match {
    return new Match(saved, db, watching);
  }
  /** What it takes to continue later. Nothing changes it any more. */
  save(): SavedMatch {
    if (!this.record) throw new Error('A copy keeps no record');
    const { since } = this.record;
    const early = this.open.map((o) => o.answer);
    return { ...this.record, since: early.some((answer) => answer) ? [...since, early] : since.slice() };
  }

  /** Everything being asked right now. Empty once the match is over. */
  get decisions(): Decision[] {
    return this.open
      .filter((o) => o.answer === null)
      .map(
        ({ id, question }) =>
          ({ ...question.body, id, side: question.side, source: question.source }) as Decision,
      );
  }
  decisionFor(side: Side): Decision | null {
    return this.decisions.find((d) => d.side === side) ?? null;
  }
  get winner(): Side | null {
    return this.game.s.winner;
  }

  private judge(side: Side, given: Answer): { problem: string } | { problem: null; accept: () => void } {
    const slot = this.open.find((o) => o.question.side === side && o.answer === null);
    if (!slot) return { problem: 'You are not being asked anything.' };
    const answer = readAnswer(given);
    if (!answer) return { problem: 'That answer is malformed.' };
    if (answer.kind !== slot.question.body.kind) return { problem: 'That does not answer the question.' };
    const problem = slot.question.check(answer as never);
    if (problem !== null) return { problem };
    return {
      problem: null,
      accept: () => {
        slot.answer = answer;
      },
    };
  }

  /** Why an answer would be rejected, or `null` if it is legal. */
  whyIllegal(side: Side, answer: Answer): string | null {
    return this.judge(side, answer).problem;
  }

  answer(side: Side, answer: Answer): void {
    const verdict = this.judge(side, answer);
    if (verdict.problem !== null) throw new IllegalAnswer(verdict.problem);
    verdict.accept();
    this.proceed();
  }

  /** Goes on as soon as everybody who was asked has answered. */
  private proceed(): void {
    const answers = this.open.map((o) => o.answer).filter((answer) => answer !== null);
    if (answers.length < this.open.length) return;
    this.record?.since.push(answers);
    // Rules and scripts may do as they like with what they get, so they get a copy of what is on record.
    this.step(answers.map((answer) => readAnswer(answer)!));
  }

  private step(answers: Answer[] | null): void {
    const result = answers === null ? this.flow.next(undefined as never) : this.flow.next(answers);
    this.open =
      result.done || this.game.over
        ? []
        : result.value.map((question) => ({ id: ++this.decisionId, question, answer: null }));
  }

  concede(side: Side): void {
    if (this.game.over) return;
    this.game.finish(other(side), 'concede');
    this.open = [];
    if (this.record) this.record.conceded = side;
  }

  view(side: Side): PlayerView {
    return viewFor(this.game, side, this.decisionFor(side));
  }
  /** Hands over what happened since the last call. */
  takeFrames(): Frame[] {
    const { frames } = this;
    this.frames = [];
    return frames;
  }

  /**
   * An independent copy at the same decision, for trying things out. It knows everything; whoever may not
   * must replace the cards they cannot see with `game.deal` before looking any further. It keeps no record
   * of its own, so it can neither be saved nor copied again.
   */
  fork(): Match {
    return new Match(this.save(), this.game.db, [false, false], true);
  }
}

const frame = (g: Game, beat: Beat, watching: Watching): Frame => ({
  beat,
  views: [watching[0] ? viewFor(g, 0) : null, watching[1] ? viewFor(g, 1) : null],
});

/** Whether a card of the ride deck lies face up there from the beginning, as its note says: "… and this card is put face up". */
const liesOpen = ({ text }: CardDef): boolean =>
  text.some((entry) => /^\(.* ride deck .*, and this card is put face up\)$/.test(entry));

function initialState(setup: MatchSetup, db: CardDb): GameState {
  const rng = seedRng(setup.seed);
  const first = setup.first ?? (nextInt(rng, 2) as Side);
  const state = emptyState(rng, first);
  if (setup.first === undefined) state.undecided = true;
  for (const side of [0, 1] as const) {
    const deck = setup.decks[side];
    const player = state.players[side];
    const add = (def: string, zone: 'deck' | 'ride' | 'gzone'): void => {
      const up = zone === 'deck' || (zone === 'ride' && liesOpen(db.def(def)));
      const more = { up, ...(zone === 'ride' && { home: zone }) };
      player[zone].push(addCard(state, def, side, zone, more));
    };
    for (const id of inRideDeck(deck)) add(id, 'ride');
    const ride = deck.ride.map((id) => db.def(id));
    for (const [id, n] of Object.entries(deck.main))
      for (let i = 0; i < n; i++) add(besideRide(db.def(id), ride).id, 'deck');
    for (const [id, n] of Object.entries(deck.stride ?? {})) for (let i = 0; i < n; i++) add(id, 'gzone');
    const starter = player.ride.find((u) => isStarter(db.def(state.cards[u]!.def)));
    if (starter === undefined) throw new Error(`${deck.name}: the ride deck has no grade 0`);
    player.ride = player.ride.filter((u) => u !== starter);
    player.circles.V = starter;
    Object.assign(state.cards[starter]!, { zone: 'circle', circle: 'V', up: true });
  }
  const g = new Game(state, db);
  for (const side of [0, 1] as const) {
    g.shuffle(side);
    if (setup.stack) g.stackDeck(side, setup.stack[side]);
  }
  return state;
}
