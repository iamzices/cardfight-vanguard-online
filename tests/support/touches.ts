/**
 * Players who can only do what the table offers: tap, drag and press, as the interface understands it. This finds
 * out whether everything that is offered is allowed, and whether everything that is allowed can be done.
 */
import { Board } from '#app/match/core/board.ts';
import { type GuardSum, guardSum } from '#app/match/core/guard.ts';
import { pickOption } from '#app/match/modes/choices.ts';
import { modeFor, startDraft } from '#app/match/modes/index.ts';
import { dropCard, placesFor, tapCard, tapPlace } from '#app/match/modes/touch.ts';
import { isAbout, type Move, type Q, type Target, targetKey } from '#app/match/modes/types.ts';
import { cardDb } from '#cards';
import { type Answer, type Decision, type DeckList, Match, type PlayerView } from '#engine';
import type { Game } from '#engine/game.ts';
import { nextInt, seedRng } from '#engine/rng.ts';
import type { PlayerInfo } from '#match/protocol.ts';
import { randomAnswer } from './randomPlayer.ts';

const NOBODY: PlayerInfo = { name: '', nation: 'dragon-empire', deckName: '', cover: '' };

/** The question as it is when it appears on the screen. */
export function questionOf(d: Decision, view: PlayerView): Q {
  const board = new Board(view, [NOBODY, NOBODY]);
  return { d, board, draft: startDraft(d, board) };
}

interface Touch {
  what: string;
  move: Exclude<Move, null>;
}

/** Everything that can be touched and leads somewhere, with these cards and with whatever is not a card. */
function touchesOf(q: Q, cards: Iterable<number>): Touch[] {
  const touches: Touch[] = [];
  const add = (what: string, move: Move): void => {
    if (move) touches.push({ what, move });
  };
  const at = (target: Target): string => targetKey(target);
  for (const uid of cards) {
    add(`tap ${uid}`, tapCard(q, uid));
    for (const goal of placesFor(q, uid)) add(`drag ${uid} to ${at(goal.at)}`, dropCard(q, uid, goal.at));
  }
  for (const goal of placesFor(q, q.draft.held)) add(`tap ${at(goal.at)}`, tapPlace(q, goal.at));
  for (const { label, say = label, off, move } of modeFor(q).actions()) {
    if (!say.startsWith(label)) throw new Error(`"${label}" is read out as "${say}"`);
    if (!off) add(`press ${label}`, move);
  }
  for (const [i, { move }] of modeFor(q).abilities().entries()) add(`pick ${i}`, move);
  if (isAbout(q, 'option') && !q.d.confirm)
    for (const i of q.d.options.keys()) add(`pick ${i}`, pickOption(q, i));
  return touches;
}

const touched = (q: Q, { move }: Touch): Q =>
  'draft' in move ? { ...q, draft: { ...q.draft, ...move.draft } } : q;

/** The same text for answers that mean the same: the order in which cards are named hardly ever matters. */
function meaning(d: Decision, answer: Answer): string {
  // Two units trade places, whichever of them is named.
  if (answer.kind === 'main' && answer.do === 'move')
    return `move ${[answer.from, answer.to].toSorted().join(' and ')}`;
  // A critical trigger that has no power to give only asks who gets the critical.
  if (answer.kind === 'trigger' && d.kind === 'trigger' && d.critical && !d.power)
    return `critical ${answer.critical}`;
  const parts = Object.entries(answer).map(([key, value]) => [
    key,
    Array.isArray(value) && answer.kind !== 'arrange' ? value.toSorted((a, b) => a - b) : value,
  ]);
  return JSON.stringify(parts.sort(([a], [b]) => (a < b ? -1 : 1)));
}

/** Cards that have to be touched for an answer, or may have to be. */
function cardsFor({ d, draft, board }: Q, answer: Answer): Set<number> {
  const cards = new Set([...draft.cards, ...(draft.held === null ? [] : [draft.held])]);
  for (const value of Object.values(answer).flat()) if (typeof value === 'number') cards.add(value);
  if (answer.kind !== 'main' || d.kind !== 'main') return cards;
  // Units take part in a move without being named.
  if (answer.do === 'move')
    for (const uid of Object.values(board.mine.circles)) if (uid !== null) cards.add(uid);
  // What lies beneath is settled by exchanging one set of units for another.
  if (answer.do === 'dress')
    for (const { uid, onto } of d.dress)
      if (uid === answer.uid) for (const unit of onto.flat()) cards.add(unit);
  return cards;
}

/** Whether touching one thing after the other can lead to this answer. */
export function canGive(start: Q, wanted: Answer): boolean {
  const cards = cardsFor(start, wanted);
  const goal = meaning(start.d, wanted);
  const seen = new Set<string>();
  const open = [start];
  for (let q = open.pop(); q; q = open.pop())
    for (const touch of touchesOf(q, cards)) {
      const { move } = touch;
      if ('answer' in move) {
        if (meaning(start.d, move.answer) === goal) return true;
        continue;
      }
      const next = touched(q, touch);
      const key = JSON.stringify(next.draft);
      if (!seen.has(key)) open.push(next);
      seen.add(key);
    }
  return false;
}

