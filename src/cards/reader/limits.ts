/** What a card may not do or need not do, whatever else is going on: riding, calling, playing, and copies in a deck. */
import { type Ability, cont, note, overDress } from '#engine/abilities.ts';
import type { Query } from '#engine/query.ts';
import { REAR_CIRCLES } from '#engine/types.ts';
import { alsoRegardedAs, otherName } from '../scripts/phrases.ts';
import { inTurn, lend } from './abilities.ts';
import { define, say, spell } from './phrases.ts';
import { forEvery, Scene, type State, type Which } from './slots.ts';

const FIELD = 'VC/RC' as const;
const neverRidden = (unless: (c: Query) => boolean = () => false): Ability[] =>
  (['hand', 'ride'] as const).map((zone) =>
    cont(zone, (c) => {
      if (!unless(c)) c.flag(c.self, 'cannotBeRidden');
    }),
  );
/** Cards that have to be ridden upon such a unit. */
const riddenOnlyFrom = (one: Which): Ability[] => neverRidden((c) => c.is(c.vg, one(c, new Scene())));
const neverCalled = (test: (c: Query) => boolean): Ability[] => [
  cont('hand/drop/soul/deck/bind', (c) => {
    if (test(c)) c.flag(c.self, 'cannotBeCalled');
  }),
];
/** Against a vanguard of a greater grade. */
const ignoringGrade = (): Ability =>
  cont(
    'hand',
    (c) => {
      if (c.vgGrade < c.oppVgGrade) c.flag(c.self, 'ignoresGrade');
    },
    { text: 0 },
  );
define('entry', [
  say('[overdress]< - |-| >{name}', ({ name }) => [overDress((c) => c.rears({ name }).map((uid) => [uid]))]),
  say('[cont]:this card cannot be ridden<.|>', () => neverRidden()),
  say('[cont]:this card cannot be ridden, and {states}', ({ states }) => [
    ...neverRidden(),
    cont(FIELD, (c) => inTurn(states)(c, new Scene([c.self]))),
  ]),
  say(
    '[cont]:this card cannot be ridden, and cannot be normal called to (rc) without any {markername} markers<.|>',
    ({ markername }) => [...neverRidden(), cont('hand', (c) => c.calledOnlyOn(c.self, c.marked(markername)))],
  ),
  say('[cont]:this card cannot be ridden, and cannot be normal called to (rc) from hand<.|>', () => [
    ...neverRidden(),
    cont('hand', (c) => c.flag(c.self, 'noNormalCall')),
  ]),
  say('[cont]hand:this card cannot be normal called if your world is not {worlds}<.|>', ({ worlds }) => [
    cont('hand', (c) => {
      if (!worlds.includes(c.g.rules(c.me).world ?? '')) c.flag(c.self, 'noNormalCall');
    }),
  ]),
  say(
    '[cont]:the normal ride from hand on this unit by a unit with a different card name is regarded as persona ride too<.|>',
    () => [cont('VC', (c) => c.personaWith(c.self, { where: otherName(c, [c.self]) }))],
  ),
  say('[cont]:this card cannot be ridden or called to (rc)<.|>', () => [
    ...neverRidden(),
    cont('hand/drop/soul/deck/bind/order', (c) => c.flag(c.self, 'cannotBeCalledToRear')),
  ]),
  say(
    '[cont]:this card cannot be called, and cannot be ridden other than by the <overdrive> ability<.|>',
    () => [...neverRidden(), ...neverCalled(() => true)],
  ),
  say('[cont]:you cannot ride this card<.|>', () => neverRidden()),
  // Advice for beginners, which does nothing
  spell(/\[Rest\] \(Rest\) a unit with \[Boost\][\s\S]*$/iy, () => []),
  say('[mate unit] - {name}', ({ name }) => [
    ...neverRidden(),
    ...neverCalled((c) => !c.vgIs({ has: name })),
  ]),
  say('[cont]:this card cannot be called, and can only be ridden from {one}<.|>', ({ one }) => [
    ...neverCalled(() => true),
    ...riddenOnlyFrom(one),
  ]),
  say(
    '[cont]:during this fight, this card is <also |>regarded as {name}, and can only be ridden from {one}<.|>',
    ({ name, one }) => [...alsoRegardedAs(name), ...riddenOnlyFrom(one)],
  ),
  say(
    '<this card can be played from soul|this card can be played from drop><|!|.><|, and |\n>{entry}',
    ({ entry }, _, said) => [
      cont(
        /^this card can be played from soul/i.test(said) ? 'soul' : 'drop',
        (c) => c.flag(c.self, 'playableFromPile'),
        {
          text: 0,
        },
      ),
      ...entry,
    ],
  ),
  say(
    "if your vanguard's grade is less than your opponent's vanguard's grade, this ability can be played while ignoring grade.\n{entry}",
    ({ entry }) => [ignoringGrade(), ...entry],
  ),
  say('[cont]:this card can only be ridden from {one}.', ({ one }) => riddenOnlyFrom(one)),
  say(
    '[cont]:the normal ride from hand of a unit with {names} in its different card name from this unit on this unit also becomes a persona ride<.|>',
    ({ names }) => [cont('VC', (c) => c.personaWith(c.self, { has: names, where: otherName(c, [c.self]) }))],
  ),
  say('[cont]:you may have up to sixteen {name} in a deck<.|>', () => [note()]),
  say('[cont]:you may only have one {name} in a deck.', () => [note()]),
  // Advice for beginners, printed on cards of the first start decks
  spell(/Units with \[Intercept\] can guard by moving [\s\S]*$/iy, () => []),
  spell(/\[?Glitter\]?-\w+\.?$/iy, () => []),
]);

