/**
 * The tutorial. It is a real match with real cards; the decks are stacked so that every important moment comes
 * up in a good order, the opponent plays along, and short notes say what matters right now (`notes.ts`). The
 * player may still do anything the rules allow, so every note checks the situation it talks about.
 */
import { shieldFor, simpleAnswer } from '#ai/simple.ts';
import type { Answer, AttackOption, Decision, Match } from '#engine';
import { COMPUTER, type Director, HUMAN } from '../director.ts';
import { CHECKS, LESSON_DECK, OPENING, PARTNER_DECK, THEIR_CALLS, THEIR_CRITICAL } from './decks.ts';
import { LIMIT, teacher } from './notes.ts';

/** Some units grow when they attack. */
const GROWTH = 5000;

/**
 * Nobody should lose the match that teaches them the game. The opponent only makes an attack that could end it if
 * the player can stop it, and then the match insists on that. With its vanguard it leaves nothing to chance.
 */
function isFair({ game: g }: Match, { uid, booster }: AttackOption): boolean {
  const isVanguard = uid === g.vanguard(COMPUTER);
  // The cards it checks are known in the planned turns. Later, each of them could be a critical trigger.
  const planned = CHECKS[g.s.turn]?.theirs.filter((def) => def === THEIR_CRITICAL).length;
  const worst = g.critical(uid) + (isVanguard ? (planned ?? g.drive(uid)) : 0);
  const { damage, hand } = g.s.players[HUMAN];
  if (damage.length + worst < LIMIT) return true;
  const power = g.power(uid) + (booster === null ? 0 : g.power(booster)) + GROWTH;
  return !isVanguard && shieldFor(g, hand, power - g.power(g.vanguard(HUMAN))) !== null;
}

/**
 * Keeps the decks in step with the plan, whatever the player has done so far. Again with every question of a main
 * phase, because cards may have been drawn since.
 */
function prepare({ game: g }: Match): void {
  const plan = g.s.phase === 'main' && CHECKS[g.s.turn];
  if (!plan) return;
  g.stackDeck(HUMAN, plan.yours);
  g.stackDeck(COMPUTER, plan.theirs);
}

/**
 * Close to losing, the opponent guards for as long as the player has not reached grade 3. After that it still tries to
 * stop everybody but the vanguard, whose last blow is the best one.
 */
function holdsOn({ game: g }: Match): boolean {
  const { damage } = g.s.players[COMPUTER];
  const [attacker, vanguard] = [g.s.battle!.attacker, g.vanguard(HUMAN)];
  return g.s.turn <= 4
    ? damage.length >= LIMIT - 2
    : attacker !== vanguard && !g.card(vanguard).rest && damage.length + g.critical(attacker) >= LIMIT;
}

function opponent(match: Match): Answer {
  prepare(match);
  const { game: g } = match;
  const d = match.decisionFor(COMPUTER)!;
  const me = g.s.players[COMPUTER];
  if (d.kind === 'mulligan') return { kind: 'mulligan', cards: [] };
  if (d.kind === 'option' && d.confirm) return { kind: 'option', picks: [1] };
  if (d.kind === 'main') {
    for (const [def, circle] of THEIR_CALLS[g.s.turn] ?? []) {
      const uid = d.call.find((u) => g.card(u).def === def);
      if (uid !== undefined && me.circles[circle] === null) return { kind: 'main', do: 'call', uid, circle };
    }
    return { kind: 'main', do: 'end' };
  }
  if (d.kind === 'battle') {
    const vanguard = g.vanguard(COMPUTER);
    const fair = d.attackers.filter((x) => isFair(match, x));
    const a = fair.find((x) => x.uid === vanguard) ?? fair[0];
    if (!a) return { kind: 'battle', attacker: null };
    const target = a.targets.find((t) => t === g.vanguard(HUMAN)) ?? a.targets[0]!;
    return { kind: 'battle', attacker: a.uid, target, boost: a.booster !== null };
  }
  if (d.kind === 'guard') {
    const [t] = d.targets;
    const isHit = t?.uid === g.vanguard(COMPUTER) && t.attack >= t.defence;
    const cards = isHit && holdsOn(match) ? shieldFor(g, d.hand, t.attack - t.defence) : null;
    return cards ? { kind: 'guard', do: 'guard', cards } : { kind: 'guard', do: 'done' };
  }
  return simpleAnswer(match, COMPUTER);
}

/** Exchanging cards and ordering abilities can wait until the basics are clear. */
function skip(_: Match, d: Decision): Answer | null {
  if (d.kind === 'mulligan') return { kind: 'mulligan', cards: [] };
  if (d.kind === 'stack') return { kind: 'stack', pick: 0 };
  return null;
}

/** `told` names the notes that have been given before the match was interrupted. */
export function lesson(told: string[] = []): Director {
  const { notes, objection, told: toldNow } = teacher(told);
  return {
    startsThere: true,
    setup: { decks: [LESSON_DECK, PARTNER_DECK], seed: 'guided-match', first: COMPUTER, stack: OPENING },
    opponent,
    skip,
    notes: (match, d) => {
      prepare(match);
      return notes({ g: match.game, d });
    },
    objection: ({ game: g }, d, answer) => objection({ g, d }, answer),
    told: toldNow,
  };
}
