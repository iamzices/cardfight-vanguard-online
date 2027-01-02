import { describe, expect, test } from 'vitest';
import { act } from '#engine/abilities.ts';
import type { RearCircle } from '#engine/types.ts';
import { card } from '../../support/card.ts';
import { G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const GAUGE_ZONE = 'D-PR/1241';
const PARADE = 'DZ-TB01/131';
const IKAZUCHI = 'DZ-TB01/019';
const YAMIGEDO = 'DZ-TB01/018';
const THUNDER_MINE_STANCE = 'DZ-TB01/027';
const GLASYA_LABOLAS = 'DZ-TB01/033';
const HASTED_EVOLUTION = 'DZ-TB01/045';
const GEDO_SHIELD = 'DZ-TB01/052';
const STARVED_YAMIGEDO = 'DZ-TB01/056';
const COCYTUS_GREED = 'DZ-TB01/070';
const LINDWURM = 'DZ-TB01/071';
const STRANGER_DILEMMA = 'DZ-TB01/073';
const FUCHIGAMI = 'DZ-TB01/074';
const NARUKAMI = 'DZ-TB01/075';
const ZAZAMERA = 'DZ-TB01/096';
const EVIL_EYE = 'DZ-TB01/097';
const REIKI = 'DZ-TB01/100';
const PELUDA = 'DZ-TB01/125';
/** An order without a price. */
const DRAGONIC_CHARGE = 'DZ-TB01/089';

const gauge = (n: number): SideSetup => ({ gauges: { gauge: n }, crest: [GAUGE_ZONE] });

describe('Great Fiend, Yamigedo', () => {
  const beneath = (t: Scenario, circle: RearCircle): string[] => {
    const { game } = t.match;
    const unit = game.unitAt(0, circle);
    return t.ids(game.s.players[0].gauge.filter((uid) => game.card(uid).gauge?.of === unit));
  };

  test('is called for two gauges and up to three Hundred Demons, which go beneath it', () => {
    const t = scenario({
      me: {
        ...gauge(2),
        V: IKAZUCHI,
        hand: [YAMIGEDO],
        FL: PELUDA,
        FR: ZAZAMERA,
        BL: STRANGER_DILEMMA,
        BR: EVIL_EYE,
        BC: G1,
      },
    });
    t.call(YAMIGEDO, 'FL').pick('FL', 'FR', 'BL');
    expect(beneath(t, 'FL').sort()).toEqual([PELUDA, ZAZAMERA, STRANGER_DILEMMA].sort());
    const alone = scenario({ me: { ...gauge(2), V: IKAZUCHI, hand: [YAMIGEDO], BC: G1 } });
    expect(alone.expect('main').call).toEqual([]);
  });

  test('has the Thunder Mines of the cards beneath it, and takes in another one each turn', () => {
    const t = scenario({
      me: { V: IKAZUCHI, FL: YAMIGEDO, buddySoul: { FL: [STRANGER_DILEMMA, G1] }, drop: [ZAZAMERA, G2] },
      opp: { V: G3, FL: G2, hand: [G2, DRAGONIC_CHARGE] },
      fresh: true,
    });
    expect(beneath(t, 'FL')).toEqual([STRANGER_DILEMMA, G1, ZAZAMERA]);
    t.endTurn().until('main').call(G2, 'BC').yes();
    expect(t.opp.power('BC')).toBe(5000);
    t.play(DRAGONIC_CHARGE)
      .yes()
      .answer({ kind: 'cards', cards: [t.opp.uid('FL')] });
    expect(t.opp.power('FL')).toBe(5000);
  });

  test('weakens the vanguard of the opponent when an attack does not hit', () => {
    const t = scenario({
      me: { V: IKAZUCHI, FL: YAMIGEDO, FR: G2 },
      opp: { V: G3, hand: [G1, G2] },
    });
    t.battle().attack('FR', 'V').noGuard().yes();
    expect(t.opp.power('V')).toBe(8000);
    // Once a turn
    t.attack('FL', 'V').guard(G1).guard(G2).noGuard().until('battle');
    expect(t.opp.power('V')).toBe(8000);
  });
});

test('Ikazuchi calls two Hundred Demons, and retires a unit for a gauge', () => {
  const t = scenario({
    me: {
      ...gauge(1),
      V: IKAZUCHI,
      damage: 1,
      drop: [YAMIGEDO, ZAZAMERA, ZAZAMERA, PELUDA, 'DZ-TB01/051', G1],
    },
    opp: { FL: G2 },
  });
  const [calls, retires] = t.acts('V');
  t.act('V', calls!.key);
  expect(t.ids(t.expect('cards').from)).toEqual([ZAZAMERA, ZAZAMERA, PELUDA]);
  t.pick(ZAZAMERA, PELUDA).to('FL').to('BL');
  expect([t.me.at('FL'), t.me.at('BL')]).toEqual([ZAZAMERA, PELUDA]);
  t.act('V', retires!.key);
  expect(t.opp.at('FL')).toBe(null);
});

describe('a Thunder Mine', () => {
  const ikazuchi = (me: SideSetup, opp: SideSetup = {}): Scenario =>
    scenario({ active: 'opp', me: { V: IKAZUCHI, ...me }, opp: { V: G3, ...opp } });

  test('weakens a unit of its grade that the opponent calls', () => {
    const weakened = (id: string, called: string, vanguard = IKAZUCHI): number => {
      const t = ikazuchi({ V: vanguard, FL: id }, { hand: [called] }).call(called, 'FL');
      if (t.asking.kind === 'option') t.yes();
      return t.opp.power('FL');
    };
    expect([weakened(PELUDA, G1), weakened(ZAZAMERA, G2), weakened(REIKI, G3)]).toEqual([3000, 5000, 8000]);
    expect([weakened(PELUDA, G2), weakened(ZAZAMERA, G2, G3)]).toEqual([10_000, 10_000]);
  });

  test('weakens a unit when the opponent plays a normal order', () => {
    const t = ikazuchi({ FL: STRANGER_DILEMMA }, { FL: G2, hand: [DRAGONIC_CHARGE] });
    t.play(DRAGONIC_CHARGE).yes();
    expect(t.opp.power('FL')).toBe(5000);
  });

  test('weakens a vanguard of grade 3 that attacks, for that battle', () => {
    const attacked = (vanguard: string): number =>
      ikazuchi({ FL: HASTED_EVOLUTION, hand: [G1] }, { V: vanguard })
        .battle()
        .attack('V', 'V')
        .until('guard').attacking;
    expect([attacked(G3), attacked(G2)]).toEqual([8000, 10_000]);
  });

  test('takes [Shield] from a unit that intercepts', () => {
    const t = scenario({ me: { V: IKAZUCHI, FL: EVIL_EYE }, opp: { V: G3, FR: G2, hand: [G1] } });
    t.battle().attack('FL', 'V').guard('FR').yes();
    expect(t.defending).toBe(13_000);
  });

  test('can follow another one, and draws a card for a [Counter-Blast]', () => {
    const t = ikazuchi({ FL: ZAZAMERA, FR: GLASYA_LABOLAS, damage: 1 }, { hand: [G2] }).call(G2, 'FL');
    t.yes().yes().yes();
    expect([t.opp.power('FL'), t.me.count('hand')]).toEqual([0, 1]);
  });
});

test('Thunder Mine Stance calls a Thunder Mine of grade 2 or less for a gauge', () => {
  const t = scenario({
    me: { ...gauge(1), V: IKAZUCHI, order: [THUNDER_MINE_STANCE], drop: [REIKI, ZAZAMERA] },
  });
  t.act(THUNDER_MINE_STANCE);
  expect(t.ids(t.expect('cards').from)).toEqual([ZAZAMERA]);
  t.pick(ZAZAMERA).to('FL');
  expect([t.me.power('FL'), t.canAct(THUNDER_MINE_STANCE)]).toEqual([15_000, false]);
});

describe('Gedo Shield', () => {
  const attacked = (me: SideSetup): Scenario =>
    scenario({
      active: 'opp',
      me: { V: G3, hand: [GEDO_SHIELD, G1, G1], ...me },
      opp: { V: G3, FL: G2 },
    })
      .battle()
      .attack('V', 'V');

  test('protects a unit in a Parade of Hundred Demons, and weakens a rear-guard for a gauge', () => {
    const t = attacked({ ...gauge(1), order: [PARADE] })
      .blitz(GEDO_SHIELD)
      .pick(G1)
      .yes();
    expect([t.me.zone('removed'), t.opp.power('FL'), t.me.has('V', 'cannotBeHit')]).toEqual([
      [GEDO_SHIELD],
      5000,
      true,
    ]);
  });

  test('is of no use without it', () => {
    expect(attacked({}).expect('guard').blitz).toEqual([]);
  });
});

test('Starved Yamigedo turns Hundred Demons into gauge when it comes, for damage, and for units that are retired', () => {
  const t = scenario({
    me: { ...gauge(0), V: G3, FL: G2, hand: [STARVED_YAMIGEDO], drop: [PELUDA, ZAZAMERA, EVIL_EYE, G1] },
    opp: { V: G3, FR: G2 },
  });
  t.play(STARVED_YAMIGEDO);
  expect(t.ids(t.expect('cards').from)).toEqual([PELUDA, ZAZAMERA, EVIL_EYE]);
  t.pick(PELUDA).endTurn().until('main').battle();
  t.attack('V', 'V').until('cards').pick(ZAZAMERA).until('battle');
  t.attack('FR', 'FL').until('cards').pick(EVIL_EYE);
  expect(t.me.zone('gauge').sort()).toEqual([PELUDA, ZAZAMERA, EVIL_EYE].sort());
});

test('Ice Prison Emperor, Cocytus Greed brings two gauges, and retires a unit for three', () => {
  const t = scenario({
    me: { ...gauge(1), V: G3, hand: [COCYTUS_GREED, G1] },
    opp: { V: G3, FL: G2, hand: [G1] },
  });
  t.call(COCYTUS_GREED, 'FL').yes();
  expect(t.me.count('gauge')).toBe(3);
  t.act('FL');
  expect([t.opp.at('FL'), t.me.count('gauge')]).toEqual([null, 0]);
  expect(t.battle().attack('FL', 'V').attacking).toBe(15_000);
});

test('Soaring Flame, Lindwurm pays for a card with a Hundred Demon, and helps the one above it', () => {
  const t = scenario({ me: { V: G3, hand: [LINDWURM, ZAZAMERA, G1], deck: [G2] } }).call(LINDWURM, 'BL');
  t.yes();
  expect([t.me.zone('hand'), t.me.zone('drop')]).toEqual([[G1, G2], [ZAZAMERA]]);
  const above = (unit: string): boolean =>
    scenario({ me: { V: G3, FL: unit, buddySoul: { FL: [LINDWURM] } } }).me.has('FL', 'intercept');
  expect([above(YAMIGEDO), above(G3)]).toEqual([true, false]);
});

test('Shrine of the Corrupted Fuchigami draws a card for the first Thunder Mine of a turn', () => {
  const t = scenario({ me: { V: G3, order: [FUCHIGAMI], hand: [G1, PELUDA, PELUDA] } });
  t.call(G1, 'BC').call(PELUDA, 'BL');
  if (t.asking.kind === 'option') t.yes();
  expect(t.me.count('hand')).toBe(2);
  expect(t.call(PELUDA, 'BR').me.count('hand')).toBe(1);
});

test('Thunder Claw, Narukami is played from the drop zone, strengthens the front row, and trades a unit', () => {
  const buddyfighter = card([act('RC', {}, (c) => c.enterState('Buddyfighter', 'fight'))]);
  const me: SideSetup = { V: G3, FL: G2, BL: G2, BC: buddyfighter, drop: [NARUKAMI] };
  const t = scenario({ me }).act('BC').play(NARUKAMI);
  expect((['V', 'FL', 'BL'] as const).map((circle) => t.me.power(circle))).toEqual([18_000, 15_000, 10_000]);
  t.act(NARUKAMI).pick('BL');
  expect([t.me.at('BL'), t.me.critical('V')]).toEqual([null, 2]);
  expect(
    scenario({ me: { ...me, V: G2 } })
      .act('BC')
      .expect('main').order,
  ).toEqual([]);
});