/** Whether such a card is the next one in the ride deck. */
const nextRide = (c: Query, s: Scene, card: Which): boolean =>
  c.rideDeck(card(c, s)).some((uid) => c.grade(uid) === c.vgGrade + 1);
define('state', [
  say(
    'you can only ride cards with {names} in their card name',
    ({ names }): State =>
      (c) =>
        c.rule('me', { rideOnly: [{ has: names }] }),
  ),
  say(
    'this <unit|card> cannot attack if it is not the fourth battle',
    (): State => (c) => {
      if (c.battleNumber !== 3) c.flag(c.self, 'cannotAttack');
    },
  ),
  say(
    '{them} loses "intercept" and "boost", and cannot get them',
    ({ them }): State =>
      (c, s) =>
        c.flag(them.of(c, s), 'cannotIntercept', 'cannotBoost'),
  ),
  say(
    'when you would ride <a |an |>{card} from ride deck, you can ride without discarding a card from hand',
    ({ card }): State =>
      (c, s) => {
        if (nextRide(c, s, card)) c.rule('me', { ridesFree: true });
      },
  ),
  say(
    'when you would ride from ride deck, you can ride with "[soul-blast 1]" instead of "choose a card from hand, and discard it"',
    (): State => (c) => c.rule('me', { ridesWith: { soul: {} } }),
  ),
  say(
    'when you would ride <a |an |>{card} from ride deck, you can ride with "[soul-blast 1]" instead of "choose a card from hand, and discard it"',
    ({ card }): State =>
      (c, s) => {
        if (nextRide(c, s, card)) c.rule('me', { ridesWith: { soul: {} } });
      },
  ),
  say(
    'when you would ride <a |an |>{card} from ride deck, you can ride with "[soul-blast 1] card with {names} in its card name" instead of "choose a card from hand, and discard it"',
    ({ card, names }): State =>
      (c, s) => {
        if (nextRide(c, s, card)) c.rule('me', { ridesWith: { soul: { has: names } } });
      },
  ),
  say(
    'this unit can attack a grade 3 or greater vanguard from the back row',
    (): State => (c) => c.flag(c.self, 'attacksVanguardFromBack'),
  ),
  say(
    "when any player's vanguard is placed by a card's ability this turn, {state}",
    ({ state }): State =>
      (c, s) => {
        const placed = c.past('placed', (e) => e.circle === 'V' && e.by !== null);
        return placed.length > 0 && state(c, s);
      },
  ),
  say(
    "your opponent's intercept does not activate [auto] abilities, and all of your opponent's units put on (gc) from (rc) lose all of their [cont] and [auto] abilities",
    (): State => (c) => {
      c.rule('opp', { quietIntercepts: true });
      const intercepted = c.past('guarded', (e) => e.side === c.opp && e.circle !== null).map((e) => e.uid);
      c.flag(c.oppGuardians({ where: (uid) => intercepted.includes(uid) }), 'noCont', 'noAuto');
    },
  ),
  say(
    'if you have another unit in the same column as this unit, that unit and this unit become "friends"',
    (): State => (c) => {
      const others = c.sameColumn(c.self);
      if (others.length) c.state([c.self, ...others], 'Friends');
    },
  ),
  say(
    'when this unit would be put into soul for the cost of the ability of your {unit}, <it may be regarded as putting two units|you may put it as two units>',
    ({ unit }): State =>
      (c, s) => {
        if (c.is(c.vg, unit.which(c, s))) c.flag(c.self, 'doubleToSoulForVanguard');
      },
  ),
  say(
    'all of your front row units get {stat} +{digits} instead of this unit',
    ({ stat, digits }): State =>
      (c) =>
        c.give(c.allUnits({ row: 'front', other: true }), { [stat]: digits }),
  ),
]);

