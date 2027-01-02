/** What lies on the vanguard circle with the vanguard: Arms it holds, units attached to it, the mate of a legion. */
import { type Ability, act, type Cost } from '#engine/abilities.ts';
import { armsOf, canArm } from '#engine/beside.ts';
import { custom } from '#engine/costs.ts';
import type { Query } from '#engine/query.ts';
import { REAR_CIRCLES } from '#engine/types.ts';
import { unitsOf } from './cards.ts';
import { going, some } from './costs.ts';
import { define, say, spell } from './phrases.ts';
import { whatFits } from './placing.ts';
import type { Gift, Group, State, Test, Which } from './slots.ts';
import { done, fate, idleFor, simply, spoken } from './steps.ts';
import { more, on, wasTarget } from './timings.ts';

const legionCards = (c: Query, trigger: boolean): number[] =>
  c.drop({ trigger, where: (uid) => !['heal', 'over'].includes(c.def(uid).trigger ?? '') });

/**
 * What a D-Legion costs (14.11.2.2): "up to two trigger units other than [Heal] and [Over], and cards other than
 * trigger units for a total of four cards from drop" go back into the deck.
 */
const legionPrice: Cost = custom(
  'Return 4 cards from drop to the deck',
  (c) => legionCards(c, false).length + Math.min(2, legionCards(c, true).length) >= 4,
  function* (c) {
    const [triggers, others] = [legionCards(c, true), legionCards(c, false)];
    const chosen = yield* c.choose(triggers, {
      n: 2,
      min: Math.max(0, 4 - others.length),
      upTo: true,
      intent: 'arrange',
      verb: 'Return',
      prompt: 'Return up to two triggers, and other cards for the rest of four',
    });
    const rest = yield* c.choose(others, { n: 4 - chosen.length, intent: 'lose', verb: 'Return' });
    c.paid.other.push(...chosen, ...rest);
    c.toBottom([...chosen, ...rest]);
    c.shuffle();
  },
);

// ── Arms ─────────────────────────────────────────────────────────────────────────────────────────

const holder: Group = { whose: 'me', of: (c) => [c.vg] };
const arms = (c: Query): number => c.beside('arms').length;
/** Whether the vanguard holds a card like this. */
const holdsOne =
  (card: Which): Test =>
  (c, s) =>
    c.beside('arms').some((uid) => c.is(uid, card(c, s)));
/** Whether the vanguard holds something in that hand. */
const holds = (c: Query, said: string): boolean => {
  const hand = /^\W*left/i.test(said) ? 'Left Deity Arms' : 'Right Deity Arms';
  return c.beside('arms').some((uid) => armsOf(c.def(uid))?.name === hand);
};

define('entry', [
  // The rules of the game do the rest. Without a name after it, [Völundr] does nothing (17.9.2).
  spell(/(?:(?:Right|Left) Deity Arms ?- ?"[^"]+"|\[Völundr\](?: ?- ?"[^"]+")?)$/iy, (): Ability[] => []),
  spell(
    /Arms - (?:Vanguard|Grade \d+ or greater (?:card|unit) with "[^"]+" in its card name)$/iy,
    (): Ability[] => [],
  ),
]);
define('tail', [
  say(
    ' armed with <a|an> {card}',
    ({ card }): Which =>
      (c, s) => ({ where: (uid) => uid === c.vg && holdsOne(card)(c, s) }),
  ),
]);
define('state', [
  say(
    '<it |this card |>cannot be armed other than by the ability of <a|an> {card}',
    ({ card }): State =>
      (c, s) =>
        c.armedOnlyBy(c.self, card(c, s)),
  ),
]);
define('them', [say('<the unit armed with this card|that armed unit|the armed unit>', () => holder)]);
define('cost', [
  say('put {n} <card|cards> this unit is armed with into drop', ({ n }) =>
    some('card', { min: n, max: n }, going('drop'), (c) => c.beside('arms')),
  ),
]);
define('event', [
  say('when this card is armed', () => on('custom', true, 'VC', (e) => e.name === 'armed')),
  say('when <this unit|your vanguard> is armed', () =>
    on('custom', false, null, (e, c) => e.name === 'armed' && e.side === c.me),
  ),
  say('when the unit armed with this card attacks{hows}', ({ hows }) =>
    more(
      on('attacked', false, 'VC', (e, c) => e.uid === c.vg),
      hows,
    ),
  ),
  say('when the unit armed with this card attacks a {unit}{hows}', ({ unit, hows }) =>
    more(
      on(
        'attacked',
        false,
        'VC',
        (e, c) => e.uid === c.vg && e.targets.some((uid) => wasTarget(c, uid, unit)),
      ),
      hows,
    ),
  ),
  say('when the unit armed with this card is attacked', () =>
    on('attacked', false, 'VC', (e, c) => e.targets.includes(c.vg)),
  ),
  say('at the end of the battle the unit armed with this card attacked', () =>
    on('battleEnded', false, 'VC', (e, c) => e.uid === c.vg),
  ),
]);
define('step', [
  say('perform all of the following according to the arms on your (vc).{cases}', ({ cases }) =>
    whatFits(cases, () => 0),
  ),
  say(
    'arm {them} to <this unit|your vanguard|one of your vanguards><| without paying its cost>',
    ({ them }) => ({
      ...done(them, fate('gain', 'harm', 'Arm'), (c, uids) => void c.arm(uids)),
      possible: (c, s) => them.of(c, s).some((uid) => canArm(c.g, c.me, uid, c.cause)),
    }),
  ),
  say('you may play an additional arms card this turn', () =>
    simply((c) => c.rule('me', { moreOrdersOf: [{ tag: 'arms' }] }, 'turn')),
  ),
]);
define('test', [
  say(
    '<this unit|your vanguard> is armed with {n} or more cards',
    ({ n }) =>
      (c) =>
        arms(c) >= n,
  ),
  say('<this unit|your vanguard> is armed', () => (c) => arms(c) > 0),
  say('<this unit|your vanguard> is armed with <a|an> {card}', ({ card }) => holdsOne(card)),
  say('<this unit|your vanguard> is armed with {name}', ({ name }) => holdsOne(() => ({ name }))),
  say('<your |>(vc) does not have an item', () => (c, s) => !holdsOne(() => ({ tag: 'item' }))(c, s)),
  say('this card is armed to a vanguard', () => (c) => c.card(c.self).beside === 'arms'),
  say(
    'you have {n} or more arms on your (vc)',
    ({ n }) =>
      (c) =>
        arms(c) >= n,
  ),
  say(
    '(vc) has {n} arms',
    ({ n }) =>
      (c) =>
        arms(c) === n,
  ),
]);
define('count', [
  say('card your vanguard is armed with', () => arms),
  say('arms card on your (vc)', () => arms),
]);
define('case', [
  say('<right|left> deity arms< - |- |-|: >{sentence}<.|>', ({ sentence }, _, said) => ({
    fits: (_value, c) => holds(c, said),
    body: sentence,
  })),
]);
/** "Right Deity Arms-[Power] +5000 during your turn." */
const handGift =
  (gift: Gift, test: Test): ((said: string) => State) =>
  (said) =>
  (c, s) => {
    if (!holds(c, said) || !test(c, s)) return;
    if (gift.stats) c.give(c.self, gift.stats(c, s));
    if (gift.flags) c.flag(c.self, ...gift.flags);
  };
