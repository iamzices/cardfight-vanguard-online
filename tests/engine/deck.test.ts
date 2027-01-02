/** Deck construction, section 8.1 of the comprehensive rules. */
import { describe, expect, test } from 'vitest';
import { CARDS, cardNamed, findCard } from '#cards';
import { STARTER_DECKS } from '#cards/decks/index.ts';
import { FACES } from '#cards/pool.ts';
import { RESTRICTIONS } from '#cards/restrictions.ts';
import { checkDeck, type DeckList } from '#engine';
import { belongsTo, type DeckProblem, namesOf, TRIGGER_LIMITS } from '#engine/deck.ts';
import { type CardDef, NATIONS, type TriggerKind } from '#engine/types.ts';

const legal: DeckList = STARTER_DECKS.find((d) => d.nation === 'dark-states')!;
const id = (name: string): string => cardNamed(name)!.id;
const rules = (deck: DeckList): string[] =>
  checkDeck(deck, findCard)
    .filter((p) => p.kind === 'rule')
    .map((p) => p.message);
const withCards = (cards: Record<string, number>): DeckList => ({
  ...legal,
  main: { ...legal.main, ...cards },
});

describe('deck construction', () => {
  test('ready-made decks are legal, by the ban list as well', () => {
    for (const deck of STARTER_DECKS) expect(checkDeck(deck, findCard, RESTRICTIONS), deck.name).toEqual([]);
  });
  test('four copies of a name, whatever card carries it (8.1.5.2)', () => {
    const [greedon, arvali] = ['Avaricious Demonic Dragon, Greedon', 'Greed Dominator, Arvali'].map(id);
    const others = Object.fromEntries(Object.keys(legal.main).map((card) => [card, 0]));
    expect(rules({ ...legal, ride: [], main: { ...others, [greedon!]: 2, [arvali!]: 2 } })).toEqual([]);
    expect(rules({ ...legal, ride: [], main: { ...others, [greedon!]: 2, [arvali!]: 3 } })).toEqual([
      'Avaricious Demonic Dragon, Greedon: 5 copies, but only 4 are allowed.',
    ]);
  });
  test('a card that is regarded as another one, or is limited together with it, counts as both', () => {
    const others = {
      'DZ-SS05/CR26': 'Spiritual King of Ignition, Valnout',
      'DZ-SS05/CR27': 'Forbidoll Surrogate',
      'DZ-BT13/104': 'Crimson Moonlight',
      // "You may have up to four … and … in total in a deck."
      'DZ-TB02/066': 'Sasanuki',
    };
    for (const [id, other] of Object.entries(others)) {
      const card = findCard(id)!;
      expect(namesOf(card)).toEqual([card.name, other]);
    }
    // The other one may have a limit of its own.
    const main = { 'DZ-SS05/CR30': 1, [id('Elementaria Sanctitude')]: 1 };
    expect(rules({ ...legal, main })).toContain('Elementaria Sanctitude: 2 copies, but only 1 is allowed.');
  });
  test('copies come in whole numbers', () => {
    const [card] = Object.keys(legal.main);
    expect(rules(withCards({ [card!]: 1.5 }))).toEqual([
      `${findCard(card!)!.name}: 1.5 copies are not a whole number.`,
    ]);
  });
  test('as many copies of a card as it says itself', () => {
    const limits = {
      'DZ-BT13/141': 1,
      'DZ-BT15/023': 2,
      'DZ-BT13/EX28': 8,
      'D-TB03/089': 9,
      'DZ-BT16/104': 16,
      'DZ-BT09/EX24': 16,
    };
    for (const [id, limit] of Object.entries(limits)) {
      const card = CARDS.find((each) => each.id === id)!;
      const problems = (n: number): string[] =>
        checkDeck({ name: '', nation: card.nation!, ride: [], main: { [id]: n } }, () => card)
          .filter(({ kind }) => kind === 'rule')
          .map(({ message }) => message);
      expect(problems(limit), card.name).toEqual([]);
      expect(problems(limit + 1), card.name).toHaveLength(1);
    }
  });

  test('the ride deck of Griphosid: a Calamity card of each grade, and an over trigger, which counts as one of sixteen', () => {
    const [seed, ...orders] = [
      'Griphosid',
      'Beginning of The End',
      'Ill-omened Transmogrification',
      'Coming of Demise',
    ].map(id);
    const crest = id('Energy Generator');
    const over = CARDS.find(({ trigger, nation }) => trigger === 'over' && nation === legal.nation)!.id;
    const main = Object.fromEntries(
      Object.entries(legal.main).filter(([card]) => findCard(card)!.trigger !== 'over'),
    );
    const problems = (ride: string[], more = {}): string[] =>
      checkDeck({ ...legal, ride: [seed!, ...ride], main: { ...main, ...more } }, findCard).map(
        ({ message }) => message,
      );
    // Fifty cards and one of the sixteen triggers are left for the main deck.
    const { length } = Object.values(main).flatMap((n) => Array(n).fill(0));
    const filler = Object.keys(main).find((card) => !findCard(card)!.trigger && main[card]! < 4)!;
    const full = { [filler]: main[filler]! + 50 - length };
    expect(problems([...orders, over, crest], full)).toEqual([]);
    expect(problems([...orders, over], full)).toEqual([]);
    expect(problems([...orders, crest], full)).toContain('The ride deck needs an over trigger.');
    expect(problems([...orders, over, crest], { ...full, [over]: 1 })).toContain(
      'At most 1 over trigger is allowed; there are 2.',
    );
    expect(problems([...orders.slice(1), over], full)).toContain(
      'The ride deck needs a grade 1 Calamity card.',
    );
    expect(problems([...orders, id('The Start of the End'), over], full)).toContain(
      'The ride deck may only have one grade 1 Calamity card.',
    );
    expect(problems([...orders, id('A New Beginning'), over], full)).toContain(
      'A New Beginning cannot be in this ride deck.',
    );
    // The seed may also begin an ordinary ride deck.
    expect(rules({ ...legal, ride: [seed!, ...legal.ride.slice(1)] })).toEqual([]);
  });

  test('the ride deck of Sephirosid: a Blessing card of each grade, and an Energy Generator', () => {
    const { ride, ...deck } = STARTER_DECKS.find(({ line }) => line === 'sephirogila')!;
    const problems = (ride: string[]): string[] =>
      checkDeck({ ...deck, ride }, findCard).map(({ message }) => message);
    expect(problems(ride)).toEqual([]);
    expect(problems(ride.slice(0, -1))).toEqual(['The ride deck needs an Energy Generator.']);
    expect(problems(ride.toSpliced(3, 1))).toEqual(['The ride deck needs a grade 3 Blessing card.']);
  });

  describe('one more unit in the ride deck', () => {
    const YAMIGEDO = id('Great Fiend, Yamigedo');
    const BUDDYFIGHTERS = {
      name: '',
      nation: 'buddyfight' as const,
      ride: [
        'Parade of Hundred Demons',
        'Leader of the Hundred Demons, Ikazuchi',
        'Superhuman Might, Ikazuchi',
        'Lightning of Beginnings, Thunder of The End, Ikazuchi',
        'Gauge Zone',
      ].map(id),
    };
    const SWORDS = {
      name: '',
      nation: 'touken-ranbu' as const,
      ride: [
        'Mikazuki Munechika Ubu Form',
        'Mikazuki Munechika Sentou',
        'Mikazuki Munechika Toku',
        'Training Equipment',
        'Energy Generator',
      ].map(id),
    };
    /** What is the matter with the ride deck. */
    const problems = (deck: Omit<DeckList, 'main'>, main = {}): string[] =>
      checkDeck({ ...deck, main }, findCard)
        .map(({ message }) => message)
        .filter((message) => !message.startsWith('The main deck has'));

    test('a Buddy Monster of any grade for Buddyfight, which counts like every other card', () => {
      expect(problems(BUDDYFIGHTERS)).toEqual(['The ride deck needs a Buddy Monster.']);
      const AZI_DAHAKA = id('Yearner of Extinction, Azi Dahaka');
      for (const partner of [YAMIGEDO, AZI_DAHAKA, BUDDYFIGHTERS.ride[3]!])
        expect(problems({ ...BUDDYFIGHTERS, partner }), partner).toEqual([]);
      expect(problems({ ...BUDDYFIGHTERS, partner: YAMIGEDO }, { [YAMIGEDO]: 3 })).toEqual([]);
      expect(problems({ ...BUDDYFIGHTERS, partner: YAMIGEDO }, { [YAMIGEDO]: 4 })).toEqual([
        'Great Fiend, Yamigedo: 5 copies, but only 4 are allowed.',
      ]);
      expect(problems({ ...BUDDYFIGHTERS, partner: id('Energy Generator') })).toEqual([
        'Energy Generator cannot be the Buddy Monster of this ride deck.',
      ]);
      expect(problems({ ...BUDDYFIGHTERS, partner: id('Blaster Blade') })).toEqual([
        'Blaster Blade belongs to another nation.',
      ]);
      expect(problems({ ...BUDDYFIGHTERS, partner: 'no-such-card' })).toEqual([
        'The ride deck contains an unknown card.',
      ]);
    });

    test('a unit that trains beside Training Equipment, which takes the place of the grade 3 unit', () => {
      const MIKAZUKI = id('Mikazuki Munechika');
      expect(problems({ ...SWORDS, partner: MIKAZUKI })).toEqual([]);
      expect(problems(SWORDS)).toEqual(['The ride deck needs a Training unit.']);
      // Its name has neither "Kiwame" in it nor is it that of another unit in there.
      for (const name of ['Mikazuki Munechika Kiwame', 'Mikazuki Munechika Toku'])
        expect(problems({ ...SWORDS, partner: id(name) }), name).toEqual([
          `${name} cannot be the Training unit of this ride deck.`,
        ]);
      const [g0, g1, g2, equipment] = SWORDS.ride;
      const grown = id('Mikazuki Munechika Kiwame');
      expect(problems({ ...SWORDS, ride: [g0!, g1!, g2!, grown] })).toEqual([]);
      expect(problems({ ...SWORDS, ride: [g0!, g1!, g2!, grown], partner: MIKAZUKI })).toEqual([
        'Mikazuki Munechika cannot be in this ride deck.',
      ]);
      expect(problems({ ...SWORDS, ride: [g0!, g1!, g2!, grown, equipment!], partner: MIKAZUKI })).toEqual([
        'The ride deck may only have one grade 3.',
      ]);
    });

    test('none for any other deck', () => {
      expect(rules({ ...legal, partner: legal.ride[1]! })).toEqual([
        `${findCard(legal.ride[1]!)!.name} cannot be in this ride deck.`,
      ]);
    });
  });

  test('the ride deck of the grade 0 Kazuma Kiryu: nothing but Yakuza', () => {
    const ride = [
      'The Dragon of Dojima, Kazuma Kiryu',
      'Morning Glory: A Precious Place',
      'Yayoi Dojima',
      'Kazuma Kiryu',
      'Energy Generator',
    ].map(id);
    const deck = { name: '', nation: 'dragon-empire' as const, main: {} };
    expect(rules({ ...deck, ride })).toEqual([]);
    const berserk = id('Berserk Dragon');
    expect(rules({ ...deck, ride: ride.with(2, berserk) })).toEqual([
      'The ride deck of The Dragon of Dojima, Kazuma Kiryu may only have Yakuza units.',
    ]);
    // Beside another starter they mix with everybody.
    const other = STARTER_DECKS.find(({ nation }) => nation === 'dragon-empire')!.ride[0]!;
    expect(rules({ ...deck, ride: [other, ride[1]!, berserk, ride[3]!] })).toEqual([]);
  });

  test('at most eight critical, draw and front triggers each, four heal triggers and one over trigger', () => {
    expect(TRIGGER_LIMITS).toEqual({ critical: 8, draw: 8, front: 8, heal: 4, over: 1 });
    const others = Object.entries(legal.main).filter(([card]) => !findCard(card)!.trigger);
    const withTriggers = (kind: TriggerKind, n: number): DeckList => {
      const cards = CARDS.filter((c) => c.trigger === kind && belongsTo(c, legal.nation));
      const main = Object.fromEntries(others);
      for (let i = 0; i < n; i++) main[cards[i % cards.length]!.id] = Math.floor(i / cards.length) + 1;
      return { ...legal, main };
    };
    for (const [kind, limit] of Object.entries(TRIGGER_LIMITS) as [TriggerKind, number][]) {
      expect(rules(withTriggers(kind, limit)), kind).toEqual([]);
      expect(rules(withTriggers(kind, limit + 1)).join(), kind).toContain(`At most ${limit} ${kind} trigger`);
    }
  });
  test('four sentinels, and one card each with a Flag and as an Ace Unit, with the ride deck counted in (8.1.7)', () => {
    const deck = { name: '', nation: 'buddyfight' as const, ride: [id('Dragon World')] };
    expect(rules({ ...deck, main: {} })).toEqual([]);
    expect(rules({ ...deck, main: { [id('Magic World')]: 1 } })).toEqual([
      'Only one Flag is allowed; there are 2.',
    ]);
    const beside = (card: CardDef, others: CardDef[]): string[] =>
      rules({ ...legal, ride: [card.id], main: Object.fromEntries(others.map(({ id }) => [id, 1])) });
    const [first, ...sentinels] = CARDS.filter((c) => c.sentinel && belongsTo(c, legal.nation));
    expect(beside(first!, sentinels.slice(0, 3))).toEqual([]);
    expect(beside(first!, sentinels.slice(0, 4))).toEqual(['At most 4 sentinels are allowed; there are 5.']);
    const ace = CARDS.find((c) => c.tags?.includes('ace unit') && belongsTo(c, legal.nation))!;
    expect(rules({ ...legal, ride: [ace.id], main: { [ace.id]: 1 } })).toEqual([
      'Only one Ace Unit is allowed; there are 2.',
    ]);
  });
  test('a card that is “also from” a second nation fits into decks of both', () => {
    const grivardhy = findCard(id('Mythisch of Zero, Grivardhy'))!;
    expect(NATIONS.filter((nation) => belongsTo(grivardhy, nation))).toEqual([
      'dark-states',
      'keter-sanctuary',
    ]);
  });
  test('prisoners of another nation come along with Seza, as long as all four of that name are in the ride deck', () => {
    const [myun, ...ride] = [
      'Secret Great Sin Heroine, Myun',
      'Great Sin Misfit, Seza',
      'Strike of Resolve, Seza',
      'Hidden Intent, Seza',
      'Torrent of Great Sin, Seza',
    ].map(id);
    const withRide = (...ride: string[]): string[] => rules({ ...withCards({ [myun!]: 1 }), ride });
    const refusal = 'Secret Great Sin Heroine, Myun belongs to another nation.';
    expect(withRide(...ride)).not.toContain(refusal);
    expect(withRide(...ride.slice(1))).toContain(refusal);
    expect(withRide(legal.ride[0]!, ...ride.slice(1))).toContain(refusal);
    // Only prisoners do.
    expect(rules({ ...withCards({ [id('Blaster Blade')]: 1 }), ride })).toContain(
      'Blaster Blade belongs to another nation.',
    );
  });
  describe('beside the four cards of Zerith "Mirazh"', () => {
    const ride = [
      'Future Magick Caster, Zerith',
      'Apprentice Magick Caster, Zerith',
      'Peerless Magick Caster, Zerith',
      'Great Magick Caster of the Crimson Moon, Zerith "Mirazh"',
    ].map(id);
    const transitory = id('Great Magick Caster of Transitory, Zerith "Fantôme"');
    const besideThem = (name: string, ...others: string[]): string[] =>
      rules({
        name: '',
        nation: 'stoicheia',
        ride: others.length ? others : ride,
        main: { [id(name)]: 1 },
      });

    test('grade 3 Fantômes of any nation can be in the main deck', () => {
      const fantomes = CARDS.filter(
        ({ grade, name, race }) => grade === 3 && name.includes('Fantôme') && race?.includes('Fantôme'),
      );
      const foreign = fantomes.filter(({ nation }) => nation !== 'stoicheia');
      expect([fantomes.length, foreign.length]).toEqual([16, 14]);
      for (const { name } of foreign) {
        const refusal = `${name} belongs to another nation.`;
        expect(besideThem(name), name).toEqual([]);
        expect(besideThem(name, ...ride.slice(0, 3), transitory), name).toEqual([refusal]);
        expect(besideThem(name, ...ride.slice(1)), name).toEqual([refusal]);
      }
      expect(besideThem('Blaster Blade')).toEqual(['Blaster Blade belongs to another nation.']);
    });
    test('Leyndart Galvatn can be in the main deck, and in no other', () => {
      const name = 'Crimson Moon Mirage Gran Magick, Leyndart Galvatn';
      expect(besideThem(name)).toEqual([]);
      expect(besideThem(name, ...ride.slice(0, 3), transitory)).toEqual([
        `${name} needs Great Magick Caster of the Crimson Moon, Zerith "Mirazh" in the ride deck.`,
      ]);
    });
  });
  test('cards of another nation, tokens and unknown cards are refused', () => {
    expect(rules(withCards({ [id('Blaster Blade')]: 1 }))).toContain(
      'Blaster Blade belongs to another nation.',
    );
    expect(rules(withCards({ 'TOKEN/shadow-army': 1 }))).toContain('Shadow Army cannot be in the main deck.');
    expect(rules(withCards({ 'NOPE/1': 1 }))).toContain('Unknown card NOPE/1.');
    // What a card without its text is called in a match is no card to build with.
    const [lost] = FACES.filter(({ printed }) => printed);
    expect(rules(withCards({ [lost!.id]: 1 }))).toContain(`Unknown card ${lost!.id}.`);
    expect(rules({ ...legal, ride: [...legal.ride.slice(0, 3), lost!.id] })).toContain(
      'The ride deck contains an unknown card.',
    );
  });
});

