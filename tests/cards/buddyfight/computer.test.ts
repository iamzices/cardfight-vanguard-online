import { afterEach, describe, expect, test, vi } from 'vitest';
import { decide, think } from '#ai';
import { LEVELS } from '#ai/level.ts';
import { cardDb } from '#cards';
import { type DeckList, Match } from '#engine';
import { act } from '#engine/abilities.ts';
import { card } from '../../support/card.ts';
import { G1, G2, type Scenario, scenario } from '../../support/scenario.ts';

const GAUGE_ZONE = 'D-PR/1241';
const DRAGON_WORLD = 'DZ-TB01/088';
const GAO = 'DZ-TB01/001';
const TASUKU = 'DZ-TB01/002';
/** [Call Cost][Pay a gauge], and draws a card when it is placed. */
const ASMODAI = 'DZ-TB01/031';
/** [Call Cost][Put this card on top of a unit with "Jackknife" in its card name]. */
const BURN_ENERGY = 'DZ-TB01/006';
const JACKKNIFE = 'DZ-TB01/005';
/** Has [Soulguard]. */
const DRUM = 'DZ-TB01/007';

// Whoever has to improvise has not decided anything, and may still give the right answer.
const complaints = vi.spyOn(console, 'error');
afterEach(() => expect(complaints).not.toHaveBeenCalled());

describe.each(LEVELS)('on %s, the computer', (level) => {
  const play = (t: Scenario): Scenario => t.answer(decide(t.match, t.asking.side, level));

  test('makes a monster its Buddy Monster, and keeps the fighters for riding', () => {
    const deck: DeckList = {
      name: 'Gao',
      nation: 'buddyfight',
      ride: [DRAGON_WORLD, 'DZ-TB01/084', 'DZ-TB01/080', GAO, GAUGE_ZONE, 'DZ-TB01/021'],
      main: { [GAO]: 4, [JACKKNIFE]: 46 },
    };
    const match = Match.create({ seed: 'buddy', decks: [deck, deck] }, cardDb);
    const { order } = match.game.s.players[0];
    for (let i = 0; i < 10 && !order.length; i++) {
      const { side } = match.decisions[0]!;
      match.answer(side, decide(match, side, level));
    }
    expect(order.map((uid) => match.game.def(uid).name)).toEqual(['Ultimate Neo Dragon, Drum the Future']);
  });

  test('calls units that cost gauge, and pays for them', () => {
    const t = scenario({ me: { V: GAO, hand: [ASMODAI], gauges: { gauge: 2 }, crest: [GAUGE_ZONE] } });
    for (let i = 0; i < 10 && t.asking.kind !== 'battle'; i++) play(t);
    expect(t.ids(t.match.game.rearsOf(0))).toContain(ASMODAI);
    expect(t.me.count('gauge')).toBe(1);
  });

  test('puts a unit only on top of one that it can go on', () => {
    const t = scenario({ me: { V: TASUKU, FL: JACKKNIFE, FR: G1, hand: [BURN_ENERGY], damage: 1 } });
    for (let i = 0; i < 20 && t.asking.kind !== 'battle'; i++) play(t);
    expect(t.me.at('FR')).toBe(G1);
  });
});

test('the computer keeps a unit for a card of its Buddy Soul', () => {
  const sweeper = card([act('RC', {}, (c) => void c.retire(c.oppRears()))]);
  const t = scenario({ me: { FL: sweeper }, opp: { FL: DRUM, buddySoul: { FL: [G2] } } });
  t.act('FL').expect('option', 'opp');
  expect(think(t.match, 1, 'habit')).toEqual({ kind: 'option', picks: [0] });
  t.answer(decide(t.match, 1, LEVELS.at(-1)!));
  expect(t.opp.at('FL')).toBe(DRUM);
});

describe('by habit, the computer', () => {
  const upToBattle = (t: Scenario): Scenario => {
    for (let i = 0; i < 20 && t.asking.kind !== 'battle'; i++) t.answer(think(t.match, 0, 'habit'));
    return t;
  };

  test('plays Arms, which keep working, and does not put them down for the same again', () => {
    const [KIRI, RUNE_STAFF] = ['DZ-TB03/004', 'DZ-TB03/110'];
    const becomes = card([act('RC', {}, (c) => c.enterState('Buddyfighter', 'fight'))]);
    const t = scenario({
      me: { V: KIRI, BC: becomes, hand: [RUNE_STAFF, RUNE_STAFF], gauges: { gauge: 3 } },
    });
    expect(upToBattle(t.act('BC')).me.zone('beside')).toEqual([RUNE_STAFF]);
    expect(t.me.zone('hand')).toEqual([RUNE_STAFF]);
  });

  test('gives [Double Attack] to a unit before it attacks, and stands it up afterwards', () => {
    const [SOPHIA, STELLAR_ASTRAEUS] = ['DZ-TB03/005', 'DZ-TB03/055'];
    const t = scenario({ me: { V: SOPHIA, FL: STELLAR_ASTRAEUS, soul: 1, damage: 1 }, opp: { hand: 0 } });
    expect(upToBattle(t).me.count('soul')).toBe(0);
    t.attack('FL', 'V').until('option');
    expect(think(t.match, 0, 'habit')).toEqual({ kind: 'option', picks: [0] });
  });

  test.each([
    ['the front row is full', { FL: G2, FR: G2 }],
    ['a booster stands there and another one behind a free circle', { BC: G1, BR: G1 }],
  ])('calls a unit that attacks from the back row center to that circle when %s', (_, field) => {
    const [GREMLIN, DEATH_TALLICA] = ['DZ-TB03/009', 'DZ-TB03/010'];
    const me = { V: GREMLIN, ...field, hand: [DEATH_TALLICA], gauges: { gauge: 3 } };
    expect(upToBattle(scenario({ me, turn: 5 })).me.at('BC')).toBe(DEATH_TALLICA);
  });
});