define('state', [
  say(
    'this unit gets all of the following according to the arms on your (vc).<\n• |\n>right deity arms-{gift} during your turn.<\n• |\n>left deity arms-< |>{gift2}<.|>',
    ({ gift, gift2 }): State =>
      (c, s) => {
        handGift(gift, (q) => q.myTurn)('right')(c, s);
        handGift(gift2, () => true)('left')(c, s);
      },
  ),
]);

// ── Attached units ───────────────────────────────────────────────────────────────────────────────

define('step', [
  say('attach them to this unit', () =>
    done(spoken(), fate('help', 'harm', 'Attach'), (c, uids) => {
      c.attach(uids);
      if (uids.length) c.count('attached');
    }),
  ),
  say('move it to <an open |>(rc) as [stand]', (_, __, said) => ({
    ...idleFor(spoken()),
    fate: fate('help', 'harm', 'Detach'),
    *run(c, s) {
      const onlyOpen = /open/i.test(said);
      for (const uid of s.it) {
        const circles = REAR_CIRCLES.filter(
          (at) => c.g.mayStandOn(uid, c.me, at) && (!onlyOpen || c.g.unitAt(c.me, at) === null),
        );
        if (c.card(uid).beside && circles.length) yield* c.detach(uid, circles);
      }
    },
  })),
]);
define('some', [
  say('{quantity} of the units attached to this unit', ({ quantity }) => ({
    quantity,
    whose: 'me' as const,
    of: (c) => c.beside('attached'),
  })),
  say('a unit attached to your vanguard', () => ({
    quantity: { n: 1 },
    whose: 'me' as const,
    of: (c) => c.beside('attached'),
  })),
  say(
    '{quantity} of your {unit} with {names} in <each of |>their different card name',
    ({ quantity, unit, names }) => ({
      quantity,
      distinct: 'name' as const,
      whose: 'me' as const,
      of: (c, s) => unitsOf(unit.rank, unit.which, 'me')(c, s).filter((uid) => c.is(uid, { has: names })),
    }),
  ),
]);
define('test', [
  say(
    'this unit has {n} or more attached cards',
    ({ n }) =>
      (c) =>
        c.beside('attached').length >= n,
  ),
  say(
    'this unit has {name} and {name2} attached',
    ({ name, name2 }) =>
      (c) =>
        [name, name2].every((each) => c.beside('attached', { name: each }).length > 0),
  ),
  say(
    "<you have a vanguard attached|your card is attached by your vanguard's ability> this turn",
    () => (c) => c.turn('attached') > 0,
  ),
]);

// ── Legion ───────────────────────────────────────────────────────────────────────────────────────

/** Two of them while they are a legion. */
const vanguards: Group = { whose: 'me', of: (c) => c.vanguards };
const isLegion = (c: Query): boolean => c.beside('mate').length > 0;
define('entry', [
  say('[act](vc):[d-legion]< |>{names}', ({ names }) => [
    act(
      'VC',
      // "This ability cannot be used for the rest of that game", but by the next unit it can (14.11.2).
      { if: (c) => c.oppVgGrade >= 3 && !isLegion(c), cost: [legionPrice], limit: 'unit' },
      function* (c) {
        const [mate] = yield* c.choose(c.deck({ name: names }), {
          upTo: true,
          intent: 'gain',
          verb: 'Choose',
          among: c.deck(),
        });
        if (mate !== undefined) c.dLegion(mate);
        c.shuffle();
      },
    ),
  ]),
]);
define('test', [
  say('<this unit|your vanguard> is [d-legion]', () => isLegion),
  say('<you|your vanguard> [d-legion] this turn', () => (c) => c.turn('legion') > 0),
  say(
    'you have two vanguards with {names} in their card name',
    ({ names }) =>
      (c) =>
        c.vanguards.filter((uid) => c.is(uid, { has: names })).length === 2,
  ),
]);
define('count', []);
define('them', [say('all of your vanguards', () => vanguards)]);
define('whose', [say("all of your vanguards'", () => vanguards)]);
