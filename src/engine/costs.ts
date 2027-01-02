/** Everything that can follow [COST]. Combine freely: `cost: [counterBlast(1), discard(1)]`. */
import type { Cost } from './abilities.ts';
import type { Ctx } from './ctx.ts';
import type { Filter } from './filter.ts';
import { costLabel, discardsFor, payAll, payable, pricesOf } from './paying.ts';
import { ask, type Flow, type Price, type Verb } from './questions.ts';
import type { Discount, EventOf, Flag, Modifier, Resource, Saving } from './state.ts';
import type { Zone } from './types.ts';
import { leastValuable } from './worth.ts';

/**
 * "A card", "2 rear-guards", "up to 3 cards", "one or more orders": how many a cost takes. Its words stand on the main
 * button, next to the card with its whole text. So they leave out which cards may be taken, and stay short.
 */
export function howMany(what: 'card' | 'rear-guard' | 'order', min: number, max = min): string {
  if (max === 1) return `${what === 'order' ? 'an' : 'a'} ${what}`;
  if (max === min) return `${min} ${what}s`;
  if (max === Number.POSITIVE_INFINITY) return `${min <= 1 ? 'one' : min} or more ${what}s`;
  return min <= 1 ? `up to ${max} ${what}s` : `${min} to ${max} ${what}s`;
}
const cards = (n: number): string => howMany('card', n);
const units = (n: number): string => howMany('rear-guard', n);
/** What cards count for altogether, where some of them count for more than one. */
const total = (uids: number[], of: (uid: number) => number): number => uids.reduce((n, u) => n + of(u), 0);

/** What reduces the cost of this ability: on its own card, and through effects on it. */
function discounts(c: Ctx, resource: Saving): { amount: number; mods: Modifier[] } {
  const { g, self, me, ref } = c;
  // Only the abilities printed on a card get cheaper, not ones it has been given.
  if (ref.def !== g.card(self).def) return { amount: 0, mods: [] };
  const ability = g.ability(ref);
  const kind = ability?.kind === 'act' || ability?.kind === 'play' ? ability.kind : 'auto';
  const fused = c.turn('fusing') > 0;
  const fits = (d: Discount): boolean => (!d.kind || d.kind === kind) && (!d.fused || fused);
  const kin = g.rules(me).discounts.filter(({ of }) => c.is(self, of));
  const own = [...[...g.values(self).discounts, ...kin].filter(fits), ability?.options.less?.(c) ?? {}];
  const isHere = (m: Modifier): boolean =>
    m.on.includes(self) || (!!m.kin && m.side === me && c.is(self, m.kin));
  return {
    amount: own.reduce((sum, d) => sum + (d[resource] ?? 0), 0),
    mods: g.s.mods.filter((m) => m.discount?.[resource] && fits(m.discount) && isHere(m)),
  };
}
const sumOf = (mods: Iterable<Modifier>, resource: Saving): number =>
  [...mods].reduce((sum, m) => sum + (m.discount![resource] ?? 0), 0);
/** How much less of a resource this ability costs. */
function saving(c: Ctx, resource: Saving): number {
  if (c.savings) return c.savings[resource] ?? 0;
  const { amount, mods } = discounts(c, resource);
  return amount + sumOf(mods, resource);
}
const left = (c: Ctx, n: number, resource: Saving): number => Math.max(0, n - saving(c, resource));

/** What a price calls them. */
export const PRICE: Record<Saving, keyof Price> = {
  counter: 'counter',
  soul: 'fromSoul',
  energy: 'energy',
  gauge: 'gauge',
  discard: 'fromHand',
  damage: 'damage',
};
/**
 * Two orders that are played together have one cost, so whatever reduces one of them reduces the total: what the first
 * has no use for is left for the second.
 */
