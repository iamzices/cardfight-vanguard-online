/** How the texts describe cards: what they are, where they are, and how many of them. */
import { PRICE } from '#engine/costs.ts';
import type { Ctx, PaidKind } from '#engine/ctx.ts';
import type { Filter } from '#engine/filter.ts';
import type { Query } from '#engine/query.ts';
import type { Cause, Resource } from '#engine/state.ts';
import { CIRCLE_NAMES, CIRCLES, columnOf, FACING, isInName, REAR_CIRCLES, racesOf } from '#engine/types.ts';
import { FACES } from '../pool.ts';
import { byVanguard, hasInRace, notRegalis, otherName, sameName } from '../scripts/phrases.ts';
import { define, say, spell } from './phrases.ts';
import {
  type Cards,
  type Count,
  type Deed,
  type EventTest,
  forEvery,
  type Place,
  type Quantity,
  type Rank,
  type Scene,
  type Units,
  type Which,
} from './slots.ts';

const NUMBERS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const TENS: Record<string, number> = {
  zero: 0,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  twenty: 20,
  thirty: 30,
};

define('n', [
  spell(/an?(?= )/iy, () => 1),
  spell(/[a-z]+(?=[ ,.\]]|$)/iy, ([word]) => {
    const n = NUMBERS.indexOf(word!.toLowerCase()) + 1;
    return n || TENS[word!.toLowerCase()];
  }),
  spell(/\d+/y, ([digits]) => Number(digits)),
]);
define('digits', [spell(/\d+/y, ([digits]) => Number(digits))]);

/** What no name has in it: the end of another name, and the words that go on after one. */
const NOT_A_NAME = /" (?:or|and|&|in|from|to|is|on|with)\b|", |\]|\. |:|\bcard name\b/;
/** Some cards are called like that all the same. */
const ODD_NAMES = FACES.map(({ name }) => name).filter((name) => NOT_A_NAME.test(name));
const isName = (words: string): boolean =>
  !NOT_A_NAME.test(words) || ODD_NAMES.some((name) => name.includes(words));
// A name can have quotation marks of its own, so every one of them may be its end. What follows decides.
define(
  'name',
  [1, 2, 3].map((marks) =>
    spell(new RegExp(`"(?!\\[(?:AUTO|ACT|CONT))((?:[^"]*"){${marks - 1}}[^"]*)"`, 'y'), (m) =>
      isName(m[1]!) ? m[1]!.trim() : undefined,
    ),
  ),
);
define('names', [
  say('{name}', ({ name }) => [name]),
  say('{name}<, or | or |, >{names}', ({ name, names }) => [name, ...names]),
]);
/** Markers that lie on circles. */
define(
  'markername',
  ['Dragontree', 'X-ceed NET', 'Crimson Moon', 'Infinity Lens', 'Blodeuwedd Garden'].map((name) =>
    say(name, () => name),
  ),
);
define(
  'circle',
  REAR_CIRCLES.map((circle) => say(CIRCLE_NAMES[circle], () => circle)),
);
define('race', [spell(/<([^<>]+)>/y, (m) => m[1]!)]);
define('races', [
  say('{race}', ({ race }) => [race]),
  say('{race}<, or | or |, >{races}', ({ race, races }) => [race, ...races]),
]);

