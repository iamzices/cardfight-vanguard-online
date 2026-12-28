import { expect, test } from 'vitest';
import { G1, G3, scenario } from '../../support/scenario.ts';

const GRANFIA = 'D-BT09/013';
const PLANT = 'DZ-BT06/T01';
const ROSE = 'D-BT09/T01';

test('all plants take root in one rose, and feed another attack', () => {
  const t = scenario({
    me: { V: GRANFIA, FL: PLANT, FR: G1, BR: PLANT, soul: 1 },
    opp: { V: G3, hand: 0 },
  });
  t.act('V');
  expect([t.me.at('FL'), t.me.at('BR'), t.me.at('BC')]).toEqual([null, null, ROSE]);
  expect(t.me.zone('gauge')).toEqual([PLANT, PLANT]);
  expect(t.me.power('BC')).toBe(15_000);
  t.battle().attack('FR', 'V').noGuard().attack('V', 'V').noGuard();
  t.yes().pick(ROSE, PLANT, PLANT);
  expect(t.me.rested('FR')).toBe(false);
  expect(t.me.power('FR')).toBe(8000 + 15_000);
});
