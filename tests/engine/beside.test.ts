/** Cards that lie next to a vanguard: Arms, attached units and the mate of a legion. */
import { describe, expect, test } from 'vitest';
import { G1, G2, G3, scenario } from '../support/scenario.ts';

const BAVSARGRA = 'D-SD06/001';
const SPEAR = 'D-BT04/018';
const HAMMER = 'D-BT12/BSR01';
const SHIELD = 'D-SD06/015';
const KNUCKLE = 'DZ-BT12/002';
const SLASH = 'DZ-BT12/021';
const SILHOUETTE = 'D-BT11/SECV1';
const GRAND_SILHOUETTE = 'DZ-BT12/008';
const FACTORY = 'D-BT11/FR24';
const DRILL = 'DZ-BT03/029';
const RIGHT = 'D-BT11/075';
const LEFT = 'D-BT11/076';
const DAIKAISER = 'DZ-BT09/008';
const DAIYUSHA = 'DZ-BT03/011';
const DAIBASE = 'DZ-BT03/073';
const KAISERGRADER = 'DZ-BT09/086';
const DAICRAWLER = 'D-PR/1018';
const ADARLA = 'D-BT04/016';
const KAANKSHATI = 'D-BT09/001';
const LU_BU = 'D-TB02/004';
const RANDGRIZ = 'D-TB02/017';
/** A front trigger without a text. */
const FRONT = 'D-BT06/067';

/** The [Power] of each of your cards beside the vanguard. */
const beside = ({ match: { game } }: ReturnType<typeof scenario>): number[] =>
  game.s.players[0].beside.map((uid) => game.power(uid));

describe('Arms', () => {
  test('lend the vanguard their abilities, one for each hand', () => {
    const t = scenario({
      me: { V: BAVSARGRA, arms: [SHIELD], hand: [SPEAR], damage: 4 },
    });
    t.play(SPEAR);
    expect(t.me.zone('beside')).toEqual([SHIELD, SPEAR]);
    expect(t.me.power('V')).toBe(23_000);
  });
  test('make room for a new one in the same hand', () => {
    const t = scenario({ me: { V: BAVSARGRA, arms: [SPEAR], hand: [HAMMER], drop: [] } });
    t.play(HAMMER);
    expect(t.me.zone('beside')).toEqual([HAMMER]);
    expect(t.me.zone('drop')).toContain(SPEAR);
  });
  test('go when a vanguard comes that they do not name', () => {
    const t = scenario({ me: { V: BAVSARGRA, arms: [SPEAR], hand: [G3], drop: [] }, phase: 'ride' });
    t.ride(G3);
    expect(t.me.zone('beside')).toEqual([]);
    expect(t.me.zone('drop')).toContain(SPEAR);
  });
  test('count among the cards on (VC), and can pay from there', () => {
    const t = scenario({
      me: { V: BAVSARGRA, arms: [SPEAR, SHIELD], FL: ADARLA, FR: KAANKSHATI, damage: 1, deck: [G2] },
    });
    expect(t.me.power('FL')).toBe(18_000);
    t.act('FR').pick(SPEAR);
    expect([t.me.zone('beside'), t.me.zone('soul'), t.me.zone('hand')]).toEqual([[SHIELD], [SPEAR], [G2]]);
    expect(t.me.power('FL')).toBe(13_000);
  });
  test('with Völundr can be called as units, or played as the order of the turn (17.9.3)', () => {
    const t = scenario({ me: { V: LU_BU, hand: [RANDGRIZ, RANDGRIZ] } });
    t.play(RANDGRIZ);
    expect(t.me.zone('beside')).toEqual([RANDGRIZ]);
    expect(t.expect('main').order).toEqual([]);
    expect(t.call(RANDGRIZ, 'BL').me.at('BL')).toBe(RANDGRIZ);
    expect(scenario({ me: { V: G3, hand: [RANDGRIZ] } }).expect('main').order).toEqual([]);
  });
  test('with Völundr make room for a new one, and pass to a vanguard of the same name', () => {
    const replaced = scenario({ me: { V: LU_BU, arms: [RANDGRIZ], hand: [RANDGRIZ], drop: [] } });
    replaced.play(RANDGRIZ);
    expect([replaced.me.zone('beside'), replaced.me.zone('drop')]).toEqual([[RANDGRIZ], [RANDGRIZ]]);
    const ridden = (id: string) =>
      scenario({ phase: 'ride', me: { V: LU_BU, arms: [RANDGRIZ], hand: [id], drop: [] } }).ride(id);
    expect(ridden(LU_BU).me.zone('beside')).toEqual([RANDGRIZ]);
    expect(ridden(G3).me.zone('drop')).toEqual([RANDGRIZ]);
  });
});