// ── What only a few cards change ─────────────────────────────────────────────────────────────────
define('state', [
  say(
    'when you would ride from ride deck, you can ride with "put this unit into soul" instead of "choose a card from hand, and discard it"',
    (): State => (c) => c.rule('me', { ridesWith: { unit: c.self } }),
  ),
  say(
    'when you would move or swap rear-guards during <your|the> main phase, you can also move it within the same row',
    (): State => (c) => c.rule('me', { movesSideways: true }),
  ),
  say(
    'the maximum energy you may have in the [cont] ability of the "energy generator" in crest zone gets +{digits}',
    ({ digits }): State =>
      (c) =>
        c.rule('me', { moreEnergy: digits }),
  ),
  say(
    'your persona ride also increases the [power] of your back row units',
    (): State => (c) => c.rule('me', { personaForAll: true }),
  ),
  say(
    'when you persona ride, you draw two cards instead of one, and increase [power] by +15000 instead of +10000',
    (): State => (c) => c.rule('me', { personaDraw: 1, personaPower: 5000 }),
  ),
  say('this unit cannot attack or boost', (): State => (c) => c.flag(c.self, 'cannotAttack', 'cannotBoost')),
  say(
    'your opponent cannot call {card} <from hand |>to (gc)<| from hand>',
    ({ card }): State =>
      (c, s) =>
        c.rule('opp', { noGuard: [card(c, s)] }),
  ),
  say(
    'when they would call cards from hand to (gc), they must call {n} or more at the same time',
    ({ n }): State =>
      (c) =>
        c.rule('opp', { guardAtLeast: n }),
  ),
  say(
    "when your opponent would call cards from hand to (gc), they must call a number of cards equal to this unit's [critical] or more at the same time",
    (): State => (c) => c.rule('opp', { guardAtLeast: c.critical(c.self) }),
  ),
  say(
    "when an order card would be discarded from hand by your card's ability, this card may be discarded as an order card",
    (): State => (c) => c.flag(c.self, 'discardedAsOrder'),
  ),
]);
define('clause', [
  say(
    "during the battle this unit is attacked by your opponent's unit not in the same column as this unit, {state}",
    ({ state }): State =>
      (c, s) => {
        const attacker = c.battle?.attacker;
        const attacked = attacker !== undefined && c.battle!.targets.includes(c.self);
        return attacked && !c.sharesColumn(attacker, c.self) && state(c, s);
      },
  ),
]);
define('entry', [
  say('[cont]:this card cannot be ridden, and cannot be normal called to (rc)<.|>', () => [
    ...neverRidden(),
    cont('hand', (c) => c.flag(c.self, 'noNormalCall')),
  ]),
  say('[cont]:this card cannot be ridden, and can only be called to the back row center (rc)<.|>', () => [
    ...neverRidden(),
    cont('anywhere', (c) => c.onlyOn(c.self, ['BC'])),
  ]),
  say('[cont]:this card cannot be rode, called, nor moved to the front row<.|>', () => [
    ...neverRidden(),
    cont('anywhere', (c) => c.onlyOn(c.self, ['BL', 'BC', 'BR'])),
  ]),
]);
define('state', [
  say(
    'when your opponent would call cards from hand to (gc) for the battle this unit attacked, they must call {n} or more at the same time',
    ({ n }): State =>
      (c) => {
        if (c.battle?.attacker === c.self) c.rule('opp', { guardAtLeast: n });
      },
  ),
  say('cannot play blitz orders from hand', (): State => (c) => c.rule('opp', { noBlitz: true })),
  say(
    "this unit can attack your opponent's back row units",
    (): State => (c) => c.flag(c.self, 'attacksIntoBack'),
  ),
  say(
    "when your unit would attack, it can attack your opponent's back row unit in the same column as that attacking unit",
    (): State => (c) => c.flag(c.units(), 'attacksDownColumn'),
  ),
  say(
    "when you would count the number of {card} put from order zone into drop for the cost of your vanguard's ability, this card counts as two cards",
    (): State => (c) => c.flag(c.self, 'countsTwice'),
  ),
  say(
    'when you would count the number of cards in drop with <dragon> in their races for your ability, this card is counted as two cards',
    (): State => (c) => c.flag(c.self, 'countsTwice'),
  ),
  say(
    "when you would count the number of different card name in soul for your card's ability, all {name} in soul each count as a different card name",
    ({ name }): State =>
      (c) =>
        c.flag(c.soul({ name }), 'countsAsItself'),
  ),
  say(
    "while choosing cards from soul for your vanguard's ability, this card may be chosen as a grade {n}",
    ({ n }): State =>
      (c) =>
        c.alsoOfGrade(c.self, n),
  ),
  say(
    "when this unit would be put into soul for the cost of your vanguard's ability, <it may be regarded as putting two units|you may put it as two units>",
    (): State => (c) => c.flag(c.self, 'doubleToSoulForVanguard'),
  ),
  say(
    'reduce the [{resource}-blast] cost you pay for the [auto] abilities of your {unit} by (1)',
    ({ resource, unit }): State =>
      (c, s) =>
        c.discount(c.rears(unit.which(c, s)), { [resource]: 1, kind: 'auto' }),
  ),
]);
define('state', [
  say(
    "all of your units can attack your opponent's back row rear-guard when they would attack",
    (): State => (c) => c.flag(c.units(), 'attacksIntoBack'),
  ),
  say(
    'this unit gets the card name of all of your {card} in {place}',
    ({ card, place }): State =>
      (c, s) => {
        for (const uid of place.cards(c, s, card(c, s))) c.alsoNamed(c.self, c.def(uid).name);
      },
  ),
  say(
    "all of your opponent's rear-guards in the same column as this unit cannot move to (gc) or other (rc)",
    (): State => (c) =>
      c.flag(
        c.oppColumn(c.self).filter((uid) => uid !== c.oppVg),
        'cannotMoveToGuard',
        'cannotMove',
      ),
  ),
  say(
    'this unit cannot be retired by card effects',
    (): State => (c) => c.flag(c.self, 'cannotBeRetired', 'cannotBeRetiredByYou'),
  ),
  say(
    "when this unit would attack a rear-guard, it battles all of your opponent's units in the same column as that unit",
    (): State => (c) => c.flag(c.self, 'attacksColumnOfRear'),
  ),
]);
define('clause', [
  say(
    'during the battle your {unit} attacks, {clause}',
    ({ unit, clause }): State =>
      (c, s) => {
        const attacker = c.battle?.attacker;
        return attacker !== undefined && c.units(unit.which(c, s)).includes(attacker) && clause(c, s);
      },
  ),
]);
define('state', [
  say(
    'for every {n} {count}, {them} {gifts}',
    ({ n, count, them, gifts }): State =>
      (c, s) => {
        const times = forEvery(n, count)(c, s);
        if (times)
          lend(
            c,
            s,
            them.of(c, s),
            gifts.map((gift) => ({ ...gift, times: () => times })),
          );
      },
  ),
  say(
    '{them} <gets|get> {stat} +{digits} instead of +{digits2}',
    ({ them, stat, digits, digits2 }): State =>
      (c, s) =>
        c.give(them.of(c, s), { [stat]: digits - digits2 }),
  ),
  say(
    "all of your opponent's {unit} cannot attack this unit",
    ({ unit }): State =>
      (c, s) =>
        c.flag(c.oppRears(unit.which(c, s)), 'cannotAttackVanguards'),
  ),
  say(
    'the cost of all <of |>the [auto] abilities of {them} is reduced by [{resource}-blast {digits}]',
    ({ them, resource, digits }): State =>
      (c, s) =>
        c.discount(them.of(c, s), { [resource]: digits, kind: 'auto' }),
  ),
]);
define('clause', [
  say(
    'during your battle phase, {clause}',
    ({ clause }): State =>
      (c, s) =>
        c.myTurn && c.phase === 'battle' && clause(c, s),
  ),
]);
define('state', [
  say(
    'this unit gets the trigger effects that your vanguard gets',
    (): State => (c) => c.flag(c.self, 'sharesTriggers'),
  ),
  say(
    "this unit cannot be chosen by your opponent's card's ability or retired by your opponent's card's ability",
    (): State => (c) => c.flag(c.self, 'resist', 'cannotBeRetired'),
  ),
  say(
    'your back row center circle becomes an astral plane',
    (): State => (c) => {
      c.rule('me', { astralPlanes: ['BC'] });
      // Whoever is there attacks from the back row, with drive checks (17.3.1.3, 17.3.1.4).
      c.flag(c.rears({ at: 'BC' }), 'attacksFromBack', 'drives');
    },
  ),
  say(
    'when you would search or choose a {tag} card from the deck, you may search or choose this card',
    ({ tag }): State =>
      (c) =>
        c.alsoTagged(c.self, tag),
  ),
  say(
    'when you would search or choose a unit card from the deck, you may search or choose this card',
    (): State => (c) => c.flag(c.self, 'foundAsUnit'),
  ),
]);
define('state', [
  say(
    "your unit in front of this unit cannot be chosen by your opponent's effects",
    (): State => (c) =>
      c.flag(
        c.sameColumn(c.self).filter((uid) => c.is(uid, { row: 'front' })),
        'resist',
      ),
  ),
  say(
    'when this card would be called from the deck to (rc), put it into hand instead of into drop',
    (): State => () => {},
  ),
  say(
    'when you would count the number of your units for the ability of your unit with {names} in its card name, this unit may be counted as two units',
    (): State => (c) => c.flag(c.self, 'countsTwice'),
  ),
  say(
    'when you would ride from ride deck, you can ride with "energy-blast {digits}" instead of "choose a card from hand, and discard it"',
    ({ digits }): State =>
      (c) =>
        c.rule('me', { ridesWith: { energy: digits } }),
  ),
  say(
    'for each grade of your {unit}, this unit gets {stat} +{digits}',
    ({ unit, stat, digits }): State =>
      (c, s) => {
        if (unit.rank === 'vanguard' && c.vgIs(unit.which(c, s)))
          c.give(c.self, { [stat]: digits * c.vgGrade });
      },
  ),
]);
define('entry', [
  say(
    '[cont]:this card cannot be ridden, and cannot be normal called to (rc) without a token unit<.|>',
    () => [
      ...neverRidden(),
      cont('hand', (c) =>
        c.calledOnlyOn(
          c.self,
          REAR_CIRCLES.filter((circle) => c.rears({ at: circle, token: true }).length > 0),
        ),
      ),
    ],
  ),
]);