/**
 * Holds what the meter says about a guard against what then becomes of the attack. Abilities may change everything in
 * between; an attack that they leave alone has to end as promised.
 */
class Referee {
  /** Attacks that have been compared. */
  compared = 0;
  private readonly game: Game;
  private promise: { sums: GuardSum[]; since: number } | null = null;

  constructor(game: Game) {
    this.game = game;
    game.watch((beat) => {
      if (beat.t === 'outcome') this.compare(beat.hits);
    });
  }

  /** The player has answered. Unless more is asked, this is how the attack is met. */
  hear({ d, board }: Q<'guard'>, answer: Answer): void {
    if (answer.kind !== 'guard') return;
    const cards = answer.do === 'guard' ? answer.cards : [];
    // Orders do as they like, and whether a perfect guard is paid for is another question.
    const open = answer.do === 'blitz' || cards.some((uid) => board.def(uid)?.sentinel);
    const target = answer.do === 'guard' ? (answer.target ?? d.targets[0]?.uid) : undefined;
    const sums = d.targets.map(({ uid }) => guardSum(d, board, uid === target ? cards : [], uid));
    this.promise = open ? null : { sums, since: this.game.s.serial };
  }

  private compare(hits: number[]): void {
    const { game, promise } = this;
    const { battle, mods } = game.s;
    this.promise = null;
    if (!promise || !battle || battle.attackerLeft) return;
    const found = battle.revealed.flatMap(({ trigger }) => trigger ?? []);
    /** The power that the attacker has got from them. */
    const gained = mods
      .filter((m) => m.trigger && m.id > promise.since && m.on.includes(battle.attacker))
      .reduce((sum, m) => sum + (m.give?.power ?? 0), 0);
    for (const { target, attack, total, checks, triggerPower, brokenBy, over, untouchable } of promise.sums) {
      const wrong = (what: string): Error =>
        new Error(`${what}: ${attack} against ${total}, with ${checks} checks for ${triggerPower}`);
      if (found.includes('over')) {
        if (!over && !untouchable) throw wrong('An over trigger that could not be there');
        continue;
      }
      if (gained > found.length * triggerPower) throw wrong(`${found.length} triggers gave ${gained}`);
      const isUntouched =
        game.attackPower() - gained === attack &&
        game.defencePower(target) === total &&
        game.has(target, 'cannotBeHit') === untouchable &&
        battle.drivesDone === checks;
      if (!isUntouched || !battle.targets.includes(target)) continue;
      this.compared++;
      // A trigger may give less than the most it could, or go to another unit.
      const could = brokenBy !== null && found.length >= brokenBy;
      const must = brokenBy !== null && gained >= brokenBy * triggerPower;
      const isHit = hits.includes(target);
      if (isHit ? !could : must)
        throw wrong(`${found.length} triggers gave ${gained}, and it ${isHit ? 'hit' : 'did not hit'}`);
    }
  }
}

/** After this many touches the player makes up their mind: a guard that is not enough has to be confirmed at once. */
const FIDGETING = 100;
/** More touches than anybody needs for one answer. */
const PATIENCE = 400;

/**
 * Plays a whole match by touching things at random. Throws at the first thing that is wrong with what is offered or
 * promised. Returns how many attacks went the way the meter had said.
 */
export function playByTouch(decks: [DeckList, DeckList], seed: string): number {
  const match = Match.create({ seed, decks }, cardDb);
  const referee = new Referee(match.game);
  const rng = seedRng(`${seed}/touches`);
  while (match.winner === null) {
    const d = match.decisions[0]!;
    const { side } = d;
    const refusal = (answer: Answer): string | null => match.whyIllegal(side, answer);
    const problem = (what: string): Error => new Error(`${what}\n${JSON.stringify(d).slice(0, 900)}`);
    const start = questionOf(d, match.view(side));
    const wanted = randomAnswer(d, rng, (answer) => refusal(answer) === null);
    if (!canGive(start, wanted)) throw problem(`There is no way to answer ${JSON.stringify(wanted)}`);

    const cards = Object.keys(start.board.view.cards).map(Number);
    let answer: Answer | null = null;
    for (let q = start, n = 0; !answer; n++) {
      const touches = touchesOf(q, cards);
      if (!touches.length || n > PATIENCE) throw problem(`Stuck with ${JSON.stringify(q.draft)}`);
      for (const { what, move } of touches) {
        const reason = 'answer' in move && refusal(move.answer);
        if (reason) throw problem(`Offered but refused: ${what}, ${JSON.stringify(move)} (${reason})`);
      }
      const buttons = touches.filter(({ what }) => what.startsWith('press'));
      const wished = n > FIDGETING && buttons.length ? buttons : touches;
      const touch = wished[nextInt(rng, wished.length)]!;
      if ('answer' in touch.move) answer = touch.move.answer;
      else q = touched(q, touch);
    }
    if (d.kind === 'guard') referee.hear(start as Q<'guard'>, answer);
    match.answer(side, answer);
  }
  return referee.compared;
}
