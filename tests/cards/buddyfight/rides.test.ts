import { describe, expect, test } from 'vitest';
import { G1, G2, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const GAUGE_ZONE = 'D-PR/1241';
const DRAGON_WORLD = 'DZ-TB01/088';
const KATANA_WORLD = 'DZ-TB01/116';
const PARADE = 'DZ-TB01/131';
const GAO = ['DZ-TB01/084', 'DZ-TB01/080', 'DZ-TB01/001'] as const;
const TASUKU = ['DZ-TB01/085', 'DZ-TB01/079', 'DZ-TB01/002'] as const;
const TETSUYA = ['DZ-TB01/102', 'DZ-TB01/101', 'DZ-TB01/009'] as const;
const ZANYA = ['DZ-TB01/115', 'DZ-TB01/114', 'DZ-TB01/012'] as const;
const KYOYA = ['DZ-TB01/127', 'DZ-TB01/126', 'DZ-TB01/017'] as const;
const IKAZUCHI = ['DZ-TB01/130', 'DZ-TB01/129', 'DZ-TB01/019'] as const;
const SHINOBI_SCROLLS = 'DZ-TB01/T01';

const DRUM = 'DZ-TB01/007';
const JACKKNIFE = 'DZ-TB01/005';
const THOUSAND_RAPIER = 'DZ-TB01/081';
const SUN_FIST = 'DZ-TB01/029';
const GOLD_RITTER = 'DZ-TB01/028';
const DEMON_LORD = 'DZ-TB01/034';
const DANCE = 'DZ-TB01/031';
const DANCEROOM = 'DZ-TB01/035';
const ELIGOS = 'DZ-TB01/058';
const BYAKUYA = 'DZ-TB01/038';
const HAYATE = 'DZ-TB01/064';
const FUUTON = 'DZ-TB01/015';
const ZAHHAK = 'DZ-TB01/072';
const YEARNER = 'DZ-TB01/016';
const PELUDA = 'DZ-TB01/125';

/** Rides a card from hand, with these cards on top of the deck. */
const ridden = (from: string, to: string, deck: string[], me: SideSetup = {}): Scenario => {
  const t = scenario({ me: { V: from, hand: [to], deck, ...me }, phase: 'ride', fresh: true });
  // The Gauge Zone asks for a card from hand first.
  return (t.asking.kind === 'option' ? t.no() : t).ride(to);
};
const offered = (t: Scenario): string[] => t.ids(t.expect('cards').from);

describe('Gao Mikado', () => {
  test('finds an Armordragon or an item of low grade, or arms himself with Sun Fist', () => {
    const t = () => ridden(DRAGON_WORLD, GAO[0], [DRUM, THOUSAND_RAPIER, SUN_FIST, GOLD_RITTER]);
    expect(offered(t().choose(0))).toEqual([THOUSAND_RAPIER, SUN_FIST]);
    const armed = t().choose(1).until('main');
    expect([armed.me.zone('beside'), armed.me.power('V')]).toEqual([[SUN_FIST], 13_000]);
  });

  test('finds a Drum or an item when he is placed as grade 2', () => {
    const t = ridden(GAO[0], GAO[1], [DRUM, THOUSAND_RAPIER, SUN_FIST, GOLD_RITTER]);
    expect(offered(t)).toEqual([DRUM, SUN_FIST, GOLD_RITTER]);
  });
});

describe('Tasuku Ryuenji', () => {
  test('finds a Jackknife in the top seven cards', () => {
    const t = ridden(DRAGON_WORLD, TASUKU[0], [G1, DRUM, G1, G2, G2, JACKKNIFE, GOLD_RITTER, 'DZ-TB01/006']);
    expect(offered(t)).toEqual([JACKKNIFE, GOLD_RITTER]);
  });

  test('takes one back from the drop zone for a card of the soul', () => {
    const t = ridden(TASUKU[1], TASUKU[2], [], { soul: [G1], drop: [JACKKNIFE, DRUM] });
    t.yes().pick(G1);
    expect(offered(t)).toEqual([JACKKNIFE]);
  });
});

describe('Tetsuya Kurodake', () => {
  test('finds one of the 72 Pillars or an order', () => {
    const t = ridden(TETSUYA[0], TETSUYA[1], [DRUM, ELIGOS, DANCE, SUN_FIST, G1, DANCEROOM]);
    expect(offered(t)).toEqual([DANCE, SUN_FIST]);
  });

  test('finds two of the 72 Pillars, one for the hand and one for the drop zone', () => {
    const t = ridden(TETSUYA[1], TETSUYA[2], [DEMON_LORD, ELIGOS, DANCE, DANCEROOM]);
    expect(offered(t)).toEqual([DEMON_LORD, DANCE, DANCEROOM]);
    t.pick(DEMON_LORD, DANCE).pick(DANCE);
    expect([t.me.zone('hand').includes(DANCE), t.me.zone('drop')]).toEqual([true, [DEMON_LORD]]);
  });
});

describe('Zanya Kisaragi', () => {
  test('brings the Shinobi Scrolls if the ride deck has him at grade 3', () => {
    const t = ridden(KATANA_WORLD, ZANYA[0], [], { ride: [ZANYA[2]] }).yes();
    expect(t.until('main').me.zone('order')).toEqual([SHINOBI_SCROLLS]);
    expect(ridden(KATANA_WORLD, ZANYA[0], []).until('main').me.zone('order')).toEqual([]);
  });

  test('finds one of the Ninjas or of their Arts', () => {
    const t = ridden(ZANYA[1], ZANYA[2], [BYAKUYA, HAYATE, FUUTON, DRUM]);
    expect(offered(t)).toEqual([BYAKUYA, FUUTON]);
  });
});

describe('Kyoya Gaen', () => {
  test('finds a Dragon', () => {
    const t = ridden(KYOYA[0], KYOYA[1], [ZAHHAK, DRUM, YEARNER, G1, G1, ZAHHAK]);
    // An Armordragon is one as well.
    expect(offered(t)).toEqual([ZAHHAK, DRUM, YEARNER]);
  });

  test('brings a gauge and a card', () => {
    const t = ridden(KYOYA[1], KYOYA[2], [G2, DRUM], { crest: [GAUGE_ZONE] }).until('main');
    expect([t.me.zone('gauge'), t.me.zone('hand')]).toEqual([[G2], [DRUM]]);
  });
});

describe('Ikazuchi', () => {
  test('puts a card of the top seven into the drop zone', () => {
    const t = ridden(PARADE, IKAZUCHI[0], [G1, G2, DRUM, PELUDA, G1, G2, G2, DANCE]);
    expect(offered(t)).toHaveLength(7);
    expect(t.pick(PELUDA).me.zone('drop')).toEqual([PELUDA]);
  });

  test('finds a Thunder Mine', () => {
    const t = ridden(IKAZUCHI[0], IKAZUCHI[1], [DRUM, PELUDA, G1, G2, G2, PELUDA]);
    expect(offered(t)).toEqual([PELUDA]);
  });
});
