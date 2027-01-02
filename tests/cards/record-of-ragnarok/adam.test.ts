import { describe, expect, test } from 'vitest';
import { G1, G2, G3, scenario } from '../../support/scenario.ts';

const ADAM = 'D-TB02/005';
const GREATEST_HEART = 'D-TB02/015';
const REGINLEIF = 'D-TB02/018';
const INSTINCTIVE = 'D-TB02/045';
const EVE = 'D-TB02/060';
const CAIN = 'D-TB02/061';
const ABEL = 'D-TB02/062';
const PRODIGIOUS = 'D-TTD02/006';
const DEVOTED = 'D-TTD02/009';
const BRUNHILDE = 'D-TB02/001';
const LU_BU = 'D-TB02/004';
/** Heavy Artillery of Dust Storm, Eugene, who chooses an opposing rear-guard and retires it. */
const EUGENE = 'D-BT01/002';

describe('Father of All Mankind, Adam', () => {
  test('gives all of his rear-guards power', () => {
    const t = scenario({ me: { V: ADAM, FL: G2, BC: G1, damage: 2 } });
    t.act('V');
    expect([t.me.power('FL'), t.me.power('BC'), t.me.power('V')]).toEqual([15_000, 13_000, 13_000]);
    expect(t.canAct('V')).toBe(false);
  });

  test('attacks with more power the more rear-guards he has', () => {
    const attacking = (rears: object) =>
      scenario({ me: { V: ADAM, ...rears }, opp: { hand: 1 } })
        .battle()
        .attack('V', 'V').attacking;
    expect(attacking({ FL: G2 })).toBe(13_000);
    expect(attacking({ FL: G2, FR: G2 })).toBe(18_000);
    expect(attacking({ FL: G2, FR: G2, BL: G1, BR: G1 })).toBe(23_000);
  });
});

describe('Seventh Valkyrie Sister, Reginleif', () => {
  test('draws a card as the Arms of Adam', () => {
    const t = scenario({ me: { V: ADAM, hand: [REGINLEIF], soul: 2 } });
    t.play(REGINLEIF).act(REGINLEIF);
    expect([t.me.count('hand'), t.me.count('soul')]).toEqual([1, 0]);
    expect(t.canAct(REGINLEIF)).toBe(false);
  });

  test('brings the power of Adam up to that of the attacker until the end of the turn', () => {
    const t = scenario({
      active: 'opp',
      phase: 'battle',
      me: { V: ADAM, arms: [REGINLEIF], hand: [REGINLEIF, G1], damage: 1 },
      opp: { V: G3, BC: G1, FL: G2 },
    });
    t.attack('V', 'V', true).yes();
    expect([t.attacking, t.defending]).toEqual([21_000, 21_000]);
    expect(t.me.zone('bind')).toEqual([REGINLEIF]);
    t.noGuard().until('battle').attack('FL', 'V');
    expect([t.attacking, t.defending]).toEqual([10_000, 21_000]);
  });

  test('brings it down as well, to that of a weaker attacker', () => {
    const t = scenario({
      active: 'opp',
      phase: 'battle',
      me: { V: ADAM, arms: [REGINLEIF], hand: [REGINLEIF, G1], damage: 1 },
      opp: { V: G3, FL: G1 },
    });
    t.attack('FL', 'V').yes();
    expect([t.attacking, t.defending]).toEqual([8000, 8000]);
  });

  test('does not see the attack on a rear-guard', () => {
    const t = scenario({
      active: 'opp',
      phase: 'battle',
      me: { V: ADAM, FL: G2, arms: [REGINLEIF], hand: [REGINLEIF, G1], damage: 1 },
    });
    t.attack('V', 'FL');
    expect(t.asking.kind).toBe('guard');
  });
});

