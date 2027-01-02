import { describe, expect, test } from 'vitest';
import { act } from '#engine/abilities.ts';
import { card } from '../../support/card.ts';
import { G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const GAUGE_ZONE = 'D-PR/1241';
const DRAGON_EIN = 'DZ-TB01/128';
const KYOYA = 'DZ-TB01/017';
const YEARNER = 'DZ-TB01/016';
const DEMISE = 'DZ-TB01/043';
const AQULTA_GWANEFF = 'DZ-TB01/044';
const ZAHHAK = 'DZ-TB01/072';
const DRUM = 'DZ-TB01/007';
const DRAGONIC_CHARGE = 'DZ-TB01/089';
const SUN_FIST = 'DZ-TB01/029';

const gauge = (n: number): SideSetup => ({ gauges: { gauge: n }, crest: [GAUGE_ZONE] });
/** Retires every rear-guard of the opponent. */
const SWEEPER = card([act('RC', {}, (c) => void c.retire(c.oppRears()))]);

describe('Savior of the World, Kyoya Gaen', () => {
  test('strengthens Dragons by their race', () => {
    const t = scenario({ me: { V: KYOYA, FL: YEARNER, FR: DRUM, BL: ZAHHAK, BR: G2 } });
    // Drum is an Armordragon, which is enough. Zahhak strengthens itself as well.
    expect((['FL', 'FR', 'BL', 'BR'] as const).map((circle) => t.me.power(circle))).toEqual([
      18_000, 15_000, 20_000, 10_000,
    ]);
  });

  test('looks for a Dragon, which is called or put into hand', () => {
    const found = (id: string): Scenario => {
      const t = scenario({ me: { V: KYOYA, damage: 1, deck: [G1, ZAHHAK, DRAGONIC_CHARGE, G2, G2, DRUM] } });
      t.act('V');
      expect(t.ids(t.expect('cards').from)).toEqual([ZAHHAK, DRAGONIC_CHARGE]);
      return t.pick(id);
    };
    expect(found(DRAGONIC_CHARGE).me.zone('hand')).toEqual([DRAGONIC_CHARGE]);
    expect(found(ZAHHAK).to('FL').me.at('FL')).toBe(ZAHHAK);
  });

  test('lets Azi Dahaka be called above his grade, and attack from the middle of the back row', () => {
    const me: SideSetup = { ...gauge(2), V: KYOYA, FR: G1, hand: [DEMISE] };
    const t = scenario({ me, opp: { V: G3 } })
      .call(DEMISE, 'BC')
      .battle();
    expect(t.expect('battle').attackers.map(({ uid }) => uid)).toContain(t.me.uid('BC'));
    expect(scenario({ me: { ...me, V: G3 } }).expect('main').call).toEqual([]);
  });

  test('pays a rear-guard as well as two gauges for Yearner of Extinction', () => {
    const me: SideSetup = { ...gauge(2), V: KYOYA, FR: G1, BL: G2, hand: [YEARNER] };
    const t = scenario({ me }).call(YEARNER, 'BC').pick('FR');
    expect([t.me.at('BC'), t.me.at('FR'), t.me.at('BL'), t.me.count('gauge')]).toEqual([
      YEARNER,
      null,
      G2,
      0,
    ]);
    expect(scenario({ me: { ...gauge(2), V: KYOYA, hand: [YEARNER] } }).expect('main').call).toEqual([]);
  });
});

test.each([YEARNER, DEMISE])('Azi Dahaka (%s) cannot be ridden', (id) => {
  const ridden = card([], { grade: 3 });
  const t = scenario({ me: { V: ridden, hand: [id] }, phase: 'ride', fresh: true });
  expect(t.asking.kind).toBe('main');
});

describe('both forms of Azi Dahaka', () => {
  const hand: SideSetup = { V: KYOYA, deck: [G1, AQULTA_GWANEFF] };

  test.each([YEARNER, DEMISE])('%s arms the vanguard when it is retired by the opponent', (id) => {
    const t = scenario({ active: 'opp', me: { ...hand, FL: id }, opp: { FL: SWEEPER } });
    t.act('FL').pick(AQULTA_GWANEFF);
    expect([t.me.at('FL'), t.me.zone('beside')]).toEqual([null, [AQULTA_GWANEFF]]);
  });

  test.each([YEARNER, DEMISE])('%s does so when damage is checked in the turn of the opponent', (id) => {
    const struck = (me: SideSetup): string[] => {
      const t = scenario({ active: 'opp', me: { ...hand, FL: id, ...me }, opp: { V: G3 } });
      return t.battle().attack('V', 'V').until('battle').me.zone('beside');
    };
    expect(struck({ drop: [AQULTA_GWANEFF] })).toEqual([AQULTA_GWANEFF]);
    expect(struck({ arms: [SUN_FIST] })).toEqual([SUN_FIST]);
  });
});

test('Yearner of Extinction stands for a second attack from the middle of the back row, much stronger', () => {
  const t = scenario({ me: { V: KYOYA, BC: YEARNER, damage: 1 }, opp: { V: G3 } });
  expect(t.battle().me.power('BC')).toBe(18_000);
  t.attack('BC', 'V').yes();
  if (t.asking.kind === 'option') t.yes();
  expect([t.me.rested('BC'), t.me.power('BC'), t.me.critical('BC')]).toEqual([false, 28_000, 2]);
  const front = scenario({ me: { V: KYOYA, FL: YEARNER, damage: 1 }, opp: { V: G3 } });
  expect(front.battle().attack('FL', 'V').asking.kind).toBe('battle');
});

describe('Demonic Demise Dragon, Azi Dahaka', () => {
  const attacking = (me: SideSetup): Scenario =>
    scenario({
      me: { V: KYOYA, BC: DEMISE, ...me },
      opp: { V: G3, FL: G2, FR: G2, BL: G1, hand: [G1] },
    })
      .battle()
      .attack('BC', 'V');

  test('battles the whole front row if another Azi Dahaka is bound for that', () => {
    const t = attacking({ drop: [YEARNER], hand: [DEMISE] })
      .yes()
      .pick(YEARNER);
    expect(t.me.zone('bind')).toEqual([YEARNER]);
    expect(
      t
        .expect('guard')
        .targets.map(({ uid }) => uid)
        .toSorted(),
    ).toEqual([t.opp.uid('V'), t.opp.uid('FL'), t.opp.uid('FR')].toSorted());
  });

  test('attacks as any other unit if its player would rather keep that card, or has none', () => {
    expect(
      attacking({ drop: [YEARNER] })
        .no()
        .expect('guard').targets,
    ).toHaveLength(1);
    expect(attacking({ drop: [G1] }).expect('guard').targets).toHaveLength(1);
  });
});

describe('Demonic Demise Sword, Aqulta Gwaneff', () => {
  const armed: SideSetup = { V: KYOYA, FL: YEARNER, arms: [AQULTA_GWANEFF], hand: [G1] };

  test('strengthens its vanguard and Azi Dahaka in the turn of their player', () => {
    const t = scenario({ me: armed });
    expect([t.me.power('V'), t.me.critical('V'), t.me.power('FL')]).toEqual([23_000, 2, 23_000]);
  });

  test('protects its vanguard from the first attack of the opponent', () => {
    const t = scenario({ active: 'opp', me: armed, opp: { V: G3, FL: G2 } });
    expect(t.me.power('V')).toBe(13_000);
    t.battle().attack('FL', 'V').yes();
    expect(t.defending).toBe(28_000);
    t.noGuard().attack('V', 'V');
    expect(t.defending).toBe(13_000);
  });
});

test('Twin Demon Dragon, Zahhak guards with more under Kyoya, and finds his Dragons for a card of the soul', () => {
  const t = scenario({
    me: {
      V: KYOYA,
      hand: [ZAHHAK],
      soul: [G1],
      order: [DRAGON_EIN],
      deck: [G1, AQULTA_GWANEFF, YEARNER, ZAHHAK],
    },
  });
  t.call(ZAHHAK, 'FL').yes();
  expect(t.ids(t.expect('cards').from)).toEqual([AQULTA_GWANEFF, YEARNER]);
  expect(t.pick(AQULTA_GWANEFF).me.zone('hand')).toEqual([AQULTA_GWANEFF]);
  const guarded = scenario({ active: 'opp', me: { V: KYOYA, FL: ZAHHAK, hand: [G1] }, opp: { V: G3 } });
  expect(guarded.battle().attack('V', 'V').guard('FL').defending).toBe(13_000 + 10_000);
});
