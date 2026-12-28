import { expect, test } from 'vitest';
import { G2, scenario } from '../../support/scenario.ts';

const GATE = 'DZ-BT07/081';
const [ZALVA, HRAESVELZ] = ['DZ-BT14/003', 'DZ-BT17/011'];

test('Moon Gate calls a Mythisch no greater than the vanguard, once per turn', () => {
  const t = scenario({ me: { V: G2, order: [GATE], energy: 6, deck: [HRAESVELZ, ZALVA] } }).act(GATE);
  expect(t.ids(t.expect('cards').from)).toEqual([ZALVA]);
  t.pick(ZALVA).to('FL');
  expect([t.me.at('FL'), t.me.energy]).toEqual([ZALVA, 3]);
  // It rests until your next stand phase.
  expect(t.expect('main').act).toEqual([]);
});

test('Moon Gate finds up to three Mythisch for a Veissrugr: one to call, the others for the order zone', () => {
  const found = [ZALVA, HRAESVELZ, 'DZ-BT07/009'];
  const t = scenario({ me: { V: 'DZ-BT07/007', order: [GATE], energy: 3, deck: [G2, ...found] } }).act(GATE);
  t.pick(...found)
    .pick(HRAESVELZ)
    .to('FL');
  expect([t.me.at('FL'), t.me.zone('order')]).toEqual([HRAESVELZ, [GATE, ZALVA, found[2]]]);
});

test('Angrbold returns three units with different first names, and suggests none that do not go together', () => {
  const [ROZTNIR, GARZORUMS, HELGVARR] = ['DZ-BT07/009', 'DZ-BT08/008', 'DZ-BT10/009'];
  const me = { V: 'DZ-BT07/007', order: ['DZ-BT14/009'], FL: ROZTNIR };
  const attack = (...drop: string[]) =>
    scenario({ me: { ...me, drop } })
      .battle()
      .attack('V', 'V');
  expect(attack(GARZORUMS, GARZORUMS).asking.kind).toBe('battle');
  const t = attack(GARZORUMS, GARZORUMS, HELGVARR).yes();
  expect(t.expect('cards').suggest).toEqual([]);
  t.pick(GARZORUMS, HELGVARR);
  expect([t.me.at('FL'), t.me.zone('drop')]).toEqual([null, [GARZORUMS]]);
  expect(t.me.zone('deck').slice(-3)).toEqual([ROZTNIR, GARZORUMS, HELGVARR]);
});