export function addUp(parts: readonly { c: Ctx; cost: Cost[] | undefined }[]): void {
  const all = (Object.keys(PRICE) as Saving[]).map((resource) => {
    const found = parts.map(({ c }) => discounts(c, resource));
    const mods = new Set(found.flatMap((each) => each.mods));
    return { resource, rest: found.reduce((sum, { amount }) => sum + amount, sumOf(mods, resource)) };
  });
  for (const { c, cost = [] } of parts) {
    c.savings = {};
    const printed = cost.map((x) => x.needs?.(c) ?? {});
    const shares = all.map((each) => {
      const price = printed.reduce((sum, need) => sum + (need[PRICE[each.resource]] ?? 0), 0);
      const share = Math.min(each.rest, price);
      each.rest -= share;
      return [each.resource, share] as const;
    });
    c.savings = Object.fromEntries(shares);
  }
}

/** Ends reductions that only work once. */
function spend(c: Ctx, resource: Saving): void {
  const once = discounts(c, resource).mods.filter((m) => m.once);
  if (once.length) c.g.expire((m) => once.includes(m));
}
const announce = (c: Ctx, what: EventOf<'paid'>['what'], amount: number, cards: number[]): void =>
  c.g.emit({ type: 'paid', uid: c.self, side: c.me, what, amount, cards, by: c.cause });
/** Announces a payment and uses up reductions that only work once. */
function settle(c: Ctx, what: Resource, amount: number, cards: number[] = []): void {
  spend(c, what);
  if (amount > 0) announce(c, what, amount, cards);
}
const describe =
  (word: string, n: number, resource: Resource) =>
  (c: Ctx): string => {
    const amount = left(c, n, resource);
    return amount ? `${word} ${amount}` : '';
  };

export const counterBlast = (n: number): Cost => ({
  label: `Counter-Blast ${n}`,
  describe: describe('Counter-Blast', n, 'counter'),
  needs: (c) => ({ counter: left(c, n, 'counter') }),
  can: (c) => c.damage({ up: true }).length >= left(c, n, 'counter'),
  pay: (c) => {
    const amount = left(c, n, 'counter');
    // Which damage is turned hardly ever matters, so nobody is asked; what may be needed face up stays.
    c.g.turnFace(leastValuable(c.g, c.damage({ up: true }), amount), false);
    settle(c, 'counter', amount);
  },
});

export const soulBlast = (
  n: number,
  filter?: Filter,
  options: { distinct?: 'grade' | 'name' } = {},
): Cost => ({
  label: `Soul-Blast ${n}`,
  describe: describe('Soul-Blast', n, 'soul'),
  needs: (c) => ({ fromSoul: left(c, n, 'soul') }),
  can: (c) => c.choosable(c.movable(c.soul(filter)), options.distinct) >= left(c, n, 'soul'),
  *pay(c): Flow {
    const amount = left(c, n, 'soul');
    if (amount) {
      const picked = yield* c.choose(c.soul(filter), {
        n: amount,
        intent: 'lose',
        verb: 'Soul-Blast',
        prompt: `Soul-Blast ${amount}`,
        ...options,
      });
      c.paid.soul.push(...picked);
      c.g.move(picked, 'drop', { by: c.cause });
      settle(c, 'soul', amount, picked);
    } else settle(c, 'soul', 0);
  },
});

/** "[Soul-Blast one or more cards]", as many as the player likes. */
export const soulBlastSome = (min: number, max = 99): Cost => ({
  label: min ? 'Soul-Blast one or more cards' : `Soul-Blast up to ${max}`,
  can: (c) => c.movable(c.soul()).length >= min,
  *pay(c): Flow {
    const fuel = c.movable(c.soul());
    const picked = yield* c.choose(fuel, {
      n: Math.min(max, fuel.length),
      min,
      intent: 'lose',
      verb: 'Soul-Blast',
      each: true,
    });
    c.paid.soul.push(...picked);
    c.g.move(picked, 'drop', { by: c.cause });
    settle(c, 'soul', picked.length, picked);
  },
});

export const energyBlast = (n: number): Cost => ({
  label: `Energy-Blast ${n}`,
  describe: describe('Energy-Blast', n, 'energy'),
  needs: (c) => ({ energy: left(c, n, 'energy') }),
  can: (c) => {
    const only = c.g.rules(c.me).energyBlastOnly;
    return c.energy >= left(c, n, 'energy') && (!only.length || c.is(c.self, { has: only }));
  },
  pay: (c) => {
    const amount = left(c, n, 'energy');
    c.g.addEnergy(c.me, -amount);
    settle(c, 'energy', amount);
  },
});

