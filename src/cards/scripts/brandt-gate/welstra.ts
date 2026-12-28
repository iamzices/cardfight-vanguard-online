import { act, auto, defineCards, later, note, play, when } from '#engine/abilities.ts';
import {
  counterBlast,
  discard,
  energyBlast,
  move,
  moveSelf,
  retireSelf,
  soulBlast,
  unless,
} from '#engine/costs.ts';
import type { Ctx } from '#engine/ctx.ts';
import type { Filter } from '#engine/filter.ts';
import type { Query } from '#engine/query.ts';
import type { Flow } from '#engine/questions.ts';
import {
  anyOf,
  duringMy,
  gladlyGiven,
  hasDivineSkill,
  oneOfEach,
  otherName,
  retireOne,
  rodeUponBy,
  sameName,
  searchDeckOr,
  unmoved,
  vanguardPlaced,
} from '../phrases.ts';
import { enteredThisTurn, SET_ORDER, setOrders } from './common.ts';

const BLITZ: Filter = { has: 'Blitz' };
const WELSTRA: Filter = { has: 'Welstra' };
const WELSTRA_3: Filter = { has: 'Welstra', minGrade: 3 };
/** "A vanguard with "Welstra" in its card name with [Divine Skill]". */
const divine = (c: Query): Filter => ({ ...WELSTRA, where: hasDivineSkill(c) });
const PRODUCT: Filter = { tag: 'product' };
const MAXIMUM = 'Mobile Fortress of Obliteration, Freischutz Maximum';

const hasProduct = (c: Query): boolean => c.orderZone(PRODUCT).length > 0;
/** Whether discarding a card for a Product from drop leads anywhere. The discarded card may be that Product. */
const worthDiscarding = (c: Query): boolean =>
  c.drop(PRODUCT).length + c.hand(PRODUCT).length + c.hand(gladlyGiven(c)).length > 0;

/** "Choose a Product from your order zone, and operate it". Returns the Product, if there was one. */
function* operate(c: Ctx, filter: Filter = {}): Flow<number[]> {
  const products = yield* c.choose(c.orderZone({ ...PRODUCT, ...filter }), {
    intent: 'help',
    verb: 'Operate',
    prompt: 'Choose a Product to operate',
  });
  for (const uid of products) c.raise('operated', uid, { by: c.self });
  return products;
}
/** "Operate - [AUTO]Order Zone:When this card is operated, …". */
const operated = when.custom('operated', 'order', (e, c) => e.uid === c.self);

/** "Call this card as a … normal unit to an open (RC)", going back to the order zone at the end of the turn. */
function* launch(c: Ctx, power: number): Flow<number[]> {
  // It may have been operated twice at once, and already be on its way.
  if (c.card(c.self).zone !== 'order') return [];
  const unit = yield* c.call(c.self, {
    open: true,
    asUnit: true,
    give: { power, critical: 1 },
    until: 'fight',
  });
  c.later('turnEnd', 'land', unit);
  return unit;
}
const land = later((c) => c.toOrderZone(c.targets));