describe('a legion', () => {
  test('costs four cards from drop, attacks with both, and comes once', () => {
    const t = scenario({
      me: { V: KNUCKLE, drop: [G1, G1, G1, G3, G1], deck: [SLASH, G1, G1] },
      opp: { V: G3 },
    });
    t.act('V').pick(G1, G1, G1, G3).pick(SLASH);
    expect(t.me.zone('beside')).toEqual([SLASH]);
    expect(t.me.count('drop')).toBe(1);
    expect(t.canAct('V')).toBe(false);
  });
  test('can be formed again by the next unit', () => {
    const t = scenario({
      me: { V: KNUCKLE, drop: Array(8).fill(G1), deck: [SLASH, SLASH], hand: [KNUCKLE] },
      opp: { V: G3 },
    });
    t.act('V').pick(G1, G1, G1, G1).pick(SLASH).endTurn().until('main').endTurn().until('ride');
    expect([t.active, t.me.zone('beside')]).toEqual(['me', [SLASH]]);
    t.ride(KNUCKLE).until('main');
    expect([t.me.zone('beside'), t.canAct('V')]).toEqual([[], true]);
  });
  test('is two units of the front row, which both get what all of them get', () => {
    const t = scenario({ me: { V: DAIKAISER, mate: DAIYUSHA, FL: G2, deck: [FRONT] } });
    t.battle().attack('V', 'V').noGuard();
    expect([t.me.power('V'), ...beside(t)]).toEqual([23_000, 23_000]);
  });
  test('attacks with both, which can each use what they do then, and stands again with both', () => {
    const t = scenario({
      me: { V: DAIKAISER, mate: DAIYUSHA, hand: [G1], soul: [DAICRAWLER], damage: 1 },
      opp: { V: G3, hand: 1 },
    });
    t.battle().attack('V', 'V').yes().pick(DAIKAISER, DAIYUSHA);
    expect(t.attacking).toBe(36_000);
    // Daiyusha: "At the end of the battle this unit attacked, …, [Stand] this unit, and it gets drive -2".
    t.noGuard().yes().pick(G1);
    expect([t.me.rested('V'), t.me.drive()]).toEqual([false, 0]);
    // Daicrawler: "the drive of all of your vanguards becomes 1".
    t.yes();
    expect([t.me.drive(), t.me.zone('bind')]).toEqual([1, [DAICRAWLER]]);
    t.attack('V', 'V');
    expect(t.attacking).toBe(36_000);
  });
  test('is two vanguards, which both get what all of them get', () => {
    const t = scenario({
      me: { V: DAIKAISER, mate: DAIYUSHA, order: [DAIBASE], soul: [KAISERGRADER], energy: 2 },
    });
    t.act(DAIBASE, '2').pick(KAISERGRADER).to('BL');
    expect([t.me.power('V'), ...beside(t), t.me.power('BL')]).toEqual([18_000, 18_000, 13_000]);
  });
});