/** "Pay two gauges" (17.16.5.4). Their player knows these cards, and where they go they can be of use. */
export const payGauge = (n: number): Cost => {
  const due = (c: Ctx): number => left(c, n, 'gauge');
  const words = (amount: number): string => `Pay ${amount === 1 ? 'a gauge' : `${amount} gauges`}`;
  return {
    label: words(n),
    describe: (c) => (due(c) ? words(due(c)) : ''),
    needs: (c) => ({ gauge: due(c) }),
    can: (c) => c.gauge().length >= due(c),
    *pay(c): Flow {
      const amount = due(c);
      if (amount) {
        const prompt = words(amount);
        const picked = yield* c.choose(c.gauge(), { n: amount, intent: 'lose', verb: 'Pay', prompt });
        c.paid.other.push(...picked);
        c.g.move(picked, 'drop', { by: c.cause });
        settle(c, 'gauge', amount, picked);
      } else settle(c, 'gauge', 0);
    },
  };
};

/** "Put the top card of the deck in the damage zone". */
export const selfDamage = (): Cost => {
  const due = (c: Ctx): number => left(c, 1, 'damage');
  const label = "Put the deck's top card into the damage zone";
  return {
    label,
    describe: (c) => (due(c) ? label : ''),
    needs: (c) => ({ damage: due(c) }),
    can: (c) => c.deck().length >= due(c),
    pay(c) {
      c.g.move(c.top(due(c)), 'damage', { by: c.cause });
      spend(c, 'damage');
    },
  };
};

export const discard = (n: number, filter?: Filter): Cost => {
  const countsFor =
    (c: Ctx) =>
    (uid: number): number =>
      discardsFor(c, uid);
  const payers = (c: Ctx): number[] =>
    filter?.order
      ? c.hand({ where: (uid) => c.is(uid, filter) || c.g.has(uid, 'discardedAsOrder') })
      : c.hand(filter);
  const due = (c: Ctx): number => left(c, n, 'discard');
  return {
    label: `Discard ${cards(n)}`,
    describe: (c) => (due(c) ? `Discard ${cards(due(c))}` : ''),
    needs: (c) => ({ fromHand: due(c) }),
    can: (c) => total(payers(c), countsFor(c)) >= due(c),
    *pay(c): Flow {
      const need = due(c);
      spend(c, 'discard');
      if (!need) return;
      const picked = yield* c.choose(payers(c), {
        n: need,
        intent: 'lose',
        verb: 'Discard',
        prompt: `Discard ${cards(need)}`,
        worth: { of: countsFor(c), need },
      });
      c.paid.discard.push(...picked);
      c.g.discard(picked, c.cause);
    },
  };
};

/**
 * "Choose one or more cards from hand with the sum of their grades being 3 or greater, and discard them", to stride.
 */
export const discardGrades = (need: number): Cost => {
  const grade =
    (c: Ctx) =>
    (uid: number): number =>
      Math.max(c.grade(uid), c.g.has(uid, 'stridesAsThree') || c.g.has(uid, 'anyGradeForG') ? 3 : 0);
  const cards = custom(
    `Discard cards of grade ${need} in all`,
    (c) => total(c.hand(), grade(c)) >= need,
    function* (c) {
      const from = c.hand();
      const picked = yield* c.choose(from, {
        n: from.length,
        intent: 'lose',
        verb: 'Discard',
        prompt: `Discard cards with grades of ${need} or more in all`,
        worth: { of: grade(c), need, more: true },
      });
      c.paid.discard.push(...picked);
      c.g.discard(picked, c.cause);
    },
    () => ({ fromHand: 1 }),
  );
  const payers = (c: Ctx): number[] =>
    [...c.hand(), ...c.drop()].filter((uid) => c.g.has(uid, 'paysForStride'));
  const payer = custom(
    'Remove a card',
    (c) => payers(c).length > 0,
    function* (c) {
      c.g.move(yield* c.choose(payers(c), { intent: 'lose', verb: 'Remove' }), 'removed', {
        by: c.cause,
      });
      const damage = yield* c.choose(c.damage({ up: false }), {
        upTo: true,
        intent: 'arrange',
        verb: 'Turn up',
      });
      c.g.turnFace(damage, true);
    },
  );
  return either([cards], [payer]);
};