/** Welstra: build Products, then operate them whenever the vanguard attacks. */
export default defineCards({
  // Mobile Fortress of Obliteration, Freischutz Maximum
  'D-BT07/042': {
    abilities: [
      note(),
      play({ if: () => false }, () => {}),
      auto(operated, function* (c) {
        yield* retireOne(c);
        c.give(yield* c.choose([c.oppVg], { intent: 'harm' }), { power: -5000 }, 'turn');
        if (c.card(c.self).zone !== 'order') return;
        if (yield* c.mayPay([counterBlast(1), move(1, 'rears', 'hand')])) yield* launch(c, 23_000);
      }),
    ],
    grants: { land },
  },
  // Heavy Strike Cannon Fortress, Freischutz
  'D-BT07/073': [
    auto(operated, function* (c) {
      const retired = yield* retireOne(c, { row: 'front' });
      if (!retired.length) c.give(yield* c.choose([c.oppVg], { intent: 'harm' }), { power: -5000 }, 'turn');
    }),
    auto(
      vanguardPlaced(
        'order',
        { minGrade: 3 },
        (e, c) => e.previous !== undefined && c.grade(e.previous) === 3,
      ),
      { cost: [moveSelf('drop')] },
      function* (c) {
        const from = yield* searchDeckOr(c, ['hand'], { name: MAXIMUM }, 'order');
        if (from === 'hand') c.draw();
      },
    ),
  ],
  // Operate Master, Freiheit
  'D-BT09/008': [
    auto(
      when.placed('RC'),
      {
        // "If your order zone has a set order" covers only its own sentence, cost included. Without one he skips it
        // and goes on to build for free (11.2.2, 11.9.5.1).
        if: (c) => setOrders(c) > 0 || (c.vgIs(WELSTRA) && c.hand(PRODUCT).length > 0),
        cost: [counterBlast(1), discard(1)].map((part) => unless((c) => !setOrders(c), part)),
      },
      function* (c) {
        const vanguard: Filter = { where: (u) => sameName(c, u, c.vg) };
        if (setOrders(c)) yield* c.search({ filter: anyOf(c, vanguard, PRODUCT), into: 'hand' });
        if (!c.vgIs(WELSTRA)) return;
        const built = yield* c.choose(c.hand(PRODUCT), {
          upTo: true,
          intent: 'help',
          verb: 'To order zone',
          prompt: 'Put a Product into the order zone?',
        });
        c.toOrderZone(built);
      },
    ),
    auto(
      when.attacksVanguard('RC'),
      { if: (c) => c.vgIs(WELSTRA), idle: (c) => !hasProduct(c), cost: [soulBlast(2)] },
      operate,
    ),
  ],
  // Blitz Accounting Department Staff, Berjina
  'D-BT13/009': [
    auto(
      when.placed('RC'),
      { if: (c) => c.vgIs(WELSTRA), idle: (c) => !hasProduct(c), cost: [counterBlast(1)] },
      operate,
    ),
    auto(
      when.custom('operated', 'RC', (e, c) => e.side === c.me && e.data?.by !== c.self),
      { cost: [soulBlast(2)], limit: 'turn' },
      (c) => void c.draw(),
    ),
  ],
  // Fated One of Guiding Star, Welstra "Blitz Arms"
  'DZ-BT01/007': [
    auto(when.attacksVanguard('VC'), { cost: [energyBlast(2)] }, function* (c) {
      yield* operate(c);
      c.give(c.self, { power: 10_000 }, 'battle');
    }),
    act(
      'VC',
      { idle: (c) => !c.hand(PRODUCT).length, cost: [counterBlast(1)], limit: 'divine' },
      function* (c) {
        const built = yield* c.choose(c.hand(PRODUCT), {
          n: 2,
          upTo: true,
          distinct: 'name',
          intent: 'help',
          verb: 'To order zone',
          prompt: 'Choose up to 2 Products to put into the order zone',
        });
        c.toOrderZone(built);
        if (built.length === 2) yield* operate(c);
      },
    ),
  ],
  // Extreme Satellite Weaponry, Euryanthe
  'DZ-BT01/062': [
    auto(when.movedTo('order'), { if: (c) => c.vgIs(WELSTRA_3) }, (c) => {
      c.draw();
      c.energyCharge(3);
    }),
    auto(
      when.custom(
        'operated',
        'order',
        (e, c) =>
          e.uid === c.self && c.myTurn && c.phase === 'battle' && e.data?.by === c.vg && c.vgIs(divine(c)),
      ),
      { if: (c) => !enteredThisTurn(c, (e) => e.uid === c.self) },
      function* (c) {
        yield* retireOne(c);
        c.give(yield* c.choose([c.oppVg], { intent: 'harm' }), { power: -10_000 }, 'turn');
        if (c.oppDamageCount <= 4) yield* c.dealDamage('opp', 1);
      },
    ),
  ],
  // Blitz Head Researcher, Uber
  'DZ-BT01/101': [
    auto(when.attacksVanguard('VC'), { idle: (c) => !hasProduct(c), cost: [energyBlast(3)] }, operate),
    auto(
      when.rodeUpon((e, c) => c.is(e.by, divine(c))),
      { if: hasProduct, cost: [soulBlast(1), discard(1)] },
      function* (c) {
        const filter = { ...PRODUCT, where: otherName(c, c.orderZone()) };
        yield* c.search({ filter, n: 2, distinct: 'name', into: 'hand' });
      },
    ),
  ],
  // Blitz Best Programmer, Strazer
  'DZ-BT01/104': [
    auto(rodeUponBy({ name: 'Blitz Head Researcher, Uber' }), { cost: [soulBlast(1)] }, (c) =>
      c.search({ filter: { ...PRODUCT, maxGrade: c.oppVgGrade }, into: 'hand' }),
    ),
  ],
  // Blitz Publicist, Fentlichta
  'DZ-BT04/009': [
    auto(
      when.discarded(duringMy('ride', 'main')),
      { if: (c) => c.unmoved && c.vgIs(WELSTRA_3), may: true },
      (c) => c.call(c.self),
    ),
    act(
      'RC',
      {
        if: (c) => c.vgIs(WELSTRA_3),
        idle: (c) => !c.orderZone({ ...PRODUCT, maxGrade: c.oppVgGrade }).length,
        cost: [energyBlast(4)],
        limit: 'turn',
      },
      function* (c) {
        c.discount(yield* operate(c, { maxGrade: c.oppVgGrade }), { counter: 1, kind: 'auto' }, 'turn');
      },
    ),
  ],
  // Blitz Security, Varnest
  'DZ-BT08/009': [
    auto(when.placed('RC'), { if: (c) => c.vgIs(BLITZ) }, function* (c) {
      const order = yield* c.chooseOne(c.drop(SET_ORDER), { upTo: true, intent: 'gain' });
      if (order === null) return;
      const [to] = yield* c.option(c.name(order), ['Put it on the bottom of the deck', 'Put it into soul']);
      if (to === 0) c.toBottom(order);
      else c.toSoul(order);
    }),
    auto(
      when.vanguardAttacks('RC', (_, c) => c.vgIs(divine(c))),
      { idle: (c) => !hasProduct(c), cost: [soulBlast(1), retireSelf()] },
      operate,
    ),
  ],
  // Blitz Neo Mobile, Heldentatt
  'DZ-BT11/009': [
    auto(when.placed('RC'), { cost: [counterBlast(1)] }, function* (c) {
      const comrade = { ...BLITZ, unit: true, where: otherName(c) };
      const prompt = 'Choose up to one Product and up to one other "Blitz" unit';
      c.toHand(yield* oneOfEach(c, c.top(7), [PRODUCT, comrade], { prompt }));
      c.shuffle();
    }),
    act(
      'RC',
      {
        if: (c) => c.vgIs(divine(c)) && !c.past('orderPlayed', (e) => e.side === c.me).length,
        idle: (c) => !worthDiscarding(c),
        cost: [discard(1)],
        limit: 'turn',
      },
      function* (c) {
        c.toOrderZone(yield* c.choose(c.drop(PRODUCT), { intent: 'gain' }));
        c.rule('me', { noOrders: true }, 'turn');
      },
    ),
  ],
  // Mobile Kennel, Eingarten
  'DZ-SS01/Re20': {
    abilities: [
      auto(
        when.movedTo('drop', (e, c) => c.myTurn && ['hand', 'order'].includes(e.from)),
        { if: unmoved },
        function* (c) {
          const [to] = yield* c.option(c.name(c.self), ['Put it into the order zone', 'Put it into soul']);
          if (to === 0) c.toOrderZone(c.self);
          else c.toSoul(c.self);
        },
      ),
      auto(operated, function* (c) {
        c.flag(yield* launch(c, 10_000), 'boost', 'fight');
      }),
    ],
    grants: { land },
  },
});
