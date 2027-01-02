import { describe, expect, test } from 'vitest';
import {
  addToMain,
  isUsable,
  newBan,
  othersFor,
  putInRide,
  putPartner,
  replaceable,
  replaceInMain,
  takeFromMain,
  takeFromRide,
  triggersFor,
  whyBanned,
  whyNotEver,
  whyNotMain,
  whyNotPartner,
  whyNotRide,
} from '#app/builder/rules.ts';
import { partnerTitle, rideCard, statsOf } from '#app/decks/stats.ts';
import { problemsOf, vanguardOf } from '#app/state/decks.ts';
import { cardNamed, findCard, POOL } from '#app/state/pool.ts';
import { STARTER_DECKS } from '#cards/decks/index.ts';
import { RESTRICTIONS } from '#cards/restrictions.ts';
import { belongsTo, type DeckList } from '#engine/deck.ts';
import { nextInt, seedRng, shuffle } from '#engine/rng.ts';
import { NATIONS, type Nation } from '#engine/types.ts';
import { randomDeck } from '../../support/randomDeck.ts';

const ready: DeckList = STARTER_DECKS[0]!;
const bare: DeckList = { ...ready, ride: [], main: {} };
const card = (id: string) => findCard(id)!;
const own = (test: (c: ReturnType<typeof card>) => unknown) =>
  POOL.filter((c) => c.nation === ready.nation && test(c));

const broken = (deck: DeckList): string[] =>
  problemsOf(deck).flatMap((p) => (p.kind === 'rule' ? [p.message] : []));

/** The parts of a deck that a card can be put into. */
const MAIN = { whyNot: whyNotMain, put: addToMain };
const RIDE = { whyNot: whyNotRide, put: putInRide };
const PARTNER = { whyNot: whyNotPartner, put: putPartner };
interface Step {
  id: string;
  part: typeof MAIN;
}

describe('building rules and the engine', () => {
  const rng = seedRng('builder and engine');
  const legalDeck = (nation: Nation): DeckList => randomDeck(nation, rng, undefined, RESTRICTIONS);

  test('allow the same cards at every step on the way to a deck', () => {
    for (const nation of NATIONS)
      for (let i = 0; i < 3; i++) {
        const goal = legalDeck(nation);
        // Part of a deck, with more copies of some cards and with its ride deck or without it.
        const some = shuffle(rng, Object.keys(goal.main)).slice(nextInt(rng, 6));
        const main = Object.fromEntries(some.map((id) => [id, 1 + nextInt(rng, 4)]));
        const deck = { ...goal, main, ride: i ? goal.ride : [] };
        const before = broken(deck);
        const stillBroken = (after: DeckList): boolean => broken(after).some((p) => !before.includes(p));
        // About a hundred of them each time, others for every deck.
        for (const c of POOL.filter(() => nextInt(rng, 40) === 0)) {
          const after = addToMain(deck, c.id);
          // The engine does not mind how a deck gets full. The builder keeps the last places for triggers.
          const crowded = !c.trigger && !c.stride && statsOf(after).others > othersFor(after);
          expect(whyNotMain(deck, c) !== null, `${c.name} in ${deck.name}`).toBe(
            stillBroken(after) || crowded || c.kind === 'crest',
          );
          if (!deck.ride.includes(c.id))
            expect(whyNotRide(deck, c) !== null, `${c.name} in the ride deck of ${deck.name}`).toBe(
              stillBroken(putInRide(deck, c.id)),
            );
          if (deck.partner !== c.id)
            expect(whyNotPartner(deck, c) !== null, `${c.name} beside ${deck.name}`).toBe(
              stillBroken(putPartner(deck, c.id)),
            );
        }
      }
  });

  test('let every legal deck be built, whatever is put in first', () => {
    const decks = [...STARTER_DECKS, ...NATIONS.flatMap((nation) => [legalDeck(nation), legalDeck(nation)])];
    for (const goal of decks) {
      const { partner, ...others } = goal;
      let deck: DeckList = { ...others, ride: [], main: {}, stride: {} };
      const cards = Object.entries({ ...goal.main, ...goal.stride }).flatMap(([id, n]) =>
        Array<Step>(n).fill({ id, part: MAIN }),
      );
      // A seed has to be there before the orders that it grows on, a trigger in the ride deck or beside it before the card
      // that takes its place in the main deck, and a ride deck before those it brings along.
      const ride = goal.ride.map((id): Step => ({ id, part: RIDE }));
      const beside = partner ? [{ id: partner, part: PARTNER }] : [];
      const isTrigger = ({ id }: Step): boolean => card(id).trigger !== undefined;
      const early = beside.some(isTrigger)
        ? [...ride, ...beside]
        : ride.filter((step, i) => i === 0 || isTrigger(step));
      const guests = cards.filter(({ id }) => !belongsTo(card(id), goal.nation));
      const own = [...cards, ...ride].filter((step) => !guests.includes(step) && !early.includes(step));
      const late = beside.filter((step) => !early.includes(step));
      for (const { id, part } of [...early, ...shuffle(rng, own), ...guests, ...late]) {
        expect(part.whyNot(deck, card(id)), `${card(id).name} in ${goal.name}`).toBeNull();
        deck = part.put(deck, id);
      }
      expect(problemsOf(deck), goal.name).toEqual([]);
    }
  });
});