describe('Man with the Greatest Heart, Adam', () => {
  test('is stronger when he attacks for Adam or a Valkyrie', () => {
    const attacking = (V: string) =>
      scenario({ me: { V, FL: GREATEST_HEART }, opp: { hand: 1 } })
        .battle()
        .attack('FL', 'V').attacking;
    expect([attacking(ADAM), attacking(BRUNHILDE), attacking(LU_BU)]).toEqual([15_000, 15_000, 10_000]);
  });

  test('cannot be chosen by the effects of an opponent of grade 3', () => {
    const choices = (V: string) => {
      const t = scenario({
        active: 'opp',
        me: { V, FL: GREATEST_HEART, FR: G2, BC: G1 },
        opp: { V: EUGENE, FL: G1, FR: G1 },
      });
      t.act('V');
      return t.ids(t.expect('cards').from);
    };
    expect(choices(LU_BU)).toEqual([G2, G1]);
    expect(choices(G3)).toEqual([GREATEST_HEART, G2, G1]);
  });
});

test('Instinctive Stance, Adam brings Eve from the deck', () => {
  const t = scenario({
    phase: 'ride',
    me: { V: INSTINCTIVE, ride: [ADAM], hand: 1, deck: [G1, ABEL, EVE] },
  });
  t.ride(ADAM);
  expect(t.ids(t.expect('cards').from)).toEqual([EVE]);
  t.pick(EVE).to('BC');
  expect(t.me.at('BC')).toBe(EVE);
});

describe('the family of Adam', () => {
  test('Eve gives her own power to an Adam, and soul-charges', () => {
    const t = scenario({ me: { V: ADAM, BC: EVE, FL: GREATEST_HEART, FR: EVE, damage: 2 } });
    expect(t.canAct('FR')).toBe(false);
    t.act('V').act('BC');
    expect(t.expect('cards').from).toHaveLength(2);
    t.pick('V');
    // She had got +5,000 from him before.
    expect([t.me.power('V'), t.me.power('BC')]).toEqual([13_000 + 13_000, 13_000]);
    expect([t.me.count('soul'), t.me.rested('BC')]).toEqual([1, true]);
  });

  test('Cain goes into soul for the power of an Adam', () => {
    const t = scenario({ me: { V: ADAM, BC: CAIN } });
    t.act('BC');
    expect([t.me.power('V'), t.me.zone('soul')]).toEqual([18_000, [CAIN]]);
  });

  test('Abel draws and calls a card if Adam and Eve are both there', () => {
    const called = (me: object) =>
      scenario({ me: { V: ADAM, hand: [ABEL, G2], damage: 1, deck: [G1], ...me } }).call(ABEL, 'BL');
    const t = called({ FR: EVE }).yes();
    expect(t.ids(t.expect('cards').from)).toEqual([G2, G1]);
    t.pick(G2).to('FL');
    expect([t.me.at('FL'), t.me.zone('hand')]).toEqual([G2, [G1]]);
    // An Adam on (RC) is as good as one on (VC), but both of them have to be there.
    expect(called({ V: LU_BU, FR: EVE, FL: GREATEST_HEART }).asking.kind).toBe('option');
    expect(called({ V: LU_BU, FR: EVE }).asking.kind).toBe('main');
    expect(called({}).asking.kind).toBe('main');
  });

  test('Prodigious Love, Adam guards with more shield for a Man or a Valkyrie', () => {
    const guarded = (V: string) =>
      scenario({ active: 'opp', phase: 'battle', me: { V, hand: [PRODIGIOUS, G3] } })
        .attack('V', 'V')
        .guard(PRODIGIOUS).defending;
    expect([guarded(ADAM), guarded(BRUNHILDE), guarded(G3)]).toEqual([23_000, 23_000, 18_000]);
  });

  test('Devoting Herself, Reginleif returns the Adam that she boosted to hand', () => {
    const boosted = () =>
      scenario({ me: { V: ADAM, FL: GREATEST_HEART, BL: DEVOTED, damage: 1 }, opp: { hand: 1 } })
        .battle()
        .attack('FL', 'V', true);
    const t = boosted().until('option').yes().until('guard');
    expect([t.attacking, t.me.power('BL')]).toEqual([15_000 + 13_000, 13_000]);
    t.noGuard().until('battle');
    expect([t.me.at('FL'), t.me.zone('hand')]).toEqual([null, [GREATEST_HEART]]);
    const declined = boosted().until('option').no().noGuard().until('battle');
    expect(declined.me.at('FL')).toBe(GREATEST_HEART);
  });
});
