/** Training Equipment: a card of the ride deck conducts Training until its Kiwame form can be ridden. */
import { describe, expect, test } from 'vitest';
import { cardDb } from '#cards';
import { type DeckList, Match } from '#engine';
import { G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const EQUIPMENT = 'D-TB04/035';
const ICHIGO = 'D-TB01/012';
const ICHIGO_KIWAME = 'D-TB04/008';
const TACHI = 'D-TB04/095';
const GENERATOR = 'DZ-TD01/005';
/** What a card is once the crest has come. */
const changed = (id: string): string => `${id}/changed`;

describe('Training Equipment', () => {
  const [STARTER, HORIKAWA, KOUSETSU] = ['D-TB01/054', 'D-TB01/020', 'D-TB01/018'];
  const deck: DeckList = {
    name: '',
    nation: 'touken-ranbu',
    ride: [STARTER, HORIKAWA, KOUSETSU, ICHIGO, EQUIPMENT, GENERATOR],
    main: { [ICHIGO_KIWAME]: 4, [KOUSETSU]: 46 },
  };
  const begin = (): Match => Match.create({ seed: 'training', first: 0, decks: [deck, deck] }, cardDb);

  test('lies face up in the ride deck, where both players see it', () => {
    const { cards, sides } = begin().view(0);
    expect(sides[1].ride.flatMap((uid) => cards[uid]!.def ?? [])).toEqual([EQUIPMENT]);
  });

  test('goes into the order zone when the vanguards stand up, with the card that conducts Training', () => {
    const match = begin();
    for (const side of [0, 1] as const) match.answer(side, { kind: 'mulligan', cards: [] });
    const { s } = match.game;
    const ids = (uids: number[]): string[] => uids.map((uid) => match.game.card(uid).def);
    for (const side of [0, 1] as const) {
      const d = match.decisions[0]!;
      if (d.kind !== 'cards') throw new Error(d.kind);
      expect([d.side, ids(d.from)]).toEqual([side, [HORIKAWA, KOUSETSU, ICHIGO]]);
      const ichigo = d.from.at(-1)!;
      expect(d.suggest).toEqual([ichigo]);
      match.answer(side, { kind: 'cards', cards: [ichigo] });
      expect(ids(s.players[side].order)).toEqual([EQUIPMENT, ICHIGO]);
      expect(match.game.card(ichigo)).toMatchObject({ up: true, marks: { training: 1 } });
      expect(ids(s.players[side].ride)).toEqual([HORIKAWA, KOUSETSU, GENERATOR]);
    }
  });
});

describe('while a card conducts Training', () => {
  const training = { order: [EQUIPMENT], training: [ICHIGO] };

  test('the vanguard has no [AUTO] and [ACT] abilities', () => {
    const KASHUU = 'D-TTD01/002';
    expect(scenario({ me: { V: KASHUU } }).me.has('V', 'noAct')).toBe(false);
    const t = scenario({ me: { V: KASHUU, ...training } });
    expect([t.me.has('V', 'noAuto'), t.me.has('V', 'noAct')]).toEqual([true, true]);
  });

  test('neither the vanguard that is rode upon nor the one that comes uses an ability', () => {
    const [SENTOU, TOKU] = ['D-TB01/066', 'D-TB01/029'];
    const me = { V: SENTOU, ride: [TOKU, 'D-TB01/006'], hand: 1, ...training };
    const t = scenario({ phase: 'ride', me }).ride(TOKU);
    t.expect('main');
    expect([t.me.power('V'), t.me.zone('order')]).toEqual([10_000, [EQUIPMENT, ICHIGO]]);
  });

  test('nothing is ridden from hand, and a ride from the ride deck costs no card', () => {
    const t = scenario({ phase: 'ride', me: { V: G1, ride: [G2], hand: [G2, G1], ...training } });
    expect(t.expect('ride')).toMatchObject({ hand: [], discard: [] });
    t.ride(G2).until('main');
    expect([t.me.at('V'), t.me.count('hand')]).toEqual([G2, 2]);
  });

  test('its Kiwame form waits for an empty ride deck, and for a turn without another ride', () => {
    const ready = { V: G2, deck: [ICHIGO_KIWAME], ...training };
    expect(scenario({ me: ready }).canAct(EQUIPMENT)).toBe(true);
    expect(scenario({ me: { ...ready, ride: [G3] } }).canAct(EQUIPMENT)).toBe(false);
    const rides = scenario({ phase: 'ride', me: { ...ready, V: G1, ride: [G2] } });
    expect(rides.ride(G2).until('main').canAct(EQUIPMENT)).toBe(false);
  });
});

describe('the Kiwame form of the card that has conducted Training', () => {
  const me: SideSetup = { V: G2, rested: ['V'], order: [EQUIPMENT], training: [ICHIGO] };
  const isRidden = (t: Scenario): void => {
    expect([t.me.at('V'), t.me.rested('V')]).toEqual([changed(ICHIGO_KIWAME), false]);
    expect(t.me.zone('crest')).toEqual([GENERATOR, TACHI]);
    expect(t.me.count('order')).toBe(0);
    expect(t.me.zone('soul').toSorted()).toEqual([G2, ICHIGO, EQUIPMENT].toSorted());
  };

  test('is ridden from the deck as [Stand], and brings the crest of its race', () => {
    isRidden(
      scenario({ me: { ...me, deck: [ICHIGO_KIWAME] } })
        .act(EQUIPMENT)
        .pick(ICHIGO_KIWAME),
    );
  });
  test('or from hand', () => {
    const t = scenario({ me: { ...me, hand: [ICHIGO_KIWAME] } }).act(EQUIPMENT);
    isRidden(t.choose('Your hand').pick(ICHIGO_KIWAME));
  });
  test('brings no crest if it is not found, and no other Kiwame form can take its place', () => {
    const KOGITSUNEMARU_KIWAME = 'D-TB04/007';
    const t = scenario({ me: { ...me, deck: [KOGITSUNEMARU_KIWAME] } }).act(EQUIPMENT);
    expect(t.expect('cards').from).toEqual([]);
    t.pick().expect('main');
    expect([t.me.at('V'), t.me.zone('soul')]).toEqual([G2, [ICHIGO]]);
    expect([t.me.zone('order'), t.me.zone('crest')]).toEqual([[EQUIPMENT], [GENERATOR]]);
  });
});
