import { expect, test } from 'vitest';
import { G3, scenario } from '../../support/scenario.ts';

const ZORGA = 'DZ-BT13/008';
const BODY = 'DZ-BT13/T02';
const [WRING, DOG] = ['DZ-BT13/039', 'DZ-BT13/086'] as const;

test('two beasts with different names go under one body', () => {
  const t = scenario({
    me: { V: ZORGA, FL: BODY, FR: WRING, BR: DOG, damage: 1 },
    opp: { V: G3, hand: 0 },
  });
  t.battle().attack('V', 'V').yes().pick('FR', 'BR');
  expect([t.me.at('FL'), t.me.at('FR'), t.me.at('BR')]).toEqual([BODY, null, null]);
});