/** "Turn a card from G zone face up", perhaps one of the G unit's own name. */
export const turnUp = (n: number, filter: (c: Ctx) => Filter = () => ({})): Cost => ({
  label: `Turn ${cards(n)} in the G zone face up`,
  can: (c) => c.gzone({ ...filter(c), up: false }).length >= n,
  *pay(c): Flow {
    const picked = yield* c.choose(c.gzone({ ...filter(c), up: false }), {
      n,
      intent: 'arrange',
      verb: 'Turn up',
      prompt: `Turn ${cards(n)} in your G zone face up`,
    });
    c.paid.other.push(...picked);
    c.turnUp(picked);
  },
});

/** "Lock a rear-guard". */
export const lock = (n: number, filter: Filter = {}): Cost => ({
  label: `Lock ${units(n)}`,
  needs: () => ({ rears: n }),
  can: (c) => c.rears(filter).length >= n,
  *pay(c): Flow {
    const prompt = `Lock ${units(n)}`;
    const picked = yield* c.choose(c.rears(filter), { n, intent: 'lose', verb: 'Lock', prompt });
    c.paid.other.push(...picked);
    c.g.lock(picked, c.cause);
  },
});

/** "[Rest] this unit", or a card in the order zone. */
export const restSelf = (): Cost => ({
  label: 'Rest this card',
  needs: () => ({ rested: 1 }),
  can: (c) => c.unmoved && ['circle', 'order'].includes(c.card(c.self).zone) && !c.card(c.self).rest,
  pay: (c) => rest(c, [c.self]),
});

/** Pays with units that are turned sideways. */
export function rest(c: Ctx, uids: number[]): void {
  c.g.setRest(uids, true);
  for (const uid of uids) c.raise('restedFor', uid, { by: c.self });
  c.paid.rest.push(...uids);
}
/** "[Rest] two rear-guards", perhaps "with different card names". */
export const restUnits = (n: number, filter: Filter = {}, options: { distinct?: 'name' } = {}): Cost => ({
  label: `Rest ${units(n)}`,
  can: (c) => c.choosable(c.rears({ ...filter, stand: true }), options.distinct) >= n,
  *pay(c): Flow {
    const picked = yield* c.choose(c.rears({ ...filter, stand: true }), {
      n,
      intent: 'lose',
      verb: 'Rest',
      prompt: `Rest ${units(n)}`,
      ...options,
    });
    rest(c, picked);
  },
});

/** "Retire this unit". */
export const retireSelf = (): Cost => ({
  label: 'Retire this unit',
  needs: () => ({ itself: 1 }),
  can: (c) => c.unmoved && c.onField(c.self) && c.card(c.self).circle !== 'V',
  pay: (c) => {
    c.paid.retire.push(...c.g.retire([c.self], c.cause));
  },
});

