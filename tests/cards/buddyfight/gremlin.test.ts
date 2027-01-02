import { describe, expect, test } from 'vitest';
import { act } from '#engine/abilities.ts';
import { card } from '../../support/card.ts';
import { G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const GREMLIN = 'DZ-TB03/009';
const TALLICA = 'DZ-TB03/010';
const DECK_BUILDER = 'DZ-TB03/126';
const BRUTAL_DISASTER = 'DZ-TB03/076';
const LOKI = 'DZ-TB03/057';
const ULTIMATE_BUDDY = 'DZ-TB01/078';
const GAUGE_ZONE = 'D-PR/1241';
/** A <Deep> unit. */
const DEEP = 'DZ-TB03/066';
const GIANT = card([], { power: 50_000 });
/** Retires every rear-guard of the opponent. */
const RETIRER = card([act('RC', {}, (c) => void c.retire(c.oppRears()))]);

const deep = (n: number): string[] => Array.from({ length: n }, () => DEEP);
/** What lies beneath Death Tallica. */
const beneath = (t: Scenario): string[] => t.ids(t.match.game.gaugesOf(t.me.uid('BC')));

describe('Gremlin', () => {
  const ready = (opponent: string, more: SideSetup = {}): Scenario =>
    scenario({
      me: { V: GREMLIN, BC: TALLICA, buddySoul: { BC: deep(3) }, soul: 1, damage: 2, ...more },
      opp: { V: opponent },
    });

  test('lets Death Tallica attack from the back row center with the [Power] of its Buddy Soul', () => {
    const t = ready(G2).act('V', '2').battle().attack('BC', 'V').until('battle');
    expect([t.me.power('BC'), t.me.rested('BC'), t.me.count('hand')]).toEqual([16_000, true, 0]);
    expect(() => ready(G2, { V: G3 }).battle().attack('BC', 'V')).toThrow();
  });

  test('lets it perform a drive check and stand once against a vanguard of grade 3', () => {
    const t = ready(G3).act('V', '2').battle().attack('BC', 'V').yes().yes();
    expect([t.me.rested('BC'), t.me.count('hand'), t.me.faceUpDamage]).toEqual([false, 1, 1]);
    t.attack('BC', 'V').until('battle');
    expect([t.me.rested('BC'), t.me.count('hand')]).toEqual([true, 1]);
    const late = ready(G3, { rested: ['V'] })
      .act('V', '2')
      .battle()
      .attack('BC', 'V')
      .yes();
    expect([late.active, late.me.count('hand'), late.me.faceUpDamage]).toEqual(['opp', 1, 2]);
  });

  test('puts five cards into the drop zone and one of them into gauge', () => {
    const t = scenario({
      me: { V: GREMLIN, damage: 1, deck: [G1, G2, G3, G2, G1], crest: [GAUGE_ZONE] },
    });
    t.act('V', '3').pick(G3);
    expect([t.me.zone('drop').sort(), t.me.zone('gauge')]).toEqual([[G1, G1, G2, G2], [G3]]);
    expect(t.me.power('V')).toBe(18_000);
  });
});

describe('Black Dragon of Demise, Death Tallica', () => {
  /** On the back row center in the turn of the opponent. */
  const attacked = (soul: number, opp: SideSetup): Scenario =>
    scenario({
      active: 'opp',
      me: { V: GREMLIN, BC: TALLICA, buddySoul: { BC: deep(soul) }, hand: 1 },
      opp,
    });

  test('takes every <Deep> of the drop zone beneath it if its call cost was paid', () => {
    const drop = [DEEP, G1, DEEP];
    const t = scenario({
      me: { V: GREMLIN, hand: [TALLICA], drop, gauges: { gauge: 3 }, crest: [GAUGE_ZONE] },
    });
    t.call(TALLICA, 'BC').until('main');
    expect([beneath(t), t.me.zone('drop')]).toEqual([deep(2), [G1, G1, G1, G1]]);
    const caller = card([act('RC', {}, (c) => c.callFrom(c.hand(), { costless: true }))]);
    const free = scenario({ me: { V: GREMLIN, FL: caller, hand: [TALLICA], drop } });
    free.act('FL').until('circle').to('BC').until('main');
    expect([free.me.at('BC'), beneath(free)]).toEqual([TALLICA, []]);
  });

  test('strengthens an attacked Gremlin for every three cards that go from beneath it to the deck', () => {
    const t = attacked(7, { FL: GIANT }).battle().attack('FL', 'V').yes();
    const deck = t.me.count('deck');
    t.pick(...deep(6)).until('guard');
    expect([t.defending, beneath(t), t.me.count('deck')]).toEqual([33_000, [DEEP], deck + 6]);
  });

  test('stays on its circle for three cards beneath it, or takes all of them along to the deck', () => {
    const t = attacked(4, { FL: RETIRER });
    const deck = t.me.count('deck');
    t.act('FL')
      .yes()
      .pick(...deep(3));
    expect([t.me.at('BC'), beneath(t), t.me.count('deck')]).toEqual([TALLICA, [DEEP], deck + 3]);
    t.act('FL');
    expect([t.me.at('BC'), t.me.zone('drop'), t.me.count('deck')]).toEqual([null, [TALLICA], deck + 4]);
  });

  test('keeps its Buddy Soul from the opponent, and cannot get [Soulguard]', () => {
    const t = attacked(2, { hand: [LOKI] });
    t.call(LOKI, 'FL').pick('BC');
    expect(beneath(t)).toEqual(deep(2));
    const guarded = scenario({
      active: 'opp',
      me: { V: GREMLIN, FL: TALLICA, buddySoul: { FL: [ULTIMATE_BUDDY] } },
      opp: { FL: RETIRER },
    });
    guarded.act('FL');
    expect([guarded.asking.kind, guarded.me.at('FL')]).toEqual(['main', null]);
  });
});

test('Brutal Disaster! lets Death Tallica attack once more at the end of the turn, for two <Deep>', () => {
  const held = (hand: string[]): Scenario =>
    scenario({
      me: { V: GREMLIN, BC: TALLICA, hand, gauges: { gauge: 1 }, crest: [GAUGE_ZONE] },
      opp: { hand: 1 },
    })
      .battle()
      .attack('BC', 'V')
      .until('battle')
      .endTurn();
  const t = held([BRUTAL_DISASTER, DEEP, DEEP]).yes().until('guard');
  expect([t.attacking, t.match.game.s.phase, t.me.count('hand')]).toEqual([13_000, 'end', 0]);
  expect(held([BRUTAL_DISASTER, DEEP, G1]).active).toBe('opp');
});

test('Genius Deck Builder, Gremlin goes back to the ride deck for the Gremlin of grade 3', () => {
  const setup = { damage: 1, deck: [G1, GREMLIN] };
  // One that has never been in the ride deck cannot.
  expect(scenario({ me: { V: GREMLIN, soul: [DECK_BUILDER], ...setup } }).canAct(DECK_BUILDER)).toBe(false);
  const t = scenario({
    phase: 'ride',
    me: { V: 'BLANK/0', ride: [DECK_BUILDER, G2, G3], hand: 2, ...setup },
  });
  t.ride(DECK_BUILDER).until('main').endTurn().until('ride').ride(G2).until('main');
  t.act(DECK_BUILDER).pick(GREMLIN);
  expect([t.me.zone('hand').includes(GREMLIN), t.me.zone('ride')]).toEqual([true, [G3, DECK_BUILDER]]);
});
