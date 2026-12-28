import { expect, test } from 'vitest';
import { G1, G2, G3, scenario } from '../../support/scenario.ts';

const PATH_OF_LIGHT = 'D-BT05/010';
const BLOOMS_IN_THE_DARK = 'D-BT05/011';
const EPEE_DE_JUSTICE = 'D-BT11/FFR10';

test('Epee De Justice counts as the Thegrea beneath it for the one that is ridden over it', () => {
  const attack = (beneath: string, over: string) => {
    const deck = [G1, G1, over, G1, G1, G1];
    const t = scenario({
      phase: 'ride',
      me: { V: beneath, FL: G2, hand: [EPEE_DE_JUSTICE, G1], deck, damage: 1 },
      opp: { V: G3, hand: 0 },
    });
    t.ride(EPEE_DE_JUSTICE).pick(over).until('main').act('V').pick(G1).pick(over);
    t.battle().attack('FL', 'V').until('battle').attack('V', 'V').until('option').yes().pick(G1);
    return [t.me.rested('V'), t.me.rested('FL')];
  };
  expect(attack(PATH_OF_LIGHT, BLOOMS_IN_THE_DARK)).toEqual([false, true]);
  expect(attack(BLOOMS_IN_THE_DARK, PATH_OF_LIGHT)).toEqual([true, false]);
});
