import { describe, expect, test } from 'vitest';
import { auto, when } from '#engine/abilities.ts';
import { card } from '../../support/card.ts';
import { G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const ROUGA = 'DZ-TB03/001';
const CERBERUS_A = 'DZ-TB03/002';
const CERBERUS = 'DZ-TB03/022';
const CERBERUS_SD = 'DZ-TB03/086';
const DEMON_LORDS_FANGS = 'DZ-TB03/040';
const KAARI = 'DZ-TB03/084';
const SURVIVAL_CHANCE = 'DZ-TB03/003';
const THUNDER_DEVASTATION = 'DZ-TB03/089';
const BATTLE_SPIRIT = 'DZ-TB03/090';
const DRAGON_DECLARATION = 'DZ-TB03/091';
const DEMON_SLAY_SLASH = 'DZ-TB03/092';
const BREATH = 'DZ-TB03/093';
const GAUGE_ZONE = 'D-PR/1241';
/** A <Weapon>, and an <Armorknight> without an ability of its own in soul. */
const AXE = 'DZ-TB03/088';
const ARMORKNIGHT = 'DZ-TB03/021';

describe('Rouga Aragami', () => {
  const playable = (t: Scenario): string[] => t.ids(t.expect('main').order);
  const orders = [SURVIVAL_CHANCE, SURVIVAL_CHANCE, BATTLE_SPIRIT];

  test('draws a card, gains a gauge, and plays a second order once an <Armorknight> goes into soul', () => {
    const me: SideSetup = {
      V: ROUGA,
      hand: [KAARI, ...orders],
      drop: [ARMORKNIGHT, G2],
      crest: [GAUGE_ZONE],
    };
    const t = scenario({ me }).call(KAARI, 'FL').pick(ARMORKNIGHT).yes();
    expect([t.me.zone('soul'), t.me.count('gauge'), t.me.count('hand')]).toEqual([[ARMORKNIGHT], 1, 4]);
    t.play(SURVIVAL_CHANCE).choose('Draw').until('main');
    expect(playable(t)).toEqual([BATTLE_SPIRIT]);
    expect(playable(t.play(BATTLE_SPIRIT))).toEqual([]);
    const without = scenario({ me: { ...me, FL: KAARI, gauges: { gauge: 1 } } });
    expect(playable(without.play(SURVIVAL_CHANCE).choose('Draw').until('main'))).toEqual([]);
  });

  test('strengthens the <Armorknight> of grade 2 or less while armed, and calls two of them from drop', () => {
    const me: SideSetup = { V: ROUGA, FR: ARMORKNIGHT, damage: 1, drop: [CERBERUS, KAARI, ARMORKNIGHT, G2] };
    const t = scenario({ me: { ...me, arms: [AXE], gauges: { gauge: 1 } } });
    t.act('V').pick(CERBERUS, KAARI).to('FL').to('BL').until('main');
    expect([t.me.at('FL'), t.me.at('BL'), t.me.faceUpDamage]).toEqual([CERBERUS, KAARI, 0]);
    expect([t.me.power('FL'), t.me.power('BL'), t.me.power('FR')]).toEqual([15_000, 13_000, 13_000]);
    expect(scenario({ me: { ...me, FL: CERBERUS } }).me.power('FL')).toBe(10_000);
  });
});

describe('a trigger order of Danger World', () => {
  const held = (order: string, me: SideSetup = {}, opp: SideSetup = {}): Scenario =>
    scenario({ me: { V: ROUGA, hand: [order], gauges: { gauge: 1 }, damage: 1, ...me }, opp });

  test('retires all rear-guards of grade 1 or less', () => {
    const t = held(THUNDER_DEVASTATION, {}, { FL: G2, BL: G1, BR: G1 }).play(THUNDER_DEVASTATION);
    expect([t.opp.at('FL'), t.opp.at('BL'), t.opp.at('BR')]).toEqual([G2, null, null]);
  });

  test('strengthens a rear-guard of Danger World only', () => {
    const t = held(BATTLE_SPIRIT, { FL: G2, FR: CERBERUS }).play(BATTLE_SPIRIT);
    expect([t.me.power('FL'), t.me.power('FR')]).toEqual([10_000, 14_000]);
  });

  test('lets a unit retire the first guardian of a battle, and no later one', () => {
    const t = held(DRAGON_DECLARATION, { FL: G2 }, { V: G2, hand: [G1, G1, G2] }).play(DRAGON_DECLARATION);
    t.battle().attack('FL', 'V').guard(G1).yes();
    expect([t.opp.zone('gc'), t.opp.zone('drop')]).toEqual([[], [G1]]);
    expect(t.guard(G2).opp.zone('gc')).toEqual([G2]);
  });

  test('takes [Power] and [Shield] from a rear-guard, and becomes a gauge', () => {
    const t = held(DEMON_SLAY_SLASH, { crest: [GAUGE_ZONE], gauges: {} }, { FL: G2 }).play(DEMON_SLAY_SLASH);
    expect([t.me.count('gauge'), t.opp.power('FL')]).toEqual([1, 5000]);
    expect(t.match.game.shield(t.opp.uid('FL'))).toBe(0);
  });

  test('turns damage face up for an armed vanguard, unless another one is in drop', () => {
    const me = { arms: [AXE], damage: 0, spent: 1 };
    expect(held(BREATH, me).play(BREATH).me.faceUpDamage).toBe(1);
    const others = [held(BREATH, { ...me, arms: [] }), held(BREATH, { ...me, drop: [BREATH] })];
    expect(others.map((t) => t.expect('main').order)).toEqual([[], []]);
  });
});

describe('Armorknight Cerberus "A"', () => {
  const inSoul = (more: SideSetup = {}): Scenario =>
    scenario({ me: { V: ROUGA, arms: [AXE], soul: [CERBERUS_A, CERBERUS_A], ...more }, opp: { V: G1 } });

  test('gives an armed Rouga an original [Critical] of 2 when he attacks, from soul', () => {
    const t = inSoul().battle().attack('V', 'V').until('battle');
    expect(t.opp.count('damage')).toBe(2);
    const unarmed = inSoul({ arms: [] }).battle().attack('V', 'V').until('battle');
    expect(unarmed.opp.count('damage')).toBe(1);
  });

  test('makes it 3 for another copy, but only after a persona ride', () => {
    expect(inSoul().canAct(CERBERUS_A)).toBe(false);
    const t = scenario({
      phase: 'ride',
      me: { V: ROUGA, hand: [ROUGA], arms: [AXE], soul: [CERBERUS_A, CERBERUS_A] },
    });
    t.ride(ROUGA).until('main').act(CERBERUS_A);
    expect([t.me.critical('V'), t.me.zone('bind')]).toEqual([3, [CERBERUS_A]]);
    t.battle().attack('V', 'V').until('main');
    expect(t.opp.count('damage')).toBe(3);
  });
});

describe('Armorknight Cerberus', () => {
  const ready = (): Scenario =>
    scenario({
      me: { V: ROUGA, FL: CERBERUS, FR: ARMORKNIGHT, drop: [ARMORKNIGHT, G2], gauges: { gauge: 1 } },
    });

  test('puts an <Armorknight> from (RC) or drop into soul or into its Buddy Soul', () => {
    const t = ready().act('FL');
    expect(t.ids(t.expect('cards').from).sort()).toEqual([ARMORKNIGHT, ARMORKNIGHT, CERBERUS]);
    t.pick('FR').choose('Buddy Soul');
    expect([t.me.at('FR'), t.ids(t.match.game.gaugesOf(t.me.uid('FL')))]).toEqual([null, [ARMORKNIGHT]]);
  });

  test('retires a rear-guard for a card of its Buddy Soul', () => {
    const t = scenario({
      me: { V: ROUGA, FL: CERBERUS, buddySoul: { FL: [G1, G2] } },
      opp: { FL: G1 },
    }).act('FL');
    expect(t.expect('cards').prompt).toBe('Put a card from its Buddy Soul into drop');
    t.pick(G2);
    expect([t.opp.at('FL'), t.me.zone('drop'), t.me.count('gauge')]).toEqual([null, [G2], 1]);
  });

  test('can only go into soul itself', () => {
    const t = ready().act('FL').pick('FL');
    expect([t.me.at('FL'), t.me.zone('soul')]).toEqual([null, [CERBERUS]]);
  });
});

test('Armorknight Cerberus "SD" retires a rear-guard for a gauge when the unit above it attacks', () => {
  const t = scenario({
    me: { V: ROUGA, FL: CERBERUS_SD, FR: CERBERUS, BR: G1, gauges: { gauge: 1 } },
    opp: { FL: G2, FR: G1 },
  });
  t.act('FL');
  expect([t.me.at('FL'), t.ids(t.match.game.gaugesOf(t.me.uid('FR')))]).toEqual([null, [CERBERUS_SD]]);
  t.battle().attack('FR', 'V').yes().pick('FR').until('battle');
  expect([t.opp.at('FL'), t.opp.at('FR'), t.me.zone('drop')]).toEqual([G2, null, [G1]]);
});

describe("Demon Lord's Fangs, Rouga", () => {
  /** Stands it when it has attacked, as often as its player wants to attack with it. */
  const STANDER = card([auto(when.attackEnds('RC'), (c) => void c.stand(c.rears({ other: true })))]);

  test('performs each of its effects once a turn', () => {
    const t = scenario({
      me: {
        V: ROUGA,
        arms: [AXE],
        FL: DEMON_LORDS_FANGS,
        FR: STANDER,
        damage: 2,
        gauges: { gauge: 2 },
      },
      opp: { V: G3, hand: 1 },
    });
    t.battle().attack('FL', 'V').choose('draw a card').yes().until('guard');
    expect([t.attacking, t.me.count('hand')]).toEqual([15_000, 1]);
    t.until('battle').attack('FR', 'V').until('battle').attack('FL', 'V');
    // Only one of them is left.
    t.yes().until('guard');
    expect([t.attacking, t.me.count('hand'), t.me.count('gauge')]).toEqual([25_000, 1, 1]);
  });
});
