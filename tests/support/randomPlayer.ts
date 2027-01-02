/** Answers any decision with a random legal choice. Used to fuzz the rules and every card. */
import type { Answer, Decision } from '#engine';
import { nextInt, type RngState, shuffle } from '#engine/rng.ts';

export function randomAnswer(d: Decision, rng: RngState, legal: (a: Answer) => boolean): Answer {
  for (let attempt = 0; attempt < 200; attempt++) {
    const answer = draw(d, rng, attempt);
    if (legal(answer)) return answer;
  }
  throw new Error(`No legal answer found for ${JSON.stringify(d).slice(0, 600)}`);
}

function draw(d: Decision, rng: RngState, attempt: number): Answer {
  const one = <T>(xs: T[]): T => xs[nextInt(rng, xs.length)]!;
  const some = <T>(xs: T[], n: number): T[] => shuffle(rng, xs.slice()).slice(0, n);
  const chance = (p: number): boolean => nextInt(rng, 1000) < p * 1000;
  switch (d.kind) {
    case 'first':
      return { kind: 'first', first: chance(0.5) };
    case 'mulligan':
      return { kind: 'mulligan', cards: d.hand.filter(() => chance(0.3)) };
    case 'ride': {
      if (d.hand.length && (!d.deck.length || chance(0.4))) return { kind: 'ride', uid: one(d.hand) };
      if (d.deck.length && chance(0.97))
        return { kind: 'ride', uid: one(d.deck), ...(d.discard.length && { discard: one(d.discard) }) };
      return { kind: 'ride', uid: null };
    }
    case 'stride':
      return { kind: 'stride', uid: chance(0.95) ? one(d.units) : null };
    case 'main': {
      const options: (() => Answer)[] = [];
      if (d.call.length)
        options.push(() => ({
          kind: 'main',
          do: 'call',
          uid: one(d.call),
          circle: one(['FL', 'FR', 'BL', 'BC', 'BR'] as const),
        }));
      if (d.move.length && chance(0.2))
        options.push(() => {
          const [from, to] = one(d.move);
          return { kind: 'main', do: 'move', from, to };
        });
      for (let i = 0; i < 3; i++) {
        if (d.act.length)
          options.push(() => (({ uid, key }) => ({ kind: 'main', do: 'act', uid, key }))(one(d.act)));
        if (d.order.length) options.push(() => ({ kind: 'main', do: 'order', uid: one(d.order) }));
        if (d.dress.length)
          options.push(() =>
            (({ uid, onto }) => ({
              kind: 'main',
              do: 'dress',
              uid,
              onto: one(onto),
              circle: one(['FL', 'FR', 'BL', 'BC', 'BR'] as const),
            }))(one(d.dress)),
          );
      }
      return options.length && chance(0.8) ? one(options)() : { kind: 'main', do: 'end' };
    }
    case 'battle': {
      if (chance(0.03)) return { kind: 'battle', attacker: null };
      const a = one(d.attackers);
      return {
        kind: 'battle',
        attacker: a.uid,
        target: one(a.targets),
        boost: a.booster !== null && chance(0.85),
      };
    }
    case 'guard': {
      if (d.blitz.length && chance(0.5)) return { kind: 'guard', do: 'blitz', uid: one(d.blitz) };
      const cards = [
        ...some(d.hand, nextInt(rng, 3) + (d.atLeast > 1 ? d.atLeast : 0)),
        ...(chance(0.3) ? some(d.intercept, 1) : []),
      ];
      const company = cards.flatMap((uid) => d.company[uid] ?? []);
      if (company.length && chance(0.5)) cards.push(...some(company, 1));
      return cards.length && chance(0.45)
        ? { kind: 'guard', do: 'guard', cards, target: one(d.targets).uid }
        : { kind: 'guard', do: 'done' };
    }
    case 'cards': {
      // Later attempts lean towards fewer cards, which satisfies almost any extra condition.
      const n = d.min + nextInt(rng, d.max - d.min + 1);
      return { kind: 'cards', cards: some(d.from, attempt > 100 ? d.min : n) };
    }
    case 'circle':
      return { kind: 'circle', circle: one(d.circles) };
    case 'option':
      return {
        kind: 'option',
        picks: d.confirm
          ? [chance(0.8) ? 0 : 1]
          : some(
              d.options.map((_, i) => i),
              d.min + nextInt(rng, d.max - d.min + 1),
            ),
      };
    case 'trigger':
      return { kind: 'trigger', power: one(d.units), ...(d.critical && { critical: one(d.units) }) };
    case 'arrange':
      return { kind: 'arrange', cards: some(d.cards, d.cards.length) };
    case 'stack':
      return { kind: 'stack', pick: nextInt(rng, d.items.length) };
  }
}