describe('the ban list', () => {
  /** What the list alone finds wrong with a deck of these cards. */
  const broken = (names: string[], ride: string[] = []): string[] => {
    const main: Record<string, number> = {};
    for (const name of names) main[id(name)] = (main[id(name)] ?? 0) + 1;
    const deck = { ...legal, ride: ride.map(id), main };
    return checkDeck(deck, findCard, RESTRICTIONS).flatMap(({ kind, message }) =>
      kind === 'ban' ? [message] : [],
    );
  };
  const copies = (name: string, n: number): string[] => Array(n).fill(name);

  test('names cards that are in the game', () => {
    const names = [...Object.keys(RESTRICTIONS.limits), ...RESTRICTIONS.pairs.flat()];
    expect(names.filter((name) => !cardNamed(name))).toEqual([]);
  });
  test('allows no more copies than it says, counting the ride deck', () => {
    for (const [name, limit] of Object.entries(RESTRICTIONS.limits)) {
      const refusal = limit
        ? `${name}: ${limit + 1} copies, but the ban list only allows ${limit}.`
        : `${name} is banned.`;
      expect(broken(copies(name, limit)), name).toEqual([]);
      expect(broken(copies(name, limit + 1)), name).toEqual([refusal]);
      expect(broken(copies(name, limit), [name]), name).toEqual([refusal]);
    }
  });
  test('allows only one card of each pair, counting the ride deck', () => {
    for (const [one, other] of RESTRICTIONS.pairs) {
      const refusal = `The ban list does not allow ${one} and ${other} in the same deck.`;
      expect(broken([one]), one).toEqual([]);
      expect(broken([other]), other).toEqual([]);
      expect(broken([one, other]), refusal).toEqual([refusal]);
      expect(broken([other], [one]), refusal).toEqual([refusal]);
    }
  });
  test('comes on top of the rules, which count without it just the same', () => {
    const five = withCards({ [id('Trickmoon')]: 5 });
    const kinds = checkDeck(five, findCard, RESTRICTIONS).flatMap(({ kind, message }) =>
      message.startsWith('Trickmoon: ') ? [kind] : [],
    );
    expect(kinds).toEqual(['rule', 'ban']);
    expect(rules(five)).toContain('Trickmoon: 5 copies, but only 4 are allowed.');
  });
});

