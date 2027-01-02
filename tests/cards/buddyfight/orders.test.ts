import { describe, expect, test } from 'vitest';
import { act } from '#engine/abilities.ts';
import { card } from '../../support/card.ts';
import { G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const GAUGE_ZONE = 'D-PR/1241';
/** "On each turn, you can play two orders", but none with the name of one before. */
const DAVIDE = 'DZ-TB03/008';
const DRAGONIC_CHARGE = 'DZ-TB01/089';
/** Order that allow each other, and nothing else. */
const DRAGON_CREATION = 'DZ-TB01/041';
const DRAGON_EMPEROR_LEGEND = 'DZ-TB01/042';
/** There can only be one in the order zone. */
const THUNDER_MINE_STANCE = 'DZ-TB01/027';
/** [Counter-Blast 1 & discard all cards from hand], with four or more cards in the damage zone. */
const DRAGONIC_GRIMOIRE = 'DZ-TB01/093';
const DEVILS_ROCK = 'DZ-TB01/106';
const DANCE = 'DZ-TB01/031';
const DANCEROOM = 'DZ-TB01/035';

const offered = (t: Scenario): string[] => t.ids(t.expect('main').order);

test('a vanguard that lets its player play two orders a turn does not do so for the same one', () => {
  const t = scenario({
    me: { V: DAVIDE, hand: [DRAGONIC_CHARGE, DRAGONIC_CHARGE, DRAGON_EMPEROR_LEGEND], crest: [GAUGE_ZONE] },
  });
  t.play(DRAGONIC_CHARGE);
  expect(offered(t)).toEqual([DRAGON_EMPEROR_LEGEND]);
  t.play(DRAGON_EMPEROR_LEGEND);
  expect(offered(t)).toEqual([]);
});

test('Divine Dragon Creation and Dragon Emperor Legend are played in the same turn, in either order', () => {
  const played = (first: string, second: string): string[][] => {
    const hand = [DRAGON_CREATION, DRAGON_EMPEROR_LEGEND, DRAGONIC_CHARGE];
    const t = scenario({ me: { V: G3, hand, damage: 1, crest: [GAUGE_ZONE] } }).play(first);
    return [offered(t), offered(t.play(second))];
  };
  expect(played(DRAGON_CREATION, DRAGON_EMPEROR_LEGEND)).toEqual([[DRAGON_EMPEROR_LEGEND], []]);
  expect(played(DRAGON_EMPEROR_LEGEND, DRAGON_CREATION)).toEqual([[DRAGON_CREATION], []]);
});

describe('a set order of which the order zone holds only one', () => {
  const placer = card([act('RC', {}, (c) => void c.toOrderZone(c.drop()))]);

  test('is not played while another one is there', () => {
    const me = { V: G3, hand: [THUNDER_MINE_STANCE] };
    expect(offered(scenario({ me }))).toEqual([THUNDER_MINE_STANCE]);
    expect(offered(scenario({ me: { ...me, order: [THUNDER_MINE_STANCE] } }))).toEqual([]);
  });

  test('is not put there by an ability either', () => {
    const t = scenario({
      me: { V: G3, FL: placer, drop: [THUNDER_MINE_STANCE], order: [THUNDER_MINE_STANCE] },
    });
    t.act('FL');
    expect([t.me.zone('order'), t.me.zone('drop')]).toEqual([[THUNDER_MINE_STANCE], [THUNDER_MINE_STANCE]]);
  });
});

test('Dragonic Grimoire costs the whole hand, which can be empty', () => {
  const draws = (hand: string[], damage = 4): number => {
    const t = scenario({ me: { V: G3, hand: [DRAGONIC_GRIMOIRE, ...hand], damage } });
    return t.play(DRAGONIC_GRIMOIRE).me.count('hand');
  };
  expect([draws([G1, G2, G3]), draws([])]).toEqual([2, 2]);
  expect(() => draws([G1], 3)).toThrow();
});

test('Divine Dragon Creation draws two cards', () => {
  const t = scenario({ me: { V: G3, hand: [DRAGON_CREATION], damage: 1, deck: [G1, G2] } });
  expect(t.play(DRAGON_CREATION).me.zone('hand')).toEqual([G1, G2]);
});

test('Dragon Emperor Legend becomes a gauge, draws a card, and turns damage face up if there is none left', () => {
  const played = (damage: SideSetup): [string[], number, number] => {
    const me: SideSetup = { V: G3, hand: [DRAGON_EMPEROR_LEGEND], crest: [GAUGE_ZONE], ...damage };
    const t = scenario({ me }).play(DRAGON_EMPEROR_LEGEND);
    return [t.me.zone('gauge'), t.me.count('hand'), t.me.faceUpDamage];
  };
  expect(played({ spent: 2 })).toEqual([[DRAGON_EMPEROR_LEGEND], 1, 1]);
  expect(played({ damage: 1, spent: 1 })).toEqual([[DRAGON_EMPEROR_LEGEND], 1, 1]);
});

test('Great Spell, Devil’s Rock ’n Roll finds two of the 72 Pillars', () => {
  const t = scenario({
    me: {
      V: G3,
      hand: [DEVILS_ROCK],
      gauges: { gauge: 2 },
      crest: [GAUGE_ZONE],
      deck: [DANCE, 'DZ-TB01/058', DANCEROOM, DRAGONIC_CHARGE, DANCE, DANCE],
    },
  });
  t.play(DEVILS_ROCK);
  expect(t.ids(t.expect('cards').from)).toEqual([DANCE, DANCEROOM, DANCE]);
  expect(t.pick(DANCE, DANCEROOM).me.zone('hand')).toEqual([DANCE, DANCEROOM]);
});