/** Whether a Plant token is what a filter asks for. */
function canBePlant({
  name,
  has,
  race,
  grade,
  minGrade = 0,
  token = true,
  normal,
  tag,
}: Filter = {}): boolean {
  const asks = (wish: string | string[] = 'Plant'): boolean => [wish].flat().includes('Plant');
  return (
    asks(name) &&
    asks(has) &&
    asks(race) &&
    [grade ?? 0].flat().includes(0) &&
    minGrade <= 0 &&
    token &&
    !normal &&
    !tag
  );
}
/** "Retire a rear-guard". */
export const retire = (n: number, filter?: Filter): Cost => {
  /** A few units may stand for two. */
  const countsFor =
    (c: Ctx) =>
    (uid: number): number =>
      c.g.has(uid, 'doubleRetire') || (c.self === c.vg && c.g.has(uid, 'doubleRetireForVanguard')) ? 2 : 1;
  /** Whatever has become a plant gauge can pay in place of a Plant token. */
  const payers = (c: Ctx): number[] => {
    const roots = c.rears({ where: (uid) => c.g.has(uid, 'gathersPlants') });
    const plants = roots.flatMap((uid) => c.gaugesOf(uid));
    return [...c.rears(filter), ...(canBePlant(filter) ? plants : [])];
  };
  return {
    label: `Retire ${units(n)}`,
    needs: (c) => ({ [payers(c).some((uid) => !c.onField(uid)) ? 'others' : 'rears']: n }),
    can: (c) => total(payers(c), countsFor(c)) >= n,
    *pay(c): Flow {
      const picked = yield* c.choose(payers(c), {
        n,
        intent: 'lose',
        verb: 'Retire',
        prompt: `Retire ${units(n)}`,
        worth: { of: countsFor(c), need: n },
      });
      c.paid.retire.push(...picked);
      c.g.retire(
        picked.filter((uid) => c.onField(uid)),
        c.cause,
      );
      c.g.move(
        picked.filter((uid) => c.card(uid).zone === 'gauge'),
        'drop',
        { by: c.cause },
      );
      announce(c, 'retire', n, picked);
    },
  };
};

export type Home = 'soul' | 'drop' | 'bind' | 'removed' | 'bottom' | 'hand' | 'order' | 'damage';
/** How to say that something goes there: "Put … into soul", and in short. */
export const SENDING: Record<Home, { says: (what: string) => string; verb: Verb }> = {
  soul: { says: (what) => `Put ${what} into soul`, verb: 'To soul' },
  drop: { says: (what) => `Put ${what} into drop`, verb: 'To drop' },
  bind: { says: (what) => `Bind ${what}`, verb: 'Bind' },
  removed: { says: (what) => `Remove ${what}`, verb: 'Remove' },
  bottom: { says: (what) => `Put ${what} on the bottom of the deck`, verb: 'To the bottom' },
  hand: { says: (what) => `Return ${what} to hand`, verb: 'Return' },
  damage: { says: (what) => `Put ${what} into the damage zone`, verb: 'To damage zone' },
  order: { says: (what) => `Put ${what} into the order zone`, verb: 'To order zone' },
};
/** The places that cards are taken from. What lies on a circle is a rear-guard, and says so itself. */
const SOURCE: Partial<Record<Zone, string>> = {
  hand: 'hand',
  soul: 'soul',
  drop: 'drop',
  bind: 'the bind zone',
  order: 'the order zone',
};
/** Two lines of a button. */
const ROOM = 44;
/** "Put a card from hand into soul", as far as there is room for where it comes from. */
export function sending(what: string, to: Home, from: readonly Zone[] = []): string {
  const { says } = SENDING[to];
  const places = from.map((zone) => SOURCE[zone]);
  const all = says(`${what} from ${places.join(' or ')}`);
  return from.length && places.every(Boolean) && all.length <= ROOM ? all : says(what);
}
/** Pays with cards that go to another zone. */
export function send(c: Ctx, uids: number[], to: Home, faceDown = false): void {
  c.paid[to === 'soul' ? 'toSoul' : to === 'bind' ? 'bind' : 'other'].push(...uids);
  if (to === 'drop') c.g.drop(uids, c.cause);
  else c.g.move(uids, to === 'bottom' ? 'deck' : to, { by: c.cause, at: 'bottom', up: !faceDown });
}

/** "Put this unit into soul", "bind this card" and so on: the card whose ability it is leaves. */
export const moveSelf = (to: Home, options: { faceDown?: boolean } = {}): Cost => ({
  label: SENDING[to].says('this card'),
  needs: () => ({ itself: 1 }),
  // Once the card has gone somewhere else, it can no longer be used as payment.
  can: (c) => c.unmoved && (to !== 'bind' || c.mayBind(c.self)),
  pay: (c) => send(c, [c.self], to, options.faceDown),
});