test('a Flag says which cards of its nation can be used, and can be exchanged for another', () => {
  const [DRAGON_WORLD, MAGIC_WORLD] = ['DZ-TB01/088', 'DZ-TB01/105'];
  const deck: DeckList = { name: '', nation: 'buddyfight', ride: [DRAGON_WORLD], main: {} };
  const usable = (id: string, among = deck): boolean => isUsable(among, card(id));
  expect(['DZ-TB01/001', 'DZ-TB01/046', MAGIC_WORLD].map((id) => usable(id))).toEqual([true, true, true]);
  expect(usable('DZ-TB01/103')).toBe(false);
  expect(usable('DZ-TB01/103', { ...deck, ride: [] })).toBe(true);
});

describe('swapping in a full deck', () => {
  const full = ready;
  const inDeck = (test: (c: ReturnType<typeof card>) => unknown) =>
    Object.keys(full.main).filter((id) => test(card(id)));
  const outside = (test: (c: ReturnType<typeof card>) => unknown) =>
    own((c) => !full.main[c.id] && !full.ride.includes(c.id) && test(c))[0]!;

  test('offers the cards whose place another could take, and stays legal with every one of them', () => {
    const cases = [
      [outside((c) => c.kind === 'unit' && c.grade === 2), inDeck((c) => !c.trigger)],
      [outside((c) => c.trigger === 'critical'), inDeck((c) => c.trigger === 'critical')],
      [outside((c) => c.sentinel), inDeck((c) => c.sentinel)],
      [outside((c) => c.trigger === 'draw'), inDeck((c) => c.trigger)],
    ] as const;
    for (const [newcomer, places] of cases) {
      expect(whyNotMain(full, newcomer), newcomer.name).not.toBeNull();
      expect(whyNotEver(full, newcomer), newcomer.name).toBeNull();
      const out = replaceable(full, newcomer);
      expect(new Set(out), newcomer.name).toEqual(new Set(places));
      for (const id of out) expect(problemsOf(replaceInMain(full, id, newcomer.id)), id).toEqual([]);
    }
  });

  test('is no way around the limit of copies, nor into the wrong deck', () => {
    const four = card(inDeck((c) => full.main[c.id] === 4)[0]!);
    expect(whyNotEver(full, four)).toMatch(/4 copies/);
    expect(replaceable(full, four)).toEqual([]);
    for (const c of [card('DZ-TD01/005'), POOL.find((c) => c.nation && c.nation !== full.nation)!]) {
      expect(whyNotEver(full, c), c.name).not.toBeNull();
      expect(replaceable(full, c), c.name).toEqual([]);
    }
  });
});