/** Kinds of cards that are printed as a mark or an order type. */
const TAGS =
  /(Glitter|Regalis Piece|Ace Unit|Prison|World|Gem|Meteorite|Research|Set Research|Product|Strategy|Base|Cannonball|Crimson Moon|Magazine|Memorigear|Song|Calamity|Catastrophe|Codex|Arena|Tiding|Sound System|Smithy|Magick|Gran Magick|Fox Art|Counter|Crescent Moon|Ultimate Skill|Arms|Right Deity Arms|Left Deity Arms|Cursed Play|Treasure|Requiem|Blue Storm Armada|Trans|Blessing|Queen's Order|Lunarite|Event|Grimoire|Impact|Item|Music|Spell|Thor|Zeus|Poseidon|Horohoro|Jeanne|Lyserg|Hitting Attack|Pinching Attack|Throwing Attack)(?:es|s)?\b/iy;
define('tag', [
  say('[prisoner]', () => 'prisoner'),
  say('[happy toys]', () => 'happy toys'),
  spell(TAGS, (m) => m[1]!.toLowerCase().replace(/^calamitie$/, 'calamity')),
  spell(/\[(Glitter|Regalis Piece|Ace Unit)\]/iy, (m) => m[1]!.toLowerCase()),
]);

/** Abilities with a name of their own. OverDress and its kin are none of them, because cards are tagged with these. */
define('keyword', [
  spell(
    /[["<]?((?:Right|Left) Deity Arms|(?:White|Black) Wings|Dangerous Skill|Divine Skill|DrægDress|DressBoost|DressUp|Explosive Growth|Friend|Hollow|Operate|Overcharge|Overdrive|Persona|Powerful|Ritual|Unmoor|UnisonDress|Völundr)[\]">]?/iy,
    ([, name]) => name!,
  ),
]);
define('keyword', [
  spell(
    /[["<]?(Buddy Call|Double Attack|Shadow Dive|Soulguard|Spectral Strike|Thunder Mine)[\]">]?/iy,
    ([, name]) => name!,
  ),
]);
/** Two descriptions of the same card. */
export const both =
  (one: Which, two: Which): Which =>
  (c, s) => {
    const [a, b] = [one(c, s), two(c, s)];
    const clash = Object.keys(a).some((key) => key in b);
    return clash ? { where: (uid) => c.is(uid, a) && c.is(uid, b) } : { ...a, ...b };
  };
/** Whether an ability is an [ACT]. */
export const isAct = (c: Query, by: Cause | null): boolean =>
  by !== null && c.g.db.script(by.def).abilities.some(({ key, kind }) => key === by.key && kind === 'act');
/** Whether something was done by the ability that asks. */
const isThis = (c: Query, by: Cause | null): boolean => {
  const { def, key } = (c as Ctx).ref;
  return by !== null && by.uid === c.self && by.def === def && by.key === key;
};
/** How often the cost of this ability has been paid this turn, with the time that is about to be paid. */
export const timesPaid: Count = (c, s) =>
  c.pastOf(c.self, 'paid', ({ by }) => isThis(c, by)).length + (s.begun ? 0 : 1);
/** How much of a resource was paid for this ability. As long as nobody has paid, it is the most that can be. */
const amountPaid =
  (resource: Resource): Count =>
  (c, s) =>
    s.begun
      ? (c.past('paid', (e) => isThis(c, e.by) && e.what === resource).at(-1)?.amount ?? 0)
      : Math.max(0, ...s.prices.map((price) => price[PRICE[resource]] ?? 0));
export const either =
  (one: Which, two: Which): Which =>
  (c, s) => {
    const [a, b] = [one(c, s), two(c, s)];
    return { where: (uid) => c.is(uid, a) || c.is(uid, b) };
  };
const is =
  (filter: Filter): (() => Which) =>
  () =>
  () =>
    filter;
export const ANY: Which = () => ({});
const where =
  (test: (c: Query, uid: number) => boolean): Which =>
  (c) => ({ where: (uid) => test(c, uid) });

define('adjective', [
  say('grade {n} or <greater|higher>', ({ n }) => () => ({ minGrade: n })),
  say('grade {n} or <less|lower>', ({ n }) => () => ({ maxGrade: n })),
  say('grade {n} or {n2}', ({ n, n2 }) => () => ({ grade: [n, n2] })),
  say('grade {n}', ({ n }) => () => ({ grade: n })),
  say('<other|another>', is({ other: true })),
  say('[power] {digits} or <greater|more>', ({ digits }) => where((c, uid) => c.power(uid) >= digits)),
  say('[power] {digits} or less', ({ digits }) => where((c, uid) => c.power(uid) <= digits)),
  say('normal unit', is({ normal: true })),
  say('token', is({ token: true })),
  say('non-grade {n}', ({ n }) => where((c, uid) => c.grade(uid) !== n)),
  say('trigger', is({ trigger: true })),
  say('front row< (rc)|>', is({ row: 'front' })),
  say('back row center< (rc)|>', is({ at: 'BC' })),
  say('center column', is({ at: ['V', 'BC'] })),
  say('back row', is({ row: 'back' })),
  say('<[stand]|standing>', is({ stand: true })),
  say('<[rest]|resting>', is({ stand: false })),
  say('face<-| >up', is({ up: true })),
  say('face<-| >down', is({ up: false })),
  say('normal', is({ normal: true })),
  say('non-trigger', is({ trigger: false })),
  say('non-sentinel', is({ sentinel: false })),
  say('{races}', ({ races }) => () => ({ race: races })),
  say('{tag}', ({ tag }) => () => ({ tag })),
]);
define('some', [
  say("{quantity} of your opponent's cards imprisoned in your prison", ({ quantity }) => ({
    quantity,
    whose: 'opp' as const,
    of: (c: Query) => c.prisoners(),
  })),
  say(
    '{quantity} {card} with the same card name{tails} from {place}',
    ({ quantity, card, tails, place }) => ({
      quantity,
      whose: place.whose,
      together: sameName,
      of: (c: Query, s: Scene) => place.cards(c, s, both(card, tails)(c, s)),
    }),
  ),
]);
define('noun', [
  say('<card|cards>', is({})),
  say('<unit card|unit cards|unit|units>', is({ unit: true })),
  say('<normal unit|normal units|normal unit card|normal unit cards>', is({ normal: true })),
  say(
    '{noun} or, if {tests}, {noun2}',
    ({ noun, tests, noun2 }) =>
      (c, s) =>
        (tests(c, s) ? either(noun, noun2) : noun)(c, s),
  ),
  say('<trigger|triggers|trigger card|trigger cards>', is({ trigger: true })),
  say('<trigger unit|trigger units|trigger unit card|trigger unit cards>', is({ trigger: true, unit: true })),
  say('{order}', ({ order }) => order),
  say('<sentinel|sentinels>', is({ sentinel: true })),
  say('persona shield <ticket|tickets>', is({ name: 'Persona Shield', token: true })),
  say('{tag}< card| cards| order| orders|>', ({ tag }) => () => ({ tag })),
  say('{tokenname} <token|tokens>', ({ tokenname }) => () => ({ name: tokenname, token: true })),
  say('{races}< card| cards| unit| units|>', ({ races }) => () => ({ race: races })),
  say('{name}', ({ name }) => () => ({ name })),
]);
define('order', [
  say('<order|orders|order card|order cards>', is({ order: true })),
  say('<normal order|normal orders|normal order card|normal order cards>', is({ order: 'normal' })),
  say('<set order|set orders|set order card|set order cards>', is({ order: 'set' })),
  say('<blitz order|blitz orders|blitz order card|blitz order cards>', is({ order: 'blitz' })),
  say('<trigger order|trigger orders>', is({ order: 'trigger' })),
  ...(['critical', 'draw', 'front', 'heal', 'over'] as const).flatMap((trigger) => [
    say(`<[${trigger}]|${trigger}> <trigger|triggers|trigger unit|trigger units>`, is({ trigger })),
    say(`[${trigger}]`, is({ trigger })),
  ]),
]);
define('tail', [
  say(" and grade less than or equal to your vanguard<'s grade|'s|>", () => (c) => ({ maxGrade: c.vgGrade })),
  say(' <and|with> <the |>{keyword}<| ability>', ({ keyword }) =>
    where((c, uid) => c.hasAbility(uid, keyword)),
  ),
  say(' <and|with> the {keyword} ability or the {keyword2} ability', ({ keyword, keyword2 }) =>
    where((c, uid) => [keyword, keyword2].some((name) => c.hasAbility(uid, name))),
  ),
  say(' <and|and with> {names} in <its|their> card name', ({ names }) => () => ({ has: names })),
  say(' and without <sentinel|"sentinel">', is({ sentinel: false })),
  say(" that <was|were> placed by your card's ability this turn", () =>
    where((c, uid) => c.arrival(uid)?.by?.side === c.me),
  ),
  say(" placed by your card's ability this turn", () => where((c, uid) => c.arrival(uid)?.by?.side === c.me)),
  say(' that <was|were> in ride deck', () => where((c, uid) => c.card(uid).home === 'ride')),
  say(' on <your |>(rc)', () => where((c, uid) => c.card(uid).circle !== 'V')),
  say(' on <your |>(vc)', () => where((c, uid) => c.card(uid).circle === 'V')),
  say(' on <your |><(vc) or (rc)|(rc) or (vc)>', () => where((c, uid) => c.onField(uid))),
  say(' in the center column', is({ at: ['V', 'BC'] })),
  say(' in your back row center< (rc)|>', is({ at: 'BC' })),

  // What else is said of the card holds for both halves.
  say(' with {names} in <its|their> card name or {races}', ({ names, races }) => (c) => ({
    where: (uid) => c.is(uid, { has: names }) || c.is(uid, { race: races }),
  })),
  say(' with {names} in <its|their> card name', ({ names }) => () => ({ has: names })),
  say(' without {names} in <its|their> card name', ({ names }) =>
    where((c, uid) => !c.is(uid, { has: names })),
  ),
  say(' with {names} in <its|their> different card name from this <unit|card>', ({ names }) => (c) => ({
    has: names,
    where: otherName(c, [c.self]),
  })),
  say(' <other than|except> {names}', ({ names }) => (c) => ({
    where: (uid) => !c.is(uid, { name: names }),
  })),
  say(' with grade {n} or <greater|higher>', ({ n }) => () => ({ minGrade: n })),
  say(' with grade {n} or <less|lower>', ({ n }) => () => ({ maxGrade: n })),
  say(" with grade <less than or equal to|equal to or less than> your vanguard<'s grade|'s|>", () => (c) => ({
    maxGrade: c.vgGrade,
  })),
  say(" with grade less than your vanguard<'s grade|'s|>", () => (c) => ({ maxGrade: c.vgGrade - 1 })),
  say(" with the same grade as your vanguard<'s grade|'s|>", () => (c) => ({ grade: c.vgGrade })),
  // It is one of them itself, unless the text says "another" or "other".
  say(' with the same card name as <this unit|this card>', () => where((c, uid) => sameName(c, uid, c.self))),
  say(' with a different card name from <this unit|this card>', () => (c) => ({
    where: otherName(c, [c.self]),
  })),
  // This unit is in its own column, unless the text says "other".
  say(' in the same column as this unit', () =>
    where((c, uid) => uid === c.self || c.sharesColumn(uid, c.self)),
  ),
  say(' in the same column as {that}', ({ that }) => (c, s) => {
    const cards = that(c, s);
    return { where: (uid) => cards.some((other) => c.sharesColumn(uid, other)) };
  }),
  say(' in that column', () => (c, s) => {
    const cards = s.it;
    return { where: (uid) => cards.some((other) => c.sharesColumn(uid, other)) };
  }),
  say(' in the same column as a unit being attacked by this unit', () =>
    where((c, uid) => !!c.battle?.targets.some((other) => c.sharesColumn(uid, other))),
  ),
  say(' with the same grade as {that}', ({ that }) => (c, s) => ({
    grade: that(c, s).map((uid) => c.grade(uid)),
  })),
  say(' with the same grade as the unit your opponent retired', () => (c, s) => ({
    grade: s.cardsOf(c, 'retire').map((uid) => c.grade(uid)),
  })),
  say(' with <odd|even> <grade|grades>', (_, __, said) => {
    const odd = /odd/i.test(said) ? 1 : 0;
    return where((c, uid) => c.grade(uid) % 2 === odd);
  }),
  say(' other than {card}', ({ card }) => (c, s) => ({ where: (uid) => !c.is(uid, card(c, s)) })),
  say(' other than {card} and {card2}', ({ card, card2 }) => (c, s) => ({
    where: (uid) => !c.is(uid, card(c, s)) && !c.is(uid, card2(c, s)),
  })),
  say(' with [critical] {digits} or <greater|more>', ({ digits }) =>
    where((c, uid) => c.critical(uid) >= digits),
  ),
  say(' with original [shield] {digits}', ({ digits }) =>
    where((c, uid) => c.originalShield(uid) === digits),
  ),
  say(' with grade less than or equal to {number}', ({ number }) => (c, s) => ({ maxGrade: number(c, s) })),
  say(' with grade less than or equal to {that}', ({ that }) => (c, s) => ({
    maxGrade: Math.max(-1, ...that(c, s).map((uid) => c.grade(uid))),
  })),
  say(' with grade less than or equal to your vanguard or your card conducting training', () => (c) => ({
    maxGrade: Math.max(c.vgGrade, ...c.orderZone({ mark: 'training' }).map((uid) => c.grade(uid))),
  })),
  say(' with the same grade as {number}', ({ number }) => (c, s) => ({ grade: number(c, s) })),
  say(' with only {name} for their clan', ({ name }) => () => ({ clan: name })),
  say(' not named {names}', ({ names }) => where((c, uid) => !c.is(uid, { name: names }))),
  say(' and [power] {digits} or less', ({ digits }) => where((c, uid) => c.power(uid) <= digits)),
  say(' with original [power] {digits} or <greater|more>', ({ digits }) =>
    where((c, uid) => c.originalPower(uid) >= digits),
  ),
  say(' with original [power] {digits} or less', ({ digits }) =>
    where((c, uid) => c.originalPower(uid) <= digits),
  ),
  say(' with the same card name as that played order', () => (c, s) => ({
    where: (uid) => s.about.some((order) => sameName(c, uid, order)),
  })),
  say(' that is not grade {n}', ({ n }) => where((c, uid) => c.grade(uid) !== n)),
  say(' with original card name {name}', ({ name }) => where((c, uid) => c.def(uid).name === name)),
  say(
    ' with both the card name of the card {spent} and {names} in its card name',
    ({ spent, names }) =>
      (c, s) => ({
        has: names,
        where: (uid) => spent(c, s).some((paid) => c.is(uid, { has: c.def(paid).name })),
      }),
  ),
  say(' with {names} in its original card name', ({ names }) =>
    where((c, uid) => names.some((name) => isInName(name, c.def(uid).name))),
  ),
  say(' with a different original card name from this unit', () =>
    where((c, uid) => c.def(uid).name !== c.def(c.self).name),
  ),
  say(
    ' with {names} in <its|their> card name <or|and> only {race} for its clan',
    ({ names, race }, _, said) =>
      / name or only /i.test(said)
        ? (c) => ({ where: (uid) => c.is(uid, { has: names }) || c.is(uid, { clan: race }) })
        : () => ({ has: names, clan: race }),
  ),
  say(
    ' with {names} in <its|their> card name <or|and> only {name} for its clan',
    ({ names, name }, _, said) =>
      / name or only /i.test(said)
        ? (c) => ({ where: (uid) => c.is(uid, { has: names }) || c.is(uid, { clan: name }) })
        : () => ({ has: names, clan: name }),
  ),
  say(' with <|an >originaldress', () => where((c, uid) => c.under(uid).length > 0)),
  say(' with the same card name as <a|any> card in {place}', ({ place }) => (c, s) => {
    const others = place.cards(c, s, {});
    return { where: (uid) => others.some((other) => other !== uid && sameName(c, uid, other)) };
  }),
  say(
    ' with {names} in <its|their> different card name from {paidcards}',
    ({ names, paidcards }) =>
      (c, s) => ({
        has: names,
        where: otherName(c, paidcards(c, s)),
      }),
  ),
  say(' with the [overdress] ability or the {keyword} ability', ({ keyword }) =>
    where((c, uid) => c.is(uid, { tag: 'overdress' }) || c.hasAbility(uid, keyword)),
  ),
  say(' not in the same column as this unit', () =>
    where((c, uid) => uid !== c.self && !c.sharesColumn(uid, c.self)),
  ),
  say(' with [power] {digits}', ({ digits }) => where((c, uid) => c.power(uid) === digits)),
  say(" with grade greater than or equal to your vanguard<'s grade|'s|>", () => (c) => ({
    minGrade: c.vgGrade,
  })),
  say(' with a different grade from {paidcards}', ({ paidcards }) => (c, s) => {
    const grades = paidcards(c, s).map((uid) => c.grade(uid));
    return { where: (uid) => !grades.includes(c.grade(uid)) };
  }),
  say(
    ' chosen by the ability of <the |a |an |>{card} <in|into> order zone this turn',
    ({ card }) =>
      (c, s) => ({
        where: (uid) => c.pastOf(uid, 'chosen', (_, then) => then.isBy(card(c, s))).length > 0,
      }),
  ),
  say(' that <was|were> not chosen by this ability this turn', () =>
    where((c, uid) => !c.pastOf(uid, 'chosen', ({ by }) => isThis(c, by)).length),
  ),
  say(
    ' that <was|were> not chosen by the [act] ability of a card with the same card name as this card this turn',
    () =>
      where(
        (c, uid) =>
          !c.pastOf(
            uid,
            'chosen',
            (e, then) => isAct(c, e.by) && then.isBy({ where: (by) => sameName(c, by, c.self) }),
          ).length,
      ),
  ),
  say(' with the same card name as the unit called by this effect', () => (c, s) => ({
    where: (uid) => s.cardsOf(c, 'call').some((called) => sameName(c, uid, called)),
  })),
  say(' with the same card name as {paidcards}', ({ paidcards }) => (c, s) => {
    const cards = paidcards(c, s);
    return { where: (uid) => cards.some((other) => other !== uid && sameName(c, uid, other)) };
  }),
  say(' with a different card name from the unit chosen by this ability', () => (c, s) => ({
    where: otherName(c, s.chosen),
  })),
  say(' with a different card name from {paidcards}', ({ paidcards }) => (c, s) => ({
    where: otherName(c, paidcards(c, s)),
  })),
  say(' that do not have the same grade as the cards in {place}', ({ place }) => (c, s) => {
    const grades = c.known(place.cards(c, s, {})).map((uid) => c.grade(uid));
    return { where: (uid) => !grades.includes(c.grade(uid)) };
  }),
  say(' in another column', () => where((c, uid) => !c.sharesColumn(uid, c.self))),
  say(' with the same card name as your vanguard', () => (c) => ({ where: (uid) => sameName(c, uid, c.vg) })),
  say(' with the same race as your vanguard', () => (c) => ({ race: racesOf(c.def(c.vg)) })),
  say(' with a different card name from <all |the |>cards in {place}', ({ place }) => (c, s) => ({
    where: otherName(c, place.cards(c, s, {})),
  })),
  say(' with a different card name from all of your {unit}', ({ unit }) => (c, s) => ({
    where: otherName(c, unitsOf(unit.rank, unit.which, 'me')(c, s)),
  })),
  say(
    ' with {names} in <its|their> different card name from all of your {unit}',
    ({ names, unit }) =>
      (c, s) => ({ has: names, where: otherName(c, unitsOf(unit.rank, unit.which, 'me')(c, s)) }),
  ),
  say(' <in the back row|on the back row>', is({ row: 'back' })),
  say(' <in the front row|on the front row>', is({ row: 'front' })),
  say(' without <sentinel|"sentinel"|"[cont]:sentinel"|[cont]:sentinel>', is({ sentinel: false })),
  say(' with <sentinel|"sentinel"|"[cont]:sentinel"|[cont]:sentinel>', is({ sentinel: true })),
  say(' conducting training', is({ mark: 'training' })),
  say(' and a different card name from <this unit|this card>', () => (c) => ({
    where: otherName(c, [c.self]),
  })),
  say(' and a different card name from your vanguard', () => (c) => ({ where: otherName(c, [c.vg]) })),
  say(' with {names} in <its|their> different card name from your vanguard', ({ names }) => (c) => ({
    has: names,
    where: otherName(c, [c.vg]),
  })),
  say(' with {race} in <its race|their race|its races|their races>', ({ race }) => where(hasInRace(race))),
  say(' with {race} and {race2}', ({ race, race2 }) =>
    where((c, uid) => c.is(uid, { race }) && c.is(uid, { race: race2 })),
  ),
  say(' <other than|except> this <card|unit>', is({ other: true })),
  say(' <other than|except> <a|an> {card}', ({ card }) => (c, s) => ({
    where: (uid) => !c.is(uid, card(c, s)),
  })),
  say(' without {tag}', ({ tag }) => where((c, uid) => !c.is(uid, { tag }))),
  say(' with {tag}', ({ tag }) => () => ({ tag })),
  say(' with persona ride', is({ persona: true })),
  say(' with <"boost"|[boost]|boost>', is({ boost: true })),
  say(' with the [overdress] ability', is({ tag: 'overdress' })),
  say(' with the [xoverdress] ability', is({ tag: 'xoverdress' })),
  say(' in the [overdress] state', is({ tag: 'overdress', dressed: true })),
  say(' in the [overdress] or [xoverdress] state', () => where((c, uid) => c.is(uid, { dressed: true }))),
  say(' in the [xoverdress] state', is({ tag: 'xoverdress', dressed: true })),
  say(' with only {race} for its clan', ({ race }) => () => ({ clan: race })),
  say(' with only {name} for its clan', ({ name }) => () => ({ clan: name })),
  say(' with a clan icon', () => where((c, uid) => c.g.clan(uid) !== undefined)),
  say(' with the [revoldress] ability', is({ tag: 'revoldress' })),
  say(' that <is|are> not being attacked', () => where((c, uid) => !c.battle?.targets.includes(uid))),
  say(' with {digits} or more [critical]', ({ digits }) => where((c, uid) => c.critical(uid) >= digits)),
  say(' with {n} or more [critical]', ({ n }) => where((c, uid) => c.critical(uid) >= n)),
  say(' with <a|an> {markername} marker', ({ markername }) => () => ({ marked: markername })),
  say(' on <a |your |>front row (rc)', is({ row: 'front' })),
  say(' on <a |your |>back row (rc)', is({ row: 'back' })),
  say(' in <its|their> center column', is({ at: ['V', 'BC'] })),
  say(' in {place}', ({ place }) => (c, s) => ({ where: (uid) => place.cards(c, s, {}).includes(uid) })),
  say(' with grade equal to {number}', ({ number }) => (c, s) => ({ grade: number(c, s) })),
  say(" with grade equal to your vanguard's grade +{digits} or greater", ({ digits }) => (c) => ({
    minGrade: c.vgGrade + digits,
  })),
  say(' placed by the ability of your card this turn', () =>
    where((c, uid) => c.arrival(uid)?.by?.side === c.me),
  ),
  say(" placed by your vanguard's ability this turn", () =>
    where((c, uid) => {
      const placed = c.arrival(uid);
      return placed !== null && byVanguard(placed, c);
    }),
  ),
  say(' with {names} in <its|their> same card name as this unit', ({ names }) => (c) => ({
    has: names,
    where: (uid) => sameName(c, uid, c.self),
  })),
  say(' in the {statename} state', ({ statename }) => where((c, uid) => c.inState(statename, uid))),
  say(" with only the same clan as your vanguard's clan", () => (c) => ({
    where: (uid) => c.g.clan(c.vg) !== undefined && c.g.clan(uid) === c.g.clan(c.vg),
  })),
  say(' with the [xoverdress] ability', is({ tag: 'xoverdress' })),
  say(' with only {name} for its clan', ({ name }) => () => ({ clan: name })),
  say(' with the same card name as any of your {unit}', ({ unit }) => (c, s) => ({
    where: (uid) => unitsOf(unit.rank, unit.which, 'me')(c, s).some((other) => sameName(c, uid, other)),
  })),
  say(' with <a|an> <odd|even> grade', (_, __, said) => {
    const rest = /odd/i.test(said) ? 1 : 0;
    return where((c, uid) => c.grade(uid) % 2 === rest);
  }),
  say(' and grade equal to {number}', ({ number }) => (c, s) => ({ grade: number(c, s) })),
  say(' not being attacked', () => where((c, uid) => !c.battle?.targets.includes(uid))),
  say(' <|and >without <regalis piece|[regalis piece]>', () => (c) => ({ where: notRegalis(c) })),
  say(
    ' with the <declared grade|same grade as the declared grade|same grade as the grade declared for this effect>',
    () => (c, s) => ({ where: (uid) => c.grade(uid) === s.declared }),
  ),
  say(' with the same card name as {that}', ({ that }) => (c, s) => ({
    where: (uid) => that(c, s).some((other) => sameName(c, uid, other)),
  })),
  say(' with the same card name as any card in bind', () =>
    where((c, uid) => c.bind().some((other) => sameName(c, uid, other))),
  ),
  say(' with the same card name as any of your units', () =>
    where((c, uid) => c.units().some((other) => sameName(c, uid, other))),
  ),
  say(
    ' other than <[over]|[over] triggers|over triggers>',
    is({ trigger: ['critical', 'draw', 'front', 'heal'] }),
  ),
  say(' <that is|that are> [rest]', is({ stand: false })),
  say(' <that is|that are> [stand]', is({ stand: true })),
  say(' in <your|the|their> back row', is({ row: 'back' })),
  say(' in <your|the|their> front row', is({ row: 'front' })),
  say(' with a different card name from your vanguard', () => (c) => ({ where: otherName(c, [c.vg]) })),
  say(' with the same card name as your vanguard', () => where((c, uid) => sameName(c, uid, c.vg))),
  say(' with only one clan', () => where((c, uid) => c.g.clan(uid) !== undefined)),
  say(' with [power] {digits} or <less|lower>', ({ digits }) => where((c, uid) => c.power(uid) <= digits)),
  say(' with [power] {digits} or <greater|higher|more>', ({ digits }) =>
    where((c, uid) => c.power(uid) >= digits),
  ),
  say(' with [power] greater than or equal to {number}', ({ number }) => (c, s) => {
    const least = number(c, s);
    return { where: (uid) => c.power(uid) >= least };
  }),
  say(' with [power] greater than this unit', () => where((c, uid) => c.power(uid) > c.power(c.self))),
  say(' on (rc) with <a|an|your> {markername} <marker|markers>', ({ markername }) => () => ({
    marked: markername,
  })),
  say(' on (rc) with <your |>{markername} markers', ({ markername }) => () => ({ marked: markername })),
  say(' placed from {place} this turn', ({ place }) => (c) => ({
    where: (uid) => place.zones.some((zone) => zone === c.arrival(uid)?.from),
  })),
  say(' that <was|were> not placed this turn', is({ placedThisTurn: false })),
  say(' <placed|that was placed|that were placed><| on (rc)> this turn', is({ placedThisTurn: true })),
]);
/** The words for a part of the cost. Only the cards of that part are meant: "discarded" leaves out the soul. */
const SPENT: [words: string, ways: PaidKind[]][] = [
  ['revealed', ['reveal']],
  ['bound', ['bind']],
  ['discarded', ['discard']],
  ['retired', ['retire']],
  ['[rest]', ['rest']],
  ['[soul-blast]', ['soul']],
  ['put into soul', ['toSoul']],
  ['<put into drop|put on the deck|returned to the deck|chosen|called>', ['other']],
  ['put', ['toSoul', 'other']],
];
define(
  'spent',
  SPENT.map(([words, ways]) => say(words, () => (c, s) => s.paidWith(c, ways))),
);
/** Cards that the ability has done something with, or that its cost was paid with. */
define('paidcards', [
  say(
    '<the card|the unit> <chosen|returned|revealed|put|put into soul|put into drop|bound|discarded> by this effect',
    () => (_, s) => (s.chosen.length ? s.chosen : s.it),
  ),
  // The one that was chosen may have stayed where it was.
  say('the unit retired by this effect', () => (c, s) => s.cardsOf(c, 'retire')),
  say('<the card|the cards|the unit> {spent} for this cost', ({ spent }) => spent),
]);
define('tails', [say('', () => ANY), say('{tail}{tails}', ({ tail, tails }) => both(tail, tails))]);
define('single', [
  say('{noun}{tails}', ({ noun, tails }) => both(noun, tails)),
  say('{adjective} {single}', ({ adjective, single }) => both(adjective, single)),
  // "A grade 3 with … in its card name"
  say('{adjective}{tail}{tails}', ({ adjective, tail, tails }) => both(adjective, both(tail, tails))),
  say('grade {n}', ({ n }) => () => ({ grade: n })),
  say('grade {n} or <greater|higher>', ({ n }) => () => ({ minGrade: n })),
  say('grade {n} or <less|lower>', ({ n }) => () => ({ maxGrade: n })),
]);
// "A normal order or a set order with …": what is said of one of them does not hold for the other.
define('card', [
  say('{single}', ({ single }) => single),
  say('{single}<, or | or |, ><a |an |one |up to one |>{card}', ({ single, card }) => either(single, card)),
]);

define('some', [
  say(
    '{quantity} {card} with different <card name|card names>{tail} from {place}',
    ({ quantity, card, tail, place }) => ({
      quantity,
      distinct: 'name' as const,
      whose: place.whose,
      wanted: both(card, tail),
      of: (c, s) => place.cards(c, s, both(card, tail)(c, s)),
    }),
  ),
]);
define('some', [
  say('{quantity} {card} from {place}{tail}', ({ quantity, card, place, tail }) => ({
    quantity,
    whose: place.whose,
    ...(place.pile !== 'rears' && { wanted: both(card, tail) }),
    ...(place.among && { among: place.among }),
    of: (c, s) => place.cards(c, s, both(card, tail)(c, s)),
  })),
  say(
    '{quantity} {card} from {place} with <the |>same race as your vanguard and different card name',
    ({ quantity, card, place }) => ({
      quantity,
      distinct: 'name' as const,
      whose: place.whose,
      of: (c, s) => place.cards(c, s, both(card, () => ({ race: racesOf(c.def(c.vg)) }))(c, s)),
    }),
  ),
  say('{quantity} of your {unit} being attacked by a rear-guard', ({ quantity, unit }) => ({
    quantity,
    whose: 'me' as const,
    of: (c, s) =>
      c.battle?.attacker === c.oppVg
        ? []
        : attacked(c).filter((uid) => unitsOf(unit.rank, unit.which, 'me')(c, s).includes(uid)),
  })),
  say('{quantity} of your {unit} with different card name', ({ quantity, unit }) => ({
    quantity,
    distinct: 'name' as const,
    whose: 'me' as const,
    of: unitsOf(unit.rank, unit.which, 'me'),
  })),
]);
/** A number that one unit has. */
const ofIt =
  (what: (c: Query, uid: number) => number): (() => Count) =>
  () =>
  (c, s) =>
    s.it.reduce((sum, uid) => sum + what(c, uid), 0);
define('number', [
  say(
    "that unit's original [power]",
    ofIt((c, uid) => c.originalPower(uid)),
  ),
  say(
    "that unit's [power]",
    ofIt((c, uid) => c.power(uid)),
  ),
  say("this unit's original [power]", () => (c) => c.originalPower(c.self)),
  say("this unit's [power]", () => (c) => c.power(c.self)),
  say(
    'the original [power] of {paidcards}',
    ({ paidcards }) =>
      (c, s) =>
        paidcards(c, s).reduce((sum, uid) => sum + c.originalPower(uid), 0),
  ),
  say(
    'the sum of the original [power] of {that}',
    ({ that }) =>
      (c, s) =>
        that(c, s).reduce((sum, uid) => sum + c.originalPower(uid), 0),
  ),
  say(
    'the original [shield] of {paidcards}',
    ({ paidcards }) =>
      (c, s) =>
        paidcards(c, s).reduce((sum, uid) => sum + c.originalShield(uid), 0),
  ),
  say(
    'the original [shield] of {that}',
    ({ that }) =>
      (c, s) =>
        that(c, s).reduce((sum, uid) => sum + c.originalShield(uid), 0),
  ),
  say(
    'the original [shield] of the boosting unit',
    () => (c) => (c.battle?.boosters ?? []).reduce((sum, uid) => sum + c.originalShield(uid), 0),
  ),
]);
define('number', [
  say('that increase in [power]', () => (c) => {
    const { event } = c as Ctx;
    return event?.type === 'strengthened' ? event.power : 0;
  }),
]);
/** Units that were retired this turn. */
const retired =
  (whose: 'me' | 'opp'): ((slots: { hows: EventTest[] }) => Count) =>
  ({ hows }) =>
  (c) =>
    c.past(
      'retired',
      (e, { phase }) =>
        e.side === (whose === 'me' ? c.me : c.opp) &&
        e.circle !== null &&
        hows.every((how) => how(e, c as Ctx, phase)),
    ).length;
define('count', [say("of your opponent's rear-guards retired{hows} this turn", retired('opp'))]);
define('some', [
  say("<one of any player's|any player's> {unit}", ({ unit }) => ({
    quantity: { n: 1 },
    whose: 'opp' as const,
    of: (c, s) => (['opp', 'me'] as const).flatMap((whose) => unitsOf(unit.rank, unit.which, whose)(c, s)),
  })),
  say('any number of your {unit}', ({ unit }) => ({
    quantity: { any: true },
    whose: 'me' as const,
    of: unitsOf(unit.rank, unit.which, 'me'),
  })),
  say('<a unit|one of those units> that attacked', () => ({
    quantity: { n: 1 },
    whose: 'me' as const,
    of: attacking,
  })),
  say('a {tokenname} token alchemix with this card', () => ({
    quantity: { n: 1 },
    whose: 'me' as const,
    of: (c) => c.rears({ where: (uid) => c.under(uid).includes(c.self) }),
  })),
  say('{quantity} of your {unit} for every {n} {count}', ({ quantity, unit, n, count }) => ({
    quantity: { ...quantity, times: forEvery(n, count) },
    whose: 'me' as const,
    of: unitsOf(unit.rank, unit.which, 'me'),
  })),
  say('{quantity} of your attacking <unit|units>', ({ quantity }) => ({
    quantity,
    whose: 'me' as const,
    of: (c) => (c.myTurn ? attacking(c) : []),
  })),
  say('{quantity} of those guardians', ({ quantity }) => ({
    quantity,
    whose: 'opp' as const,
    of: (c, s) => s.it.filter((uid) => c.oppGuardians().includes(uid)),
  })),
  say("{quantity} of your opponent's attacking {unit}", ({ quantity, unit }) => ({
    quantity,
    whose: 'opp' as const,
    of: (c, s) =>
      c.myTurn ? [] : attacking(c).filter((uid) => unitsOf(unit.rank, unit.which, 'opp')(c, s).includes(uid)),
  })),
  say('{quantity} of your attacked <unit|units>', ({ quantity }) => ({
    quantity,
    whose: 'me' as const,
    of: attacked,
  })),
]);
define('number', [
  say(
    '{number} +{digits}',
    ({ number, digits }) =>
      (c, s) =>
        number(c, s) + digits,
  ),
]);
define('one', [say('<a |an |one |>{card}', ({ card }) => card)]);

// ── Units ────────────────────────────────────────────────────────────────────────────────────────

const RANKS: [string, Rank][] = [
  ['<unit|units>', 'units'],
  ['<rear-guard|rear-guards|rearguard|rearguards|rear guard|rear guards>', 'rears'],
  ['<vanguard|vanguards>', 'vanguard'],
  ['<guardian|guardians>', 'guardians'],
];
define(
  'rank',
  RANKS.map(([words, rank]) => say(words, () => rank)),
);
define('unit', [
  say('{unit}<, or | or ><a |an |your >{unit2}', ({ unit, unit2 }) =>
    unit.rank === unit2.rank
      ? { rank: unit.rank, which: either(unit.which, unit2.which), apart: true }
      : undefined,
  ),
  say('{unit}<, or | or >{unit2}', ({ unit, unit2 }) =>
    unit.rank === unit2.rank ? { rank: unit.rank, which: either(unit.which, unit2.which) } : undefined,
  ),
  say('<"friend"|"friends">{tails}', ({ tails }) => ({
    rank: 'units' as const,
    which: both(
      where((c, uid) => c.inState('Friends', uid)),
      tails,
    ),
  })),
  say('{rank}{tails}', ({ rank, tails }) => ({ rank, which: tails })),
  say('vanguard or rear-guard{tails}', ({ tails }) => ({
    rank: 'units' as const,
    which: both(
      where((c, uid) => c.card(uid).zone === 'circle'),
      tails,
    ),
  })),
  // "Your [Glitter]", "one of your front row [Happy Toys]"
  say('<[glitter]|glitter>{tails}', ({ tails }) => ({
    rank: 'units' as const,
    which: both(() => ({ tag: 'glitter' }), tails),
  })),
  say('[happy toys]{tails}', ({ tails }) => ({
    rank: 'units' as const,
    which: both(() => ({ tag: 'happy toys' }), tails),
  })),
  say('{adjective} {unit}', ({ adjective, unit }) =>
    unit.apart ? undefined : { ...unit, which: both(adjective, unit.which) },
  ),
  say('{names}{tails}', ({ names, tails }) => ({
    rank: 'units' as const,
    which: both(() => ({ name: names }), tails),
  })),
  say('{race}{tails}', ({ race, tails }) => ({
    rank: 'units' as const,
    which: both(() => ({ race }), tails),
  })),
  // "All of your <Man> and <Valkyrie>": whatever is one of them
  say('{race} and {race2}{tails}', ({ race, race2, tails }) => ({
    rank: 'units' as const,
    which: both(() => ({ race: [race, race2] }), tails),
  })),
  // Only with more words after it: "cards" alone could be anywhere.
  say('<card|cards>{tail}{tails}', ({ tail, tails }) => ({
    rank: 'units' as const,
    which: both(tail, tails),
  })),
  say('{tokenname} <token|tokens>{tails}', ({ tokenname, tails }) => ({
    rank: 'units' as const,
    which: both(() => ({ name: tokenname }), tails),
  })),
]);

const STANDING: Record<Rank, (c: Query, mine: boolean) => number[]> = {
  units: (c, mine) => (mine ? c.units() : c.oppUnits()),
  rears: (c, mine) => (mine ? c.rears() : c.oppRears()),
  vanguard: (c, mine) => [mine ? c.vg : c.oppVg],
  guardians: (c, mine) => (mine ? c.guardians() : c.oppGuardians()),
};
/** Units of one side that fit a description. */
export const unitsOf =
  (rank: Rank, which: Which, whose: 'me' | 'opp'): Cards =>
  (c, s) => {
    const filter = which(c, s);
    return STANDING[rank](c, whose === 'me').filter((uid) => c.is(uid, filter));
  };

// ── Elsewhere ────────────────────────────────────────────────────────────────────────────────────

/** Every circle. */
export const FIELD: Place = {
  whose: 'me',
  zones: ['circle'],
  circles: CIRCLES,
  cards: (c, _, filter) => c.units(filter),
};
const pile = (zone: 'hand' | 'soul' | 'drop' | 'bind'): Place => ({
  whose: 'me',
  zones: [zone],
  pile: zone,
  cards: (c, _, filter) => c[zone](filter),
});
const together = (...places: Place[]): Place => ({
  whose: 'me',
  zones: places.flatMap(({ zones }) => zones),
  circles: places.flatMap(({ circles = [] }) => circles),
  cards: (c, s, filter) => places.flatMap((place) => place.cards(c, s, filter)),
});
const PILES: [string, Place][] = [
  ['hand', pile('hand')],
  ['soul', pile('soul')],
  ['drop', pile('drop')],
  ['bind', pile('bind')],
  ['damage zone', { whose: 'me', zones: ['damage'], cards: (c, _, f) => c.damage(f) }],
  [
    '<your |>face up damage zone<| cards>',
    { whose: 'me', zones: ['damage'], cards: (c, _, f) => c.damage({ ...f, up: true }) },
  ],
  [
    '<your |>face down bind',
    { whose: 'me', zones: ['bind'], cards: (c, _, f) => c.bind({ ...f, up: false }) },
  ],
  ['order zone', { whose: 'me', zones: ['order'], pile: 'order', cards: (c, _, f) => c.orderZone(f) }],
  ['memory', { whose: 'me', zones: ['order'], cards: (c, _, f) => c.memory(f) }],
  ['ride deck', { whose: 'me', zones: ['ride'], cards: (c, _, f) => c.rideDeck(f) }],
  ['<the |>deck', { whose: 'me', zones: ['deck'], cards: (c, _, f) => c.deck(f) }],
  ['<your |>(gc)', { whose: 'me', zones: ['gc'], cards: (c, _, f) => c.guardians(f) }],
  [
    '<your |>rear-guards',
    { whose: 'me', zones: ['circle'], circles: REAR_CIRCLES, pile: 'rears', cards: (c, _, f) => c.rears(f) },
  ],
  [
    '<your |>(rc)',
    {
      whose: 'me',
      zones: ['circle'],
      circles: REAR_CIRCLES,
      pile: 'rears',
      cards: (c, _, f) => [...c.rears(f), ...c.music(f)],
    },
  ],
  [
    '(vc)',
    {
      whose: 'me',
      zones: ['circle', 'beside'],
      circles: ['V'],
      // The vanguard, and what it is armed with
      cards: (c, _, f) => [...c.units({ ...f, at: 'V' }), ...c.beside('arms', f)],
    },
  ],
  ["your opponent's order zone", { whose: 'opp', zones: ['order'], cards: (c, _, f) => c.oppOrderZone(f) }],
  ["your opponent's drop", { whose: 'opp', zones: ['drop'], cards: (c, _, f) => c.oppDrop(f) }],
  ["your opponent's soul", { whose: 'opp', zones: ['soul'], cards: (c, _, f) => c.oppSoul(f) }],
  ["your opponent's bind", { whose: 'opp', zones: ['bind'], cards: (c, _, f) => c.oppBind(f) }],
  [
    '<them|among them|among those cards>',
    {
      whose: 'me',
      zones: [],
      among: (_, s) => s.left,
      cards: (c, s, f) => s.left.filter((uid) => c.is(uid, f)),
    },
  ],
];
define('place', [
  ...PILES.map(([words, place]) => say(words, () => place)),
  say('<the |>{circle} (rc)', ({ circle: at }) => ({
    whose: 'me',
    zones: ['circle'],
    circles: [at],
    cards: (c, _, f) => c.rears({ ...f, at }),
  })),
  ...PILES.map(([words, place]) =>
    say(`${words}<, or | or |, and | and |, >{place}`, ({ place: other }) => together(place, other)),
  ),
]);

define('quantity', [
  say('up to <a total of |>{n}', ({ n }): Quantity => ({ n, upTo: true })),
  say('any number of', (): Quantity => ({ any: true })),
  say('{n}', ({ n }): Quantity => ({ n })),
  say('all', (): Quantity => ({ n: 99 })),
]);
define('some', [
  say(
    '{quantity} {card} <each |>with {names} in their different <original |>card name{tails} from {place}',
    ({ quantity, card, names, tails, place }, _, said) => ({
      quantity,
      ...(/ different original /i.test(said)
        ? { together: (c: Query, a: number, b: number) => c.def(a).name !== c.def(b).name }
        : { distinct: 'name' as const }),
      whose: place.whose,
      ...(place.among && { among: place.among }),
      ...(place.pile !== 'rears' && { wanted: both(card, tails) }),
      of: (c: Query, s: Scene) => place.cards(c, s, both(both(card, tails), () => ({ has: names }))(c, s)),
    }),
  ),
  say(
    '{quantity} {card} without {names} in their different card name from {place}',
    ({ quantity, card, names, place }) => {
      const others = both(
        card,
        where((c, uid) => !c.is(uid, { has: names })),
      );
      return {
        quantity,
        distinct: 'name' as const,
        whose: place.whose,
        ...(place.among && { among: place.among }),
        ...(place.pile !== 'rears' && { wanted: card }),
        of: (c: Query, s: Scene) => place.cards(c, s, others(c, s)),
      };
    },
  ),
  say('{quantity} {card} on <your |><(vc) or (rc)|(rc) or (vc)>', ({ quantity, card }) => ({
    quantity,
    whose: 'me' as const,
    of: (c: Query, s: Scene) => c.units(card(c, s)),
  })),
  say('{quantity} {card} on <your |>(rc)', ({ quantity, card }) => ({
    quantity,
    whose: 'me' as const,
    of: (c: Query, s: Scene) => c.rears(card(c, s)),
  })),
  say('{quantity} {card} on <your |>(gc)', ({ quantity, card }) => ({
    quantity,
    whose: 'me' as const,
    of: (c: Query, s: Scene) => c.guardians(card(c, s)),
  })),
  say('{quantity} <of the |>{rank} boosted by this unit', ({ quantity }) => ({
    quantity,
    whose: 'me' as const,
    of: (_: Query, s: Scene) => s.about,
  })),
  say('{quantity} face up {card} from damage zone', ({ quantity, card }) => ({
    quantity,
    whose: 'me' as const,
    wanted: card,
    of: (c: Query, s: Scene) => c.damage(both(card, () => ({ up: true }))(c, s)),
  })),

  // "Up to the same number of your rear-guards as the number of cards in soul"
  say('{some} for <each|every> {count}', ({ some, count }) => ({
    ...some,
    quantity: { ...some.quantity, times: count },
  })),
  say('{some} for every {n} {count}', ({ some, n, count }) => ({
    ...some,
    quantity: { ...some.quantity, times: forEvery(n, count) },
  })),
  say('<up to |>the same number of {card} from {place} as {number}', ({ card, place, number }, _, said) => ({
    quantity: { n: 1, times: number, ...(/^up to/i.test(said) && { upTo: true }) },
    whose: place.whose,
    ...(place.among && { among: place.among }),
    ...(place.pile !== 'rears' && { wanted: card }),
    of: (c: Query, s: Scene) => place.cards(c, s, card(c, s)),
  })),
  say(
    '<up to |>the same number of your {unit} with {names} in <its|their> different card name as {number}',
    ({ unit, names, number }, _, said) => ({
      quantity: { times: number, n: 1, ...(/^up to/i.test(said) && { upTo: true }) },
      distinct: 'name' as const,
      whose: 'me' as const,
      of: unitsOf(
        unit.rank,
        both(unit.which, () => ({ has: names })),
        'me',
      ),
    }),
  ),
  say('<up to |>the same number of your {unit} as {number}', ({ unit, number }, _, said) => ({
    quantity: { n: 1, times: number, ...(/^up to/i.test(said) && { upTo: true }) },
    whose: 'me' as const,
    of: unitsOf(unit.rank, unit.which, 'me'),
  })),
  say("<up to |>the same number of your opponent's {unit} as {number}", ({ unit, number }, _, said) => ({
    quantity: { n: 1, times: number, ...(/^up to/i.test(said) && { upTo: true }) },
    whose: 'opp' as const,
    of: unitsOf(unit.rank, unit.which, 'opp'),
  })),

  say("{quantity} of your opponent's {unit}", ({ quantity, unit }) => ({
    quantity,
    whose: 'opp' as const,
    of: unitsOf(unit.rank, unit.which, 'opp'),
  })),
  say('{quantity} of your {unit}', ({ quantity, unit }) => ({
    quantity,
    whose: 'me' as const,
    of: unitsOf(unit.rank, unit.which, 'me'),
  })),
  say('{quantity} of your {unit} being attacked', ({ quantity, unit }) => ({
    quantity,
    whose: 'me' as const,
    of: (c: Query, s: Scene) =>
      attacked(c).filter((uid) => unitsOf(unit.rank, unit.which, 'me')(c, s).includes(uid)),
  })),
  say('{quantity} <unit|of the units|units> being attacked', ({ quantity }) => ({
    quantity,
    whose: 'me' as const,
    of: attacked,
  })),
  say(
    "{quantity} of your opponent's other {unit} in the same column as the unit being attacked",
    ({ quantity, unit }) => ({
      quantity,
      whose: 'opp' as const,
      of: (c, s) => {
        const targets = c.battle?.targets ?? [];
        return unitsOf(
          unit.rank,
          unit.which,
          'opp',
        )(c, s).filter(
          (uid) => !targets.includes(uid) && targets.some((target) => c.sharesColumn(uid, target)),
        );
      },
    }),
  ),
  say('{quantity} {card} from <among |>the revealed cards', ({ quantity, card }) => ({
    quantity,
    whose: 'me' as const,
    among: (c, s) => s.revealed(c),
    of: (c, s) => s.revealed(c).filter((uid) => c.is(uid, card(c, s))),
  })),
  say('{quantity} {card} from the chosen cards', ({ quantity, card }) => ({
    quantity,
    whose: 'me' as const,
    again: true as const,
    among: (_, s) => s.chosen,
    of: (c, s) => s.chosen.filter((uid) => c.is(uid, card(c, s))),
  })),
  say('{quantity} {card}<| in total> from {place}', ({ quantity, card, place }) => ({
    quantity,
    whose: place.whose,
    ...(place.pile !== 'rears' && { wanted: card }),
    ...(place.among && { among: place.among }),
    of: (c, s) => place.cards(c, s, card(c, s)),
  })),
  say('{quantity} of the boosted rear-guards', ({ quantity }) => ({
    quantity,
    whose: 'me' as const,
    of: (c: Query, s: Scene) => s.about.filter((uid) => c.rears().includes(uid)),
  })),
  say('{quantity} <of the revealed cards|card from among the revealed cards>', ({ quantity }) => ({
    quantity,
    whose: 'me' as const,
    among: (c, s) => s.revealed(c),
    of: (c, s) => s.revealed(c),
  })),
  say('{quantity} of the revealed {card}', ({ quantity, card }) => ({
    quantity,
    whose: 'me' as const,
    among: (c, s) => s.revealed(c),
    of: (c, s) => s.revealed(c).filter((uid) => c.is(uid, card(c, s))),
  })),
  say("{quantity} of this card's outerdress units", ({ quantity }) => ({
    quantity,
    whose: 'me' as const,
    of: (c: Query, s: Scene) => s.about.filter((uid) => c.under(uid).includes(c.self)),
  })),
  ...(
    [
      ['discarded', 'discard'],
      ['retired', 'retire'],
      ['called', 'call'],
    ] as const
  ).map(([word, deed]) =>
    say(`{quantity} <of|card from among> the ${word} cards` as '{quantity}', ({ quantity }) => ({
      quantity,
      whose: 'me' as const,
      of: (c: Query, s: Scene) => stillThere(c, doneBy(c, s, deed), deed),
    })),
  ),
  ...(['name', 'grade'] as const).map((distinct) =>
    say(
      `{quantity} {card}< each|> with different ${distinct === 'name' ? '<card name|card names>' : 'grades'} from {place}` as '{quantity}{card}{place}',
      ({ quantity, card, place }) => ({
        quantity,
        distinct,
        whose: place.whose,
        ...(place.pile !== 'rears' && { wanted: card }),
        ...(place.among && { among: place.among }),
        of: (c: Query, s: Scene) => place.cards(c, s, card(c, s)),
      }),
    ),
  ),
]);
/** "Attacking": only while there is a battle, and until that unit leaves. */
export function attacking(c: Query): number[] {
  return c.battle && !c.battle.attackerLeft ? [c.battle.attacker] : [];
}
/** "Being attacked": only while there is a battle. */
function attacked(c: Query): number[] {
  return c.battle?.targets.filter((uid) => c.card(uid).side === c.me) ?? [];
}

/** "All of your units" are also those on guard, and those that share the vanguard circle. */
export const allOf =
  ({ rank, which }: Units): Cards =>
  (c, s) => {
    const filter = which(c, s);
    if (rank === 'units') return [...c.allUnits(filter), ...c.guardians(filter)];
    if (rank === 'vanguard') return c.vanguards.filter((uid) => c.is(uid, filter));
    return unitsOf(rank, which, 'me')(c, s);
  };
/** Cards that something is done to. */
const cards = (whose: 'me' | 'opp', of: Cards) => () => ({ whose, of });
/** "One of the discarded cards": once a card has moved on, it is another one. */
export const stillThere = (c: Query, uids: number[], deed: 'discard' | 'retire' | 'call'): number[] =>
  uids.filter((uid) => (deed === 'call' ? c.onField(uid) : c.card(uid).zone === 'drop'));
/** What the ability has done this to, or else what the event was that made it activate. */
function doneBy(c: Query, s: Scene, deed: Deed): number[] {
  const uids = s.cardsOf(c, deed);
  return uids.length ? uids : s.it;
}
/** Words that say of a card what has been done to it. */
export const PARTICIPLES: [string, Deed][] = [
  ['called', 'call'],
  ['revealed', 'reveal'],
  ['discarded', 'discard'],
  ['bound', 'bind'],
  ['retired', 'retire'],
];
define('that', [
  say(
    '<it|them|they|that unit|those units|that card|those cards|that rear-guard|those searched cards|the searched cards>',
    () => (_, s) => s.it,
  ),
  say(
    '<that|the|those> chosen <unit|units|card|cards|vanguard>',
    () => (_, s) => (s.chosen.length ? s.chosen : s.it),
  ),
  // It is one of those that the ability has looked for.
  say('that card with the {keyword} ability', () => (_, s) => s.it),
  say('that normal unit', () => (_, s) => s.it),
  say('that swapped unit', () => (_, s) => s.it),
  ...PARTICIPLES.map(([word, deed]) =>
    say(`<that|the|those> ${word} <unit|units|card|cards>`, () => (c: Query, s: Scene) => doneBy(c, s, deed)),
  ),
  // The one of that name, which may be the unit that the ability is about
  say('that {name}', ({ name }) => (c, s) => {
    const [spoken = [], about = []] = [s.it, s.about].map((uids) =>
      uids.filter((uid) => c.is(uid, { name })),
    );
    return spoken.length ? spoken : about;
  }),
  // At the end of the turn they are those that the ability has looked up before.
  say(
    'all of the rear-guards [stand] by this effect',
    () => (c, s) => (s.begun ? s.cardsOf(c, 'stand') : s.it),
  ),
  // The unit that the ability is about, whatever else has been spoken of since
  say(
    '<that|the> <placed|attacked|attacking|boosted|token> <unit|units|card|rear-guard>',
    () => (c, s) => (s.about.length && !s.about.includes(c.self) ? s.about : s.it),
  ),
  say("<that opponent's unit|the unit that intercepted>", () => (_, s) => s.about),
]);
const isResult = (said: string): boolean => /\b(?:that|those) (?:chosen|called)\b/i.test(said);
define('them', [
  say('{that}', ({ that }, _, said) => ({
    whose: 'me' as const,
    of: that,
    spokenOf: true as const,
    ...(isResult(said) && { result: true as const }),
  })),
  say('<this unit|this card>', () => ({
    whose: 'me' as const,
    of: (c: Query) => [c.self],
    itself: true as const,
  })),
  say(
    'your vanguard',
    cards('me', (c) => [c.vg]),
  ),
  say(
    'your vanguard and this unit',
    cards('me', (c) => [c.vg, c.self]),
  ),
  say('<the|that> unit that attacked<| this unit>', cards('me', attacking)),
  say(
    'this unit and the unit that attacked',
    cards('me', (c) => [c.self, ...attacking(c)]),
  ),
  say('the card you looked at', () => ({ whose: 'me' as const, of: (_, s) => s.seen })),
  say('{paidcards}', ({ paidcards }) => ({ whose: 'me' as const, of: paidcards })),
  say('all of the cards in {place}', ({ place }) =>
    place.whose === 'me' ? { whose: 'me' as const, of: (c, s) => place.cards(c, s, {}) } : undefined,
  ),
  say(
    "your opponent's vanguard",
    cards('opp', (c) => [c.oppVg]),
  ),
  say('<the unit called by this effect|the units called by this effect>', () => ({
    whose: 'me' as const,
    of: (c, s) => s.cardsOf(c, 'call'),
  })),
  say('all of {that}', ({ that }, _, said) => ({
    whose: 'me' as const,
    of: that,
    ...(isResult(said) && { result: true as const }),
  })),
  say('all of your {card} in {place}', ({ card, place }) => ({
    whose: 'me' as const,
    of: (c, s) => place.cards(c, s, card(c, s)),
  })),
  say('all revealed {card}', ({ card }) => ({
    whose: 'me' as const,
    of: (c, s) => s.cardsOf(c, 'reveal').filter((uid) => c.is(uid, card(c, s))),
  })),
  say('all of your {unit}', ({ unit }) => ({ whose: 'me' as const, of: allOf(unit) })),
  say('all of your {unit} and this unit', ({ unit }) => ({
    whose: 'me' as const,
    of: (c, s) => [...allOf(unit)(c, s), c.self],
  })),
  say('<all|the> {unit} on your (rc)', ({ unit }) => ({
    whose: 'me' as const,
    of: unitsOf('rears', unit.which, 'me'),
  })),
  say('all {unit} on your <front|back> row (rc)', ({ unit }, _, said) => {
    const row = / front row \(rc\)$/i.test(said) ? 'front' : 'back';
    return {
      whose: 'me' as const,
      of: unitsOf(
        'rears',
        both(unit.which, () => ({ row })),
        'me',
      ),
    };
  }),
  say('all {card} <from|in> {place}', ({ card, place }) =>
    place.among ? undefined : { whose: place.whose, of: (c, s) => place.cards(c, s, card(c, s)) },
  ),
  say("all of your and your opponent's {unit}", ({ unit }) => ({
    whose: 'opp' as const,
    of: (c, s) => (['me', 'opp'] as const).flatMap((whose) => unitsOf(unit.rank, unit.which, whose)(c, s)),
  })),
  say("your opponent's attacked unit", () => ({
    whose: 'opp' as const,
    of: (c) => (c.battle?.attacker === c.self ? c.battle.targets : []),
  })),
  say("all of your opponent's {unit}", ({ unit }) => ({
    whose: 'opp' as const,
    of: unitsOf(unit.rank, unit.which, 'opp'),
  })),
  say('{paidcards} and this unit', ({ paidcards }) => ({
    whose: 'me' as const,
    of: (c, s) => [...paidcards(c, s), c.self],
  })),
  say('{that} and this <unit|card>', ({ that }) => ({
    whose: 'me' as const,
    of: (c, s) => [...that(c, s), c.self],
  })),
  say(
    'this unit and your vanguard',
    cards('me', (c) => [c.self, c.vg]),
  ),
]);

/** How many different cards there are among units and cards in a place together. */
export const kinds =
  ({ rank, which }: Units, card: Which, place: Place): Count =>
  (c, s) =>
    c.distinct([...unitsOf(rank, which, 'me')(c, s), ...place.cards(c, s, card(c, s))], 'name');

/** "The number of cards in soul", "your opponent's vanguard's grade". */
define('number', [
  say('the <total |>number of {count}', ({ count }) => count),
  say(
    'the number of your {unit}',
    ({ unit }) =>
      (c, s) =>
        allOf(unit)(c, s).length,
  ),
  say(
    "the number of your opponent's {unit}",
    ({ unit }) =>
      (c, s) =>
        unitsOf(unit.rank, unit.which, 'opp')(c, s).length,
  ),
  say(
    '<the total|the sum of the|the sum of> <grade|grades> of {card} in {place}',
    ({ card, place }) =>
      (c, s) =>
        place.cards(c, s, card(c, s)).reduce((sum, uid) => sum + c.grade(uid), 0),
  ),
  say("<the grade of your opponent's vanguard|your opponent's vanguard's grade>", () => (c) => c.oppVgGrade),
  say("<the grade of your vanguard|your vanguard's grade>", () => (c) => c.vgGrade),
  say("the revealed card's grade -{digits}", ({ digits }) => (c, s) => {
    const [card] = s.cardsOf(c, 'reveal');
    return card === undefined ? -1 : c.grade(card) - digits;
  }),
]);
define('count', [
  say('<grade|grades> of the attacking unit', () => (c) => (c.battle ? c.grade(c.battle.attacker) : 0)),
  say("<grade|grades> of your opponent's vanguard", () => (c) => c.oppVgGrade),
  say(
    '<grade|grades> of {that}',
    ({ that }) =>
      (c, s) =>
        that(c, s).reduce((n, uid) => n + c.grade(uid), 0),
  ),
  say("of your opponent's open (rc)", () => (c) => c.oppOpen().length),
  say(
    "of your opponent's open <front|back> row (rc)",
    (_, __, said) => (c) => c.oppOpen(/front/i.test(said) ? 'front' : 'back').length,
  ),
  say("your opponent's open (rc)", () => (c) => c.oppOpen().length),
  say(
    'of your {markername} markers on your (rc)',
    ({ markername }) =>
      (c) =>
        c.marked(markername).length,
  ),
  say(
    'time you played <a|an> {card} this turn',
    ({ card }) =>
      (c, s) =>
        c.past('orderPlayed', (e, then) => e.side === c.me && then.is(card(c, s))).length,
  ),
  say(
    'time your {unit} is placed this turn',
    ({ unit }) =>
      (c, s) =>
        c.past(
          'placed',
          (e, then) =>
            e.side === c.me && (unit.rank !== 'vanguard' || e.circle === 'V') && then.is(unit.which(c, s)),
        ).length,
  ),
  say(
    'time your {unit} attacked this turn',
    ({ unit }) =>
      (c, s) =>
        c.past(
          'attacked',
          (e, then) =>
            e.side === c.me &&
            (unit.rank === 'units' || (unit.rank === 'vanguard') === (e.circle === 'V')) &&
            then.is(unit.which(c, s)),
        ).length,
  ),
  say('card put into order zone', () => (c, s) => s.cardsOf(c, 'put', { to: ['order'] }).length),
  say(
    '{card} in total from {place}',
    ({ card, place }) =>
      (c, s) =>
        place.cards(c, s, card(c, s)).length,
  ),
  say(
    '{card} with different card name in total in {place}',
    ({ card, place }) =>
      (c, s) =>
        c.distinct(place.cards(c, s, card(c, s)), 'name'),
  ),
  say(
    '{card} in {place} in total that was in ride deck with different card name',
    ({ card, place }) =>
      (c, s) =>
        c.distinct(
          place.cards(c, s, card(c, s)).filter((uid) => c.card(uid).home === 'ride'),
          'name',
        ),
  ),
  say(
    '<type of trigger icon|types of trigger icons> in {place}',
    ({ place }) =>
      (c, s) =>
        c.triggerIcons(place.cards(c, s, {})),
  ),
  say('set order in order zone', () => (c) => c.orderZone({ order: 'set' }).length),
  say('units on your (vc) and (rc)', () => (c) => c.units().length),
  say(
    '<card|cards> on your (vc)',
    () => (c) => c.beside('arms').length + c.beside('attached').length + c.beside('mate').length + 1,
  ),
  say('of your units', () => (c) => c.units().length),
  say('<card|cards> in damage zone', () => (c) => c.damageCount),
  say(
    'of your {card} put into drop from order zone this turn',
    ({ card }) =>
      (c, s) =>
        c.past(
          'moved',
          (e, then) => e.side === c.me && e.from === 'order' && e.to === 'drop' && then.is(card(c, s)),
        ).length,
  ),
  say('[{resource}-blast] paid for this cost', ({ resource }) => amountPaid(resource)),
  say('[{resource}-blast {digits}] paid for this cost', ({ resource, digits }) =>
    forEvery(digits, amountPaid(resource)),
  ),
  say(
    'time the battle opponent was attacked by your {unit} this turn',
    ({ unit }) =>
      (c, s) =>
        c.past(
          'attacked',
          (e, then) =>
            e.side === c.me &&
            e.targets.some((uid) => c.battle?.targets.includes(uid)) &&
            then.is(unit.which(c, s)),
        ).length,
  ),
  say('of your open (rc)', () => (c) => c.open().length),
  say('of your different {unit} and different {card} in {place}', ({ unit, card, place }) => {
    const count = kinds(unit, card, place);
    return (c, s) => {
      // "If you have a total of ten or more different cards" comes back to it.
      s.counted = count;
      return count(c, s);
    };
  }),
  say(
    'different grade among your {unit}',
    ({ unit }) =>
      (c, s) =>
        c.distinct(unitsOf(unit.rank, unit.which, 'me')(c, s), 'grade'),
  ),
  say(
    '{markername} <marker|markers> on your (rc)',
    ({ markername }) =>
      (c) =>
        c.marked(markername).length,
  ),
  say(
    '{card} with <a |>different card name in {place}<| in total>',
    ({ card, place }) =>
      (c, s) =>
        c.distinct(place.cards(c, s, card(c, s)), 'name'),
  ),
  // For "for every five grades of the sum of grades of …"
  say('<grade|grades> of {number}', ({ number }) => number),
  say(
    'your {markername} markers',
    ({ markername }) =>
      (c) =>
        c.marked(markername).length,
  ),
  say(
    '<ticket|tickets> {spent} for this cost',
    ({ spent }) =>
      (c, s) =>
        spent(c, s).length,
  ),
  say('card your vanguard is armed with', () => (c) => c.beside('arms').length),
  say('unit [stand] by this effect', () => (c, s) => s.cardsOf(c, 'stand').length),
  say('units returned by this effect', () => (c, s) => s.cardsOf(c, 'put', { from: FIELD }).length),
  say('grade of this unit', () => (c) => c.grade(c.self)),
  say(
    '<grade|grades> of your {unit}',
    ({ unit }) =>
      (c, s) =>
        unit.rank === 'vanguard' && c.vgIs(unit.which(c, s)) ? c.vgGrade : 0,
  ),
  say("<card|cards> in your opponent's damage zone", () => (c) => c.oppDamageCount),
  say(
    '{card} put into drop for this cost',
    ({ card }) =>
      (c, s) =>
        c.tally(s.paidWith(c, ['other']).filter((uid) => c.is(uid, card(c, s)))),
  ),
  say(
    'card put on the bottom of the deck<| by this effect>',
    () => (c, s) => s.cardsOf(c, 'put', { to: ['deck'] }).length,
  ),
  say(
    '{card} revealed',
    ({ card }) =>
      (c, s) =>
        s.cardsOf(c, 'reveal').filter((uid) => c.is(uid, card(c, s))).length,
  ),
  say(
    'other {card} revealed by this effect',
    ({ card }) =>
      (c, s) =>
        s.cardsOf(c, 'reveal').filter((uid) => !s.it.includes(uid) && c.is(uid, card(c, s))).length,
  ),
  say(
    '[{resource}-blast {digits}] paid for the cost of the [act] ability of your {unit} this turn',
    ({ resource, digits, unit }) =>
      (c, s) =>
        Math.floor(
          c
            .past(
              'paid',
              (e) =>
                e.side === c.me && e.what === resource && c.is(e.uid, unit.which(c, s)) && isAct(c, e.by),
            )
            .reduce((sum, e) => sum + e.amount, 0) / digits,
        ),
  ),
  say(
    '{card} on your (rc) and in {place}',
    ({ card, place }) =>
      (c, s) =>
        c.rears(card(c, s)).length + place.cards(c, s, card(c, s)).length,
  ),
  say("of your opponent's open (rc) in the same column as this unit", () => (c) => {
    const circle = c.g.lastCircle(c.self);
    return circle ? c.oppOpen().filter((open) => columnOf(open) === FACING[columnOf(circle)]).length : 0;
  }),
  say("of your opponent's cards imprisoned in your prison", () => (c) => c.prisoners().length),
  say(
    '<card|cards|unit|units> <retired|discarded|bound|revealed|chosen|put into soul|put on the deck>< by this effect| by this ability|>',
    () => (_, s) => s.it.length,
  ),
  say(
    '<card|cards|unit|units|rear-guard|rear-guards> {spent} for this cost',
    ({ spent }) =>
      (c, s) =>
        c.tally(spent(c, s)),
  ),
  say('card you put', () => (c, s) => s.cardsOf(c, 'put').length),
  say(
    'grade of {paidcards}',
    ({ paidcards }) =>
      (c, s) =>
        paidcards(c, s).reduce((sum, uid) => sum + c.grade(uid), 0),
  ),
  say(
    'grade of the imprisoned card',
    () => (c, s) => s.cardsOf(c, 'put', { to: ['order'] }).reduce((sum, uid) => sum + c.grade(uid), 0),
  ),
  say(
    '{card} in your <front|back> row',
    ({ card }, _, said) =>
      (c, s) =>
        c.units({ ...card(c, s), row: /front row$/i.test(said) ? 'front' : 'back' }).length,
  ),
  say(
    'of your {card} in {place}',
    ({ card, place }) =>
      (c, s) =>
        place.cards(c, s, card(c, s)).length,
  ),
  say(
    'trigger <card|cards> your drive check revealed this turn',
    () => (c) => c.past('driveChecked', (e) => e.side === c.me && e.trigger !== null).length,
  ),
  say('damage zone card turned face down for that [counter-blast]', () => (c) => {
    const { event } = c as Ctx;
    return event?.type === 'paid' ? event.amount : 0;
  }),
  say(
    '{card} in {place}',
    ({ card, place }) =>
      (c, s) =>
        place.cards(c, s, card(c, s)).length,
  ),
  say(
    '{card} in {place}{tail}',
    ({ card, place, tail }) =>
      (c, s) =>
        place.cards(c, s, both(card, tail)(c, s)).length,
  ),
  say(
    'of your {unit}',
    ({ unit }) =>
      (c, s) =>
        allOf(unit)(c, s).length,
  ),
  say(
    "of your opponent's {unit}",
    ({ unit }) =>
      (c, s) =>
        unitsOf(unit.rank, unit.which, 'opp')(c, s).length,
  ),
]);
define('tail', [
  say(' with the same grade as {paidcards}', ({ paidcards }) => (c, s) => ({
    grade: paidcards(c, s).map((uid) => c.grade(uid)),
  })),
  say(' with the same grade as the total grade of {paidcards}', ({ paidcards }) => (c, s) => {
    const total = paidcards(c, s).reduce((sum, uid) => sum + c.grade(uid), 0);
    // Which of them it will be is open until the cost is paid, and so is every grade up to that of all together.
    return s.begun ? { grade: total } : { maxGrade: total };
  }),
]);