type Pile = 'hand' | 'soul' | 'drop' | 'bind' | 'rears' | 'order';
const SUPPLY: Partial<Record<Pile, keyof Price>> = { hand: 'fromHand', soul: 'fromSoul', rears: 'rears' };
const taken = (from: Pile, n: number): Price => ({ [SUPPLY[from] ?? 'others']: n });
const pile = (c: Ctx, from: Pile, to: Home, filter?: Filter): number[] => {
  const all = c.movable(from === 'order' ? c.orderZone(filter) : c[from](filter));
  return to === 'soul' && c.self === c.vg ? all.filter((uid) => !c.g.has(uid, 'refusesSoul')) : all;
};
/** A few units may stand for two that a vanguard's ability puts into soul. */
const worthOf =
  (c: Ctx, from: Pile, to: Home) =>
  (uid: number): number =>
    from === 'rears' && to === 'soul' && c.self === c.vg && c.g.has(uid, 'doubleToSoulForVanguard') ? 2 : 1;
/** "Put a card from hand into soul", "bind two cards from soul": `move(1, 'hand', 'soul')`. */
export const move = (
  n: number,
  from: Pile,
  to: Home,
  filter?: Filter,
  options: { faceDown?: boolean; distinct?: 'grade' | 'name' } = {},
): Cost => ({
  label: from === 'rears' ? sending(units(n), to) : sending(cards(n), to, [from]),
  needs: () => taken(from, n),
  // What goes from the soul to another place is wanted there, and so it is no loss.
  prices: () => [from === 'soul' ? { others: n } : taken(from, n)],
  can: (c) =>
    (options.distinct
      ? c.choosable(pile(c, from, to, filter), options.distinct)
      : total(pile(c, from, to, filter), worthOf(c, from, to))) >= n,
  *pay(c): Flow {
    const picked = yield* c.choose(pile(c, from, to, filter), {
      n,
      worth: { of: worthOf(c, from, to), need: n },
      intent: 'lose',
      verb: SENDING[to].verb,
      prompt: SENDING[to].says(from === 'rears' ? units(n) : cards(n)),
      ...(options.distinct && { distinct: options.distinct }),
    });
    // A card chosen by its description has to be shown, or nobody could tell that it fits (6.2.3.1.1).
    if (from === 'hand' && filter && (to === 'bottom' || options.faceDown)) c.reveal(picked);
    send(c, picked, to, options.faceDown);
  },
});

/** "Reveal a … from your hand/ride deck". */
export const reveal = (n: number, from: 'hand' | 'rideDeck', filter: Filter = {}): Cost => {
  /** Where grade 3 cards are asked for, a few cards may stand for one, or for two. */
  const { grade, ...rest } = filter;
  const standsFor = (c: Ctx, uid: number, how: Flag): boolean => grade === 3 && c.g.has(uid, how);
  const countsFor =
    (c: Ctx) =>
    (uid: number): number =>
      standsFor(c, uid, 'doubleReveal') ? 2 : 1;
  const payers = (c: Ctx): number[] =>
    c[from]({ where: (u) => c.is(u, filter) || (standsFor(c, u, 'revealedAsGrade3') && c.is(u, rest)) });
  return {
    label: `Reveal ${cards(n)}`,
    can: (c) => total(payers(c), countsFor(c)) >= n,
    *pay(c): Flow {
      const picked = yield* c.choose(payers(c), {
        n,
        intent: 'arrange',
        verb: 'Reveal',
        prompt: `Reveal ${cards(n)}`,
        worth: { of: countsFor(c), need: n },
      });
      c.paid.reveal.push(...c.reveal(picked));
    },
  };
};

/** Asks which of several costs to pay. With `each`, the effect grows from one to the next. */
function* choice(c: Ctx, costs: Cost[][], each = false): Flow<number> {
  const options = costs.map((cost) => costLabel(c, cost) || 'Nothing');
  const prices = costs.map((cost) => pricesOf(c, cost)[0]!);
  const { picks } = yield* ask<'option'>({
    side: c.me,
    source: c.source,
    body: {
      kind: 'option',
      prompt: 'Pay with',
      options,
      min: 1,
      max: 1,
      prices,
      ...(each && { each }),
    },
    check: ({ picks: p }) => (p.length === 1 && p[0]! in costs ? null : 'Choose one of them.'),
  });
  return picks[0]!;
}

