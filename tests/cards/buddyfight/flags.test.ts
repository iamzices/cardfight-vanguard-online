import { describe, expect, test } from 'vitest';
import { cardDb, findCard } from '#cards';
import { type Answer, checkDeck, type DeckList, Match } from '#engine';
import { act, play } from '#engine/abilities.ts';
import { card } from '../../support/card.ts';
import { G1, G2, G3, scenario } from '../../support/scenario.ts';

const GAUGE_ZONE = 'D-PR/1241';
const DRAGON_WORLD = 'DZ-TB01/088';
const DRAGON_EIN = 'DZ-TB01/128';
const MAGIC_WORLD = 'DZ-TB01/105';
const PARADE = 'DZ-TB01/131';
const KYOYA = 'DZ-TB01/127';
const GAO = ['DZ-TB01/084', 'DZ-TB01/080', 'DZ-TB01/001'];
const DRUM = 'DZ-TB01/003';
const MAGIC_UNIT = 'DZ-TB01/103';
/** An order that can guard, from no World in particular. */
const GENERIC = 'DZ-TB01/046';

describe('a Flag', () => {
  /** A match in which the first player has a deck with a Flag, as it is when both have kept their hands. */
  const begin = (ride: string[], main: string[] = []): Match => {
    const deck = (cards: string[]): DeckList => ({
      name: 'Flag',
      nation: 'buddyfight',
      ride: cards,
      main: { ...Object.fromEntries(main.map((id) => [id, 4])), 'DZ-TB01/091': 50 - 4 * main.length },
    });
    const decks: [DeckList, DeckList] = [deck(ride), deck(['DZ-TB01/105', ...GAO, GAUGE_ZONE])];
    const match = Match.create({ seed: 'flag', decks, first: 0 }, cardDb);
    for (const side of [0, 1] as const) match.answer(side, { kind: 'mulligan', cards: [] });
    return match;
  };
  const answer = (match: Match, given: Answer): void => match.answer(match.decisions[0]!.side, given);
  const yes: Answer = { kind: 'option', picks: [0] };
  const idsIn = (match: Match, zone: 'order' | 'crest' | 'ride' | 'soul' | 'gauge'): string[] =>
    match.game.s.players[0][zone].map((uid) => match.game.card(uid).def);

  test('makes its player a Buddyfighter, whose Buddy Monster goes from the ride deck to the order zone', () => {
    const match = begin([DRAGON_WORLD, ...GAO, GAUGE_ZONE], ['DZ-TB01/001']);
    answer(match, yes);
    const question = match.decisions[0]!;
    if (question.kind !== 'cards') throw new Error('asked something else');
    expect(question.from.map((uid) => match.game.card(uid).def)).toEqual(GAO);
    expect(question.suggest.map((uid) => match.game.card(uid).def)).toEqual([GAO[2]]);
    answer(match, { kind: 'cards', cards: question.suggest });
    expect(idsIn(match, 'order')).toEqual([GAO[2]]);
    expect(match.game.rules(0).buddies).toEqual(['Mighty Sun Fighter, Gao Mikado']);
    expect(match.view(1).sides[0].states).toEqual([
      'Buddyfighter',
      'Buddy Monster: Mighty Sun Fighter, Gao Mikado',
    ]);
  });

  test('suggests the partner of the ride deck, its last unit, as the Buddy Monster', () => {
    const match = begin([DRAGON_WORLD, ...GAO, GAUGE_ZONE, DRUM]);
    answer(match, yes);
    const question = match.decisions[0]!;
    if (question.kind !== 'cards') throw new Error('asked something else');
    expect(question.suggest.map((uid) => match.game.card(uid).def)).toEqual([DRUM]);
  });

  test('goes to the order zone with the first ride, which brings the Gauge Zone and two gauges', () => {
    const match = begin([DRAGON_WORLD, ...GAO, GAUGE_ZONE]);
    answer(match, yes);
    for (let i = 0; i < 20 && match.game.s.turn === 1 && match.decisions[0]!.kind !== 'main'; i++) {
      const d = match.decisions[0]!;
      if (d.kind === 'ride') answer(match, { kind: 'ride', uid: d.deck[0]!, discard: d.discard[0]! });
      else if (d.kind === 'option') answer(match, yes);
      else if (d.kind === 'stack') answer(match, { kind: 'stack', pick: 0 });
      else if (d.kind === 'cards') answer(match, { kind: 'cards', cards: d.from.slice(-1) });
    }
    expect([idsIn(match, 'soul'), idsIn(match, 'crest')]).toEqual([[], [GAUGE_ZONE]]);
    expect(idsIn(match, 'order')).toEqual([GAO[2], DRAGON_WORLD]);
    // Two from the deck, and one from hand.
    expect(idsIn(match, 'gauge')).toHaveLength(3);
    const view = match.view(1);
    expect(view.sides[0].gauge.map((uid) => view.cards[uid]!.def)).toEqual([undefined, undefined, undefined]);
  });

  test('lets its player call only cards of its World, of those from its nation alone', () => {
    const hand = [DRUM, MAGIC_UNIT, G1];
    const calls = (order: string[]): string[] => {
      const t = scenario({
        me: { V: 'DZ-TB01/001', hand, order, gauges: { gauge: 5 }, crest: [GAUGE_ZONE] },
      });
      return t.ids(t.expect('main').call);
    };
    expect(calls([])).toContain(MAGIC_UNIT);
    expect(calls([DRAGON_WORLD])).not.toContain(MAGIC_UNIT);
    expect(calls([DRAGON_WORLD])).toContain(G1);
  });

  test('says nothing about cards that are also from another nation, or from none', () => {
    const text = ['[ACT](RC):made up'];
    const more = { nation: 'buddyfight', text } as const;
    const only = card([act('RC', {}, (c) => void c.draw())], { ...more, world: 'Magic World' });
    const both = card([act('RC', {}, (c) => void c.draw())], {
      ...more,
      world: 'Magic World',
      secondNation: 'stoicheia',
    });
    const t = scenario({ me: { order: [DRAGON_WORLD], FL: only, FR: both } });
    expect([t.canAct('FL'), t.canAct('FR')]).toEqual([false, true]);
  });

  test('also decides about orders, guardians, and what abilities call', () => {
    const spell = card([play({}, (c) => void c.draw())], {
      kind: 'order',
      order: 'normal',
      nation: 'buddyfight',
      world: 'Magic World',
      grade: 1,
      shield: null,
    });
    const caller = card([act('RC', {}, (c) => c.callFrom(c.drop()))]);
    const t = scenario({
      me: { order: [DRAGON_WORLD], hand: [spell], drop: [MAGIC_UNIT], FL: caller },
      opp: { order: [DRAGON_WORLD], hand: [MAGIC_UNIT, GENERIC, G1], FL: G2 },
    });
    expect(t.expect('main').order).toEqual([]);
    t.act('FL');
    expect(t.me.zone('drop')).toEqual([MAGIC_UNIT]);
    t.battle().attack('V', 'V');
    expect(t.ids(t.expect('guard').hand)).toEqual([GENERIC, G1]);
  });

  test.each([
    ['DZ-TB03/087', ['DZ-TB03/022', 'DZ-TB03/040']],
    ['DZ-TB03/095', ['DZ-TB03/052', 'DZ-TB03/040', 'DZ-TB03/017', 'DZ-TB03/018']],
    ['DZ-TB03/107', ['DZ-TB03/054', 'DZ-TB03/018']],
    ['DZ-TB03/130', ['DZ-TB03/031', 'DZ-TB03/017']],
  ])('%s allows the cards of its World, also those that are from another one as well', (flag, its) => {
    // One of each World, one of each pair of Worlds, and one of no World in particular
    const hand = ['022', '052', '054', '031', '040', '017', '018'].map((number) => `DZ-TB03/${number}`);
    const t = scenario({ me: { order: [flag], hand: [...hand, GENERIC] } });
    const { game } = t.match;
    const allowed = t.ids(game.s.players[0].hand.filter((uid) => game.isAllowed(uid)));
    expect(allowed.sort()).toEqual([...its, GENERIC].sort());
  });

  test('can also allow whatever has a word in its race', () => {
    const allowed = (flag: string, id: string): boolean => {
      const { game } = scenario({ me: { V: flag, hand: [id] } }).match;
      return game.isAllowed(game.s.players[0].hand[0]!);
    };
    expect([allowed(DRAGON_EIN, DRUM), allowed(DRAGON_EIN, MAGIC_UNIT)]).toEqual([true, false]);
    // A Hundred Demon of Danger World, and another card of the same World
    expect([allowed(PARADE, 'DZ-TB01/096'), allowed(PARADE, DRUM)]).toEqual([true, false]);
    expect(allowed(MAGIC_WORLD, MAGIC_UNIT)).toBe(true);
  });

  test('of Dragon Ein takes a card from hand, and lets its player lose at seven damage only', () => {
    const t = scenario({
      me: { V: DRAGON_EIN, hand: [KYOYA, G1, G1], ride: [GAUGE_ZONE], damage: 5 },
      opp: { V: G3, FL: G2 },
      phase: 'ride',
      fresh: true,
    });
    t.ride(KYOYA).yes().first(DRAGON_EIN).pick(G1).no();
    expect([t.me.zone('order'), t.me.zone('crest').includes(GAUGE_ZONE)]).toEqual([[DRAGON_EIN], true]);
    expect([t.me.zone('drop'), t.me.count('gauge')]).toEqual([[G1], 2]);
    t.until('main').endTurn().until('main').battle();
    t.attack('V', 'V').until('battle');
    expect([t.me.count('damage'), t.match.game.over]).toEqual([6, false]);
    t.attack('FL', 'V').until('battle');
    expect([t.me.count('damage'), t.match.game.over]).toEqual([7, true]);
  });

  test('is not affected by anything but its own abilities', () => {
    const helper = card([act('RC', {}, (c) => void c.give(c.vg, { power: 5000 }, 'turn'))]);
    const sender = card([act('RC', {}, (c) => void c.toDrop(c.orderZone()))]);
    const t = scenario({ me: { V: DRAGON_WORLD, order: [DRAGON_EIN], FL: helper, FR: sender } });
    t.act('FL').act('FR');
    expect([t.me.power('V'), t.me.zone('order')]).toEqual([0, [DRAGON_EIN]]);
  });

  test('is in a deck only once, and is where its ride deck begins', () => {
    const deck: DeckList = {
      name: '',
      nation: 'buddyfight',
      ride: [DRAGON_WORLD, ...GAO, GAUGE_ZONE],
      main: {},
    };
    const rules = (d: DeckList) => checkDeck(d, findCard).filter(({ kind }) => kind === 'rule');
    expect(rules(deck)).toEqual([]);
    expect(rules({ ...deck, main: { [DRAGON_EIN]: 1 } })).toHaveLength(1);
  });
});

test('a Buddy Call brings the Buddy Monster from the order zone once in a fight', () => {
  const chooser = card([act('RC', {}, (c) => c.rule('me', { buddies: ['Blank Grade 2'] }, 'fight'))]);
  const t = scenario({
    me: { order: [DRAGON_WORLD, G2, G3], crest: [GAUGE_ZONE], spent: 1, FL: chooser },
  });
  t.act('FL').act(GAUGE_ZONE).to('FR');
  expect([t.me.at('FR'), t.me.zone('order'), t.me.faceUpDamage]).toEqual([G2, [DRAGON_WORLD, G3], 1]);
  expect(t.canAct(GAUGE_ZONE)).toBe(false);
});
