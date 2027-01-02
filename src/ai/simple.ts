/**
 * The obvious way to play: calls whatever fits, attacks with everything and guards when it is about to lose.
 * On easy the computer plays many of its turns like this, and it is the yardstick of `tools/arena.ts`.
 */
import type { Answer, Game, Match, Side } from '#engine';
import { normalCalls } from '#engine/callCost.ts';
import { isPersonaRide } from '#engine/rides.ts';
import { someLegal } from './habits/choices.ts';

/** As few of these cards as give more than `over` shield together; `null` if all of them do not. */
export function shieldFor(g: Game, uids: number[], over: number): number[] | null {
  const cards: number[] = [];
  let missing = over;
  for (const uid of uids.toSorted((a, b) => g.shield(b) - g.shield(a))) {
    if (missing < 0) break;
    cards.push(uid);
    missing -= g.shield(uid);
  }
  return missing < 0 ? cards : null;
}

export function simpleAnswer(match: Match, side: Side): Answer {
  const d = match.decisionFor(side);
  if (!d) throw new Error('Nothing to decide');
  const g = match.game;
  const strongest = (uids: number[]): number => uids.reduce((a, b) => (g.power(b) > g.power(a) ? b : a));
  switch (d.kind) {
    case 'first':
      return { kind: 'first', first: true };
    case 'mulligan':
      return { kind: 'mulligan', cards: d.hand.filter((u) => g.def(u).trigger || g.def(u).grade === 3) };
    case 'ride':
      if (d.deck.length)
        return {
          kind: 'ride',
          uid: d.deck[0]!,
          ...(d.discard.length && { discard: d.discard.reduce((a, b) => (g.grade(b) < g.grade(a) ? b : a)) }),
        };
      return {
        kind: 'ride',
        uid: d.hand.find((u) => isPersonaRide(g, side, u)) ?? null,
      };
    case 'stride':
      return { kind: 'stride', uid: d.units[0]! };
    case 'main': {
      for (const circle of ['FL', 'FR', 'BC', 'BL', 'BR'] as const) {
        if (g.s.players[side].circles[circle] !== null) continue;
        const front = circle.startsWith('F');
        const fits = d.call.filter(
          (u) =>
            !g.def(u).trigger &&
            !g.def(u).sentinel &&
            !g.calledInto(u, null) &&
            (front ? g.grade(u) >= 2 : g.has(u, 'boost')) &&
            normalCalls(g, side, u).includes(circle),
        );
        if (fits.length) return { kind: 'main', do: 'call', uid: strongest(fits), circle };
      }
      return { kind: 'main', do: 'end' };
    }
    case 'battle': {
      const rears = d.attackers.filter((a) => a.uid !== g.vanguard(side));
      const a = rears[0] ?? d.attackers[0]!;
      const vanguard = a.targets.find((t) => g.card(t).circle === 'V');
      return {
        kind: 'battle',
        attacker: a.uid,
        target: vanguard ?? a.targets[0]!,
        boost: a.booster !== null,
      };
    }
    case 'guard': {
      const [target] = d.targets;
      const danger = g.s.players[side].damage.length >= 4 && target && g.card(target.uid).circle === 'V';
      if (!danger || target.cannotBeHit || target.attack < target.defence || g.has(target.uid, 'powerIsSet'))
        return { kind: 'guard', do: 'done' };
      const cards = shieldFor(g, d.hand, target.attack - target.defence + 4999);
      const guard: Answer = { kind: 'guard', do: 'guard', cards: cards ?? [] };
      return cards && match.whyIllegal(side, guard) === null ? guard : { kind: 'guard', do: 'done' };
    }
    case 'cards': {
      const picks = d.suggest.length ? d.suggest : d.from.slice(0, d.intent === 'lose' ? d.min : d.max);
      const answer: Answer = { kind: 'cards', cards: picks };
      if (match.whyIllegal(side, answer) === null) return answer;
      const fits = (cards: number[]): boolean => match.whyIllegal(side, { kind: 'cards', cards }) === null;
      return { kind: 'cards', cards: someLegal(d.from, d.min, d.max, fits) };
    }
    case 'circle':
      return { kind: 'circle', circle: d.circles.find((c) => g.unitAt(d.of, c) === null) ?? d.circles[0]! };
    case 'option':
      if (d.idle) return { kind: 'option', picks: [1] };
      return { kind: 'option', picks: Array.from({ length: Math.max(1, d.min) }, (_, i) => i) };
    case 'trigger':
      return { kind: 'trigger', power: g.vanguard(side), critical: g.vanguard(side) };
    case 'arrange':
      return { kind: 'arrange', cards: d.cards };
    case 'stack':
      return { kind: 'stack', pick: 0 };
  }
}