describe('building rules', () => {
  test('never lets a card in that the engine would refuse', () => {
    let deck = bare;
    for (const c of POOL.filter((each) => !each.nation || each.nation === ready.nation))
      while (!whyNotMain(deck, c)) deck = addToMain(deck, c.id);
    expect(problemsOf(deck).filter((p) => p.kind === 'rule')).toEqual([]);
    expect(problemsOf(deck).map((p) => p.message)).not.toContainEqual(
      expect.stringContaining('main deck has'),
    );
  });

  test('explains every refusal', () => {
    const unit = own((c) => c.kind === 'unit' && !c.trigger && !c.sentinel && c.grade === 1)[0]!;
    expect(whyNotMain(addToMain(bare, unit.id, 4), unit)).toMatch(/4 copies/);
    const [over] = own((c) => c.trigger === 'over');
    expect(whyNotMain(addToMain(bare, over!.id), over!)).toMatch(/one over trigger/);
    expect(whyNotMain(bare, card('DZ-TD01/005'))).toMatch(/ride deck/);
    expect(whyNotRide(bare, over!)).toMatch(/Trigger units/);
    const [four] = POOL.filter((c) => c.grade === 4);
    expect(whyNotRide(bare, four!)).toMatch(/grade 3/);
  });

  test('counts the ride deck towards the four copies', () => {
    const vanguard = own((c) => c.persona)[0]!;
    const deck = addToMain(putInRide(bare, vanguard.id), vanguard.id, 3);
    expect(whyNotMain(deck, vanguard)).toMatch(/ride deck/);
  });

  test('lets in what the ban list is against, and says so', () => {
    const [banned, single, luard, cerrgaon] = [
      'Defensing Roar',
      'Trickmoon',
      'Dragheart, Luard',
      'Cerrgaon',
    ].map((name) => cardNamed(name)!);
    const inNation = ({ nation }: ReturnType<typeof card>): DeckList => ({ ...bare, nation: nation! });
    const against = (deck: DeckList, one: ReturnType<typeof card>): string | null => {
      expect(whyNotMain(deck, one), one.name).toBeNull();
      return whyBanned(deck, one);
    };
    // However many copies there are already, it stays banned.
    for (const n of [0, 1, 3])
      expect(against(addToMain(inNation(banned!), banned!.id, n), banned!)).toBe('Defensing Roar is banned.');
    expect(against(inNation(single!), single!)).toBeNull();
    const second = 'Trickmoon: 2 copies, but the ban list only allows 1.';
    expect(against(addToMain(inNation(single!), single!.id), single!)).toBe(second);
    expect(against(putInRide(inNation(single!), single!.id), single!)).toBe(second);
    const pair = 'The ban list does not allow Dragheart, Luard and Cerrgaon in the same deck.';
    expect(against(putInRide(inNation(luard!), luard!.id), cerrgaon!)).toBe(pair);
    const cerrgaons = addToMain(inNation(luard!), cerrgaon!.id);
    expect(whyNotRide(cerrgaons, luard!)).toBeNull();
    expect(newBan(cerrgaons, putInRide(cerrgaons, luard!.id))).toBe(pair);
  });

  test('swaps the units above a seed for orders, and the other way round', () => {
    const named = (name: string) => cardNamed(name)!.id;
    const unit = own((c) => c.kind === 'unit' && c.grade === 1 && !c.trigger)[0]!;
    const sown = putInRide(putInRide(bare, unit.id), named('Griphosid'));
    expect(sown.ride).toEqual([named('Griphosid'), unit.id]);
    const demise = named('Looming Demise');
    expect(whyNotRide(sown, card(demise))).toBeNull();
    const grown = putInRide(sown, demise);
    expect(grown.ride).toEqual([named('Griphosid'), demise]);
    expect(putInRide(grown, unit.id).ride).toEqual([named('Griphosid'), unit.id]);
    expect(putInRide(grown, named('Sephirosid')).ride).toEqual([named('Sephirosid')]);
    expect(whyNotRide(bare, card(demise))).toMatch(/Only units/);
  });

  test('gives a seed one of its orders for each grade, an over trigger, and a crest', () => {
    const ids = (...names: string[]) => names.map((name) => cardNamed(name)!.id);
    const orders = ['The Start of the End', 'Minacious Metamorphosis', 'Coming of Demise'];
    const over = own((c) => c.trigger === 'over')[0]!;
    const chosen = ids('Griphosid', ...orders, over.name, 'Energy Generator');
    const deck = [chosen[0]!, ...chosen.slice(1).toReversed()].reduce(putInRide, bare);
    expect(deck.ride).toEqual(chosen);
    expect([0, 1, 2, 3, 4, 5].map((place) => rideCard(deck, place)?.id)).toEqual(chosen);
    expect(problemsOf(deck).filter(({ message }) => /ride deck/.test(message))).toEqual([]);
    const [looming, smoke] = ids('Looming Demise', 'Corrosive Smoke Signals');
    expect(putInRide(deck, looming!).ride).toEqual(chosen.with(3, looming!));
    expect(whyNotRide(deck, card(smoke!))).toMatch(/Only units/);
    expect(whyNotMain(deck, card(smoke!))).toBeNull();
  });

  describe('with one more unit in the ride deck', () => {
    const ids = (...names: string[]) => names.map((name) => cardNamed(name)!.id);

    test('keeps the unit that trains for as long as Training Equipment is there', () => {
      const [ubu, toku, equipment, mikazuki, kiwame] = ids(
        'Mikazuki Munechika Ubu Form',
        'Mikazuki Munechika Toku',
        'Training Equipment',
        'Mikazuki Munechika',
        'Mikazuki Munechika Kiwame',
      ) as [string, string, string, string, string];
      const deck: DeckList = { name: '', nation: 'touken-ranbu', ride: [], main: {} };
      expect(whyNotPartner(deck, card(mikazuki))).toBe('Mikazuki Munechika cannot be in this ride deck.');
      const equipped = [equipment, ubu, toku].reduce(putInRide, deck);
      expect(equipped.ride).toEqual([ubu, toku, equipment]);
      expect(partnerTitle(equipped)).toBe('Training unit');
      expect(whyNotPartner(equipped, card(kiwame))).toMatch(/cannot be the Training unit/);
      const training = putPartner(equipped, mikazuki);
      expect(vanguardOf(training)?.id).toBe(kiwame);
      expect(whyNotPartner(training, card(mikazuki))).toBe(
        'Mikazuki Munechika is already the Training unit.',
      );
      // The unit itself can also be ridden on the way, but not be there twice.
      expect(putInRide(training, mikazuki)).toEqual({ ...equipped, ride: [ubu, mikazuki, equipment] });
      for (const without of [putInRide(training, kiwame), takeFromRide(training, equipment)])
        expect(without.partner).toBeUndefined();
      expect(putInRide(putInRide(training, kiwame), equipment).ride).toEqual(equipped.ride);
    });

    test('counts the Buddy Monster, and takes it from the main deck if there are too many', () => {
      const [yamigedo, trigger] = ids('Great Fiend, Yamigedo', "Poppin'Party, Kasumi Toyama");
      const deck: DeckList = { name: '', nation: 'buddyfight', ride: [], main: { [yamigedo!]: 4 } };
      const buddies = putPartner(deck, yamigedo!);
      expect(buddies).toMatchObject({ partner: yamigedo, main: { [yamigedo!]: 3 } });
      expect(whyNotMain(buddies, card(yamigedo!))).toBe(
        'You already have 4 copies of Great Fiend, Yamigedo, counting the ride deck.',
      );
      expect([triggersFor(buddies), triggersFor(putPartner(deck, trigger!))]).toEqual([16, 15]);
    });
  });

  test('lets only Yakuza stay beside the grade 0 Kazuma Kiryu', () => {
    const [kazuma, yayoi, goro] = ['The Dragon of Dojima, Kazuma Kiryu', 'Yayoi Dojima', 'Goro Majima'].map(
      (name) => cardNamed(name)!.id,
    ) as [string, string, string];
    const others = own((c) => c.nation === 'dragon-empire' && c.kind === 'unit' && !c.trigger && c.grade);
    const [first, last] = [1, 3].map((grade) => others.find((c) => c.grade === grade)!);
    const mixed = [first!.id, yayoi, last!.id].reduce(putInRide, bare);
    expect(putInRide(mixed, kazuma).ride).toEqual([kazuma, yayoi]);
    const deck = putInRide(bare, kazuma);
    expect(whyNotRide(deck, card(goro))).toBeNull();
    expect(whyNotRide(deck, last!)).toBe(
      'The ride deck of The Dragon of Dojima, Kazuma Kiryu may only have Yakuza units.',
    );
  });

  test('keeps a G deck for as long as the ride deck has what it needs, or room for it', () => {
    const luard = STARTER_DECKS.find(({ id }) => id === 'luard')!;
    const [first, g1, ...others] = luard.ride as [string, string, ...string[]];
    const stranger = POOL.find(
      (c) => c.nation === luard.nation && c.kind === 'unit' && c.grade === 1 && !c.trigger,
    )!;
    const { nation, stride } = luard;
    const gUnit = card(Object.keys(stride!)[0]!);
    // G units may come first, and the ride deck after them.
    let deck: DeckList = addToMain({ ...bare, nation }, gUnit.id);
    for (const id of [g1, first, ...others]) {
      expect(whyNotRide(deck, card(id)), id).toBeNull();
      deck = putInRide(deck, id);
    }
    expect(deck.stride).toEqual({ [gUnit.id]: 1 });
    const changed = putInRide(deck, stranger.id);
    expect(changed.stride).toEqual({});
    const refusal = `${gUnit.name} needs Dragwizard, Knies in the ride deck.`;
    expect([whyNotEver(changed, gUnit), whyNotMain(changed, gUnit)]).toEqual([refusal, refusal]);
  });

  test('moves a copy too many from the main deck to the ride deck', () => {
    const vanguard = own((c) => c.persona)[0]!;
    const full = addToMain(bare, vanguard.id, 4);
    expect(whyNotRide(full, vanguard)).toBeNull();
    const deck = putInRide(full, vanguard.id);
    expect(deck.ride).toEqual([vanguard.id]);
    expect(deck.main[vanguard.id]).toBe(3);
    // The ban list allows fewer of some.
    const single = cardNamed('Trickmoon')!;
    const only = putInRide(addToMain({ ...bare, nation: single.nation! }, single.id), single.id);
    expect(only).toMatchObject({ ride: [single.id], main: {} });
  });

  test('counts cards under every name they have', () => {
    const arvali = POOL.find((c) => c.name === 'Greed Dominator, Arvali')!;
    const greedon = POOL.find((c) => c.name === 'Avaricious Demonic Dragon, Greedon')!;
    const both = addToMain(addToMain({ ...bare, nation: 'dark-states' }, greedon.id, 3), arvali.id);
    expect(whyNotMain(both, arvali)).toMatch(/count as Avaricious Demonic Dragon, Greedon/);
    expect(whyNotMain(both, greedon)).toMatch(/count as Avaricious Demonic Dragon, Greedon/);
    expect(problemsOf(putInRide(both, greedon.id)).filter((p) => p.kind === 'rule')).toEqual([]);
  });

  test('gives every grade one place in the ride deck and keeps them in order', () => {
    const [a, b] = own((c) => c.kind === 'unit' && !c.trigger && c.grade === 2);
    const [low] = own((c) => c.kind === 'unit' && !c.trigger && c.grade === 1);
    const deck = putInRide(putInRide(putInRide(bare, a!.id), low!.id), b!.id);
    expect(deck.ride).toEqual([low!.id, b!.id]);
  });

  test('forgets a card once its last copy is taken out', () => {
    const [id] = Object.keys(ready.main);
    expect(takeFromMain({ ...bare, main: { [id!]: 1 } }, id!).main).toEqual({});
  });
});