describe('attached units', () => {
  test('leave the circle, add their power, and come back when the turn ends', () => {
    const t = scenario({ me: { V: SILHOUETTE, FL: DRILL, soul: 2 }, opp: { V: G3, hand: 0 } });
    const alone = t.me.power('V');
    t.battle().yes().pick(G1).pick('FL');
    expect(t.me.at('FL')).toBeNull();
    expect(t.me.zone('beside')).toEqual([DRILL]);
    expect(t.me.power('V')).toBeGreaterThan(alone);
    t.endTurn().to('BR');
    expect(t.me.zone('beside')).toEqual([]);
    expect(t.me.rested('BR')).toBe(true);
  });
  /** "Grand Arms, Silhouette" with a unit on either side of her, both of which she attaches. */
  const attached = (t: ReturnType<typeof scenario>) => t.battle().yes().pick('FL', 'FR');
  test('count for what they have right now, and count once', () => {
    const t = scenario({ me: { V: GRAND_SILHOUETTE, FL: LEFT, FR: RIGHT, soul: [FACTORY, G1] } });
    t.act('V');
    expect((['V', 'FL', 'FR'] as const).map((circle) => t.me.power(circle))).toEqual([
      13_000, 15_000, 15_000,
    ]);
    expect(attached(t).me.power('V')).toBe(43_000);
  });
  test('get what all of the front row gets', () => {
    const t = attached(
      scenario({ me: { V: GRAND_SILHOUETTE, FL: LEFT, FR: RIGHT, soul: [FACTORY], deck: [FRONT] } }),
    );
    t.attack('V', 'V').noGuard();
    expect([t.me.power('V'), ...beside(t)]).toEqual([63_000, 20_000, 20_000]);
  });
  test('are the same units before, meanwhile and afterwards', () => {
    const t = scenario({
      me: { V: GRAND_SILHOUETTE, FL: LEFT, FR: RIGHT, hand: [GRAND_SILHOUETTE] },
      phase: 'ride',
    });
    t.ride(GRAND_SILHOUETTE).until('main');
    const [left, right] = [t.me.uid('FL'), t.me.uid('FR')];
    const power = (uid: number): number => t.match.game.power(uid);
    expect([power(left), power(right)]).toEqual([20_000, 20_000]);
    attached(t);
    expect([power(left), power(right), t.me.power('V')]).toEqual([20_000, 20_000, 63_000]);
    t.attack('V', 'V').until('cards').pick(LEFT).to('FL');
    expect([power(left), t.me.power('V')]).toEqual([20_000, 43_000]);
    t.endTurn().to('FR');
    expect([t.active, power(left), power(right)]).toEqual(['opp', 10_000, 10_000]);
  });
  test('leave locked cards alone when another vanguard comes', () => {
    const t = scenario({
      me: { V: SILHOUETTE, FL: DRILL, FR: G1, BL: G1, BC: G1, BR: G1, hand: [G3], soul: 1 },
    });
    t.battle().yes().pick('FL');
    const { game } = t.match;
    game.placeLocked(game.s.players[0].deck[0]!, 'FL');
    const locked = [t.me.uid('FL'), ...game.lock([t.me.uid('BC')], null)];
    game.place(game.s.players[0].hand[0]!, 0, 'V', 'superiorRide');
    expect(game.lockedOf(0)).toEqual(locked);
    expect(t.me.at('BR')).toBe(DRILL);
  });
  test('whoever makes room for them has a say in it before the turn is over', () => {
    const NUVOREA = 'D-BT06/027';
    const DARK_NIGHT = 'D-BT01/043';
    const t = scenario({
      me: { V: SILHOUETTE, FL: DRILL, BL: NUVOREA, order: [DARK_NIGHT, DARK_NIGHT], soul: 1 },
    });
    t.battle().yes().pick('FL').endTurn().to('BL');
    expect(t.active).toBe('me');
    t.yes().to('BR');
    expect(t.active).toBe('opp');
    expect(t.me.power('BR')).toBe(15_000);
  });
});