describe('G decks', () => {
  test('are known with every G unit', () => {
    const units = new Set(CARDS.filter((card) => card.stride).map(({ name }) => name));
    expect(new Set(RESTRICTIONS.needs.flatMap(({ cards }) => cards))).toEqual(units);
    expect(RESTRICTIONS.needs.flatMap(({ ride }) => ride).filter((name) => !cardNamed(name))).toEqual([]);
  });
  test('go only with all the cards they need in the ride deck', () => {
    const luard = STARTER_DECKS.find(({ line }) => line === 'luard')!;
    const problems = (ride: string[], stride = luard.stride): DeckProblem[] =>
      checkDeck({ ...luard, ride, ...(stride && { stride }) }, findCard, RESTRICTIONS);
    const [, first, ...others] = luard.ride;
    const needs = `${findCard(Object.keys(luard.stride!)[0]!)!.name} needs Dragwizard, Knies in the ride deck.`;
    expect(problems(luard.ride)).toEqual([]);
    // Without it, the ride deck is not finished. With another in its place, it breaks a rule.
    expect(problems(luard.ride.filter((card) => card !== first))).toContainEqual({
      kind: 'size',
      message: needs,
    });
    const stranger = CARDS.find(
      ({ nation, kind, grade, trigger }) =>
        nation === luard.nation && kind === 'unit' && grade === 1 && !trigger,
    )!;
    expect(problems([luard.ride[0]!, stranger.id, ...others])).toEqual([{ kind: 'rule', message: needs }]);
    expect(problems([luard.ride[0]!, stranger.id, ...others], {})).toEqual([]);
    // The G units of another vanguard need that one.
    expect(problems(luard.ride, { [id('Chronodragon Nextage')]: 1 })).toContainEqual({
      kind: 'rule',
      message: 'Chronodragon Nextage needs Chronojet Dragon in the ride deck.',
    });
  });
});