/**
 * One line for several costs. In the middle of it a verb is small, but not the name of a cost: "Energy-Blast 3". What
 * goes to the same place is named together: "Put a card from hand or the top card into soul".
 */
function inOneLine(ways: string[]): string {
  const sent = ways.map((way) => way.match(/^Put ([^,]+) (into [^,]+)$/));
  const home = sent[0]?.[2];
  if (home && sent.every((way) => way?.[2] === home))
    return `Put ${sent.map((way) => way![1]).join(' or ')} ${home}`;
  return ways
    .map((way) => way.replaceAll(', ', ' + '))
    .join(' or ')
    .replace(/(?<= (?:or|\+) )[A-Z](?![a-z]+-)/g, (first) => first.toLowerCase());
}
/** "[Counter-Blast 1] or [Energy-Blast 3]". Which of them can be paid right now is what the button offers. */
export const either = (...choices: Cost[][]): Cost => {
  const affordable = (c: Ctx): Cost[][] => choices.filter((cost) => payable(c, cost));
  return {
    label: inOneLine(choices.map((cost) => cost.map((x) => x.label).join(', '))),
    describe: (c) => inOneLine(affordable(c).map((cost) => costLabel(c, cost))),
    prices: (c) => affordable(c).flatMap((cost) => pricesOf(c, cost)),
    can: (c) => affordable(c).length > 0,
    *pay(c): Flow {
      const open = affordable(c);
      const chosen = open.length > 1 ? yield* choice(c, open) : 0;
      for (const x of open[chosen]!) {
        const flow = x.pay(c);
        if (flow) yield* flow;
      }
    },
  };
};

/** "[Energy-Blast any number]", from 1 up to what the player has, for an effect that counts what was paid. */
export const anyNumber = (label: string, cost: (n: number) => Cost): Cost => {
  const affordable = (c: Ctx): Cost[][] => {
    const ways: Cost[][] = [];
    for (let n = 1; payable(c, [cost(n)]); n++) ways.push([cost(n)]);
    return ways;
  };
  return {
    label,
    prices: (c) => affordable(c).flatMap((way) => pricesOf(c, way)),
    can: (c) => affordable(c).length > 0,
    *pay(c): Flow {
      const open = affordable(c);
      yield* payAll(c, open[open.length > 1 ? yield* choice(c, open, true) : 0]);
    },
  };
};

/** A cost that depends on the match. `label` is what the card prints. */
export const costNow = (label: string, now: (c: Ctx) => Cost[]): Cost => ({
  label,
  describe: (c) => costLabel(c, now(c)),
  prices: (c) => pricesOf(c, now(c)),
  can: (c) => payable(c, now(c)),
  *pay(c): Flow {
    yield* payAll(c, now(c));
  },
});

/** A cost that need not be paid in some situation: "… can be played without paying the cost". */
export const unless = (free: (c: Ctx) => boolean, cost: Cost): Cost => ({
  label: cost.label,
  free,
  describe: (c) => (free(c) ? '' : (cost.describe?.(c) ?? cost.label)),
  needs: (c) => (free(c) ? {} : (cost.needs?.(c) ?? {})),
  prices: (c) => (free(c) ? [{}] : pricesOf(c, [cost])),
  can: (c) => free(c) || cost.can(c),
  pay: (c) => (free(c) ? undefined : cost.pay(c)),
});

/** A way to pay that is only open in some situation: "If …, this cost can be paid with …", within `either`. */
export const onlyIf = (open: (c: Ctx) => boolean, cost: Cost): Cost => ({
  ...cost,
  can: (c) => open(c) && cost.can(c),
});

/** What a player only says aloud. */
export const saying = (label: string): Cost =>
  custom(
    label,
    () => true,
    () => {},
    () => ({}),
  );
/** Any cost not covered above. `price` says what it takes, if that is one of the usual things. */
export const custom = (
  label: string,
  can: Cost['can'],
  pay: Cost['pay'],
  price: (c: Ctx) => Price = () => ({ others: 1 }),
): Cost => ({ label, prices: (c) => [price(c)], can, pay });
