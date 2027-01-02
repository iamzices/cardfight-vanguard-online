import { describe, expect, test } from 'vitest';
import { G1, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const KYOYA = 'DZ-TB03/016';
const WICKED_LORD_DRAGON_SWORD = 'DZ-TB03/038';
/** Lets Azi Dahaka attack from the back row center. */
const SAVIOR = 'DZ-TB01/017';
const AZI_DAHAKA = 'DZ-TB01/043';
/** Has [Double Attack] as a rear-guard. */
const GOJINMARU = 'DZ-TB01/036';

describe('Wicked Lord Dragon Sword, Aqulta Gwaneff', () => {
  const attack = (me: SideSetup): Scenario =>
    scenario({ me: { V: KYOYA, FR: G1, damage: 2, ...me }, opp: { V: G1 } })
      .battle()
      .attack('FL', 'V')
      .until('battle');

  test('keeps the front row from standing by [Double Attack], and from paying for it', () => {
    const t = attack({ FL: GOJINMARU, arms: [WICKED_LORD_DRAGON_SWORD] });
    expect([t.me.rested('FL'), t.me.faceUpDamage]).toEqual([true, 2]);
    const unarmed = attack({ FL: GOJINMARU });
    expect([unarmed.me.rested('FL'), unarmed.me.faceUpDamage]).toEqual([false, 1]);
  });

  test('lets the vanguard stand once if Azi Dahaka has attacked from the back row center', () => {
    const me = { V: SAVIOR, BC: AZI_DAHAKA, arms: [WICKED_LORD_DRAGON_SWORD], damage: 1 };
    const t = scenario({ me }).battle().attack('BC', 'V').until('battle').attack('V', 'V').yes();
    expect([t.me.rested('V'), t.me.drive(), t.me.faceUpDamage]).toEqual([false, 1, 0]);
    const alone = scenario({ me }).battle().attack('V', 'V').until('battle');
    expect(alone.me.rested('V')).toBe(true);
  });

  test('gives the vanguard [Power] on its turn', () => {
    const t = scenario({ me: { V: KYOYA, arms: [WICKED_LORD_DRAGON_SWORD] } });
    expect(t.me.power('V')).toBe(23_000);
    expect(t.endTurn().until('ride').me.power('V')).toBe(13_000);
  });
});
