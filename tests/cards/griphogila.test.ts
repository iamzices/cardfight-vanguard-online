import { describe, expect, test } from 'vitest';
import { G1, G3, scenario } from '../support/scenario.ts';

const GRIPHOSID = 'D-BT09/097';
const GRIPHOGILA = 'D-BT09/016';
const [DEMISE, TRANSMOGRIFICATION, END] = ['D-BT08/094', 'D-BT08/095', 'D-BT08/096'] as const;
const OVER = 'D-SD01/010';
const GENERATOR = 'DZ-TD01/005';

describe('Griphosid', () => {
  test('puts a Calamity card into soul as the turn begins, and gets stronger with it', () => {
    const t = scenario({
      me: { V: GRIPHOSID, ride: [DEMISE, TRANSMOGRIFICATION, END, OVER], hand: [GRIPHOGILA] },
      fresh: true,
    });
    t.pick(DEMISE);
    expect(t.me.zone('soul')).toEqual([DEMISE]);
    expect(t.me.power('V')).toBe(8000);
    expect(t.me.at('V')).toBe(GRIPHOSID);
  });

  test('turns into the tree with the third, which brings the crest of its ride deck into play', () => {
    const t = scenario({
      phase: 'ride',
      me: {
        V: GRIPHOSID,
        ride: [END, TRANSMOGRIFICATION, DEMISE, OVER, GENERATOR],
        hand: [GRIPHOGILA],
        deck: 20,
        noCrest: true,
      },
      opp: { V: G3, hand: 0 },
      fresh: true,
    });
    const stay = (): void => {
      if (t.asking.kind === 'ride') t.answer({ kind: 'ride', uid: null });
    };
    for (const calamity of [END, TRANSMOGRIFICATION]) {
      stay();
      t.pick(calamity).endTurn();
      stay();
      t.endTurn();
    }
    expect(t.me.zone('crest')).toEqual([]);
    stay();
    // The last Calamity card is the only one left to choose.
    t.yes().pick(GRIPHOGILA).to('FL').to('FR');
    expect(t.me.at('V')).toBe(GRIPHOGILA);
    expect(t.me.zone('crest')).toEqual([GENERATOR]);
    expect(t.me.zone('ride').toSorted()).toEqual([OVER, DEMISE, TRANSMOGRIFICATION, END].toSorted());
  });
});

describe('Sephirosid', () => {
  const [SEPHIROSID, SEPHIROGILA] = ['DZ-BT07/151', 'DZ-BT07/019'];
  const [NEW, AUSPICIOUS, ORIGIN] = ['DZ-BT07/158', 'DZ-BT07/157', 'DZ-BT07/156'];

  test('gains a grade with every Blessing, and turns into the tree with the third', () => {
    const t = scenario({
      phase: 'ride',
      me: { V: SEPHIROSID, ride: [NEW, AUSPICIOUS, ORIGIN], hand: [SEPHIROGILA], deck: 20 },
      opp: { V: G3, hand: 0 },
      fresh: true,
    });
    const grade = (): number => t.match.game.grade(t.me.uid('V'));
    expect(grade()).toBe(0);
    const stay = (): void => {
      if (t.asking.kind === 'ride') t.answer({ kind: 'ride', uid: null });
    };
    for (const [i, blessing] of [NEW, AUSPICIOUS].entries()) {
      stay();
      t.pick(blessing);
      expect([grade(), t.me.power('V')]).toEqual([i + 1, 8000 + 2000 * i]);
      t.endTurn();
      stay();
      t.endTurn();
    }
    stay();
    t.pick(ORIGIN).pick(SEPHIROGILA);
    expect(t.me.at('V')).toBe(SEPHIROGILA);
  });
});

describe('Griphogila', () => {
  test('stands the unit on a marked circle when it attacks, even with nothing to eat', () => {
    const t = scenario({
      me: { V: GRIPHOGILA, FL: G1, markers: { FL: ['Dragontree'] } },
      opp: { V: G3, hand: 0 },
    });
    expect(t.me.power('V')).toBe(18_000);
    t.battle().attack('FL', 'V').noGuard().attack('V', 'V').yes();
    expect(t.me.rested('FL')).toBe(false);
  });
});
