import { describe, expect, test } from 'vitest';
import { G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const ORGANIC_LULU = 'DZ-BT11/EX26'; // "Organic Lifeform, Lulu", grade 0
const LIFEFORM = 'DZ-BT11/EX18'; // "Alien Mechanical Lifeform, Superbia (Deathdrives)", grade 1
const PASSION = 'DZ-BT11/EX15'; // "Brandished Passion, Superbia (Deathdrives)", grade 2
const SUPERBIA = 'DZ-BT11/EX03'; // "Lone Warrior, Superbia (Deathdrives)"
const LULU = 'DZ-BT11/EX06'; // "Hero of the Future, Lulu"
const BROTHER = 'DZ-BT11/EX04'; // "Brother-in-Arms, Superbia (Deathdrives)"
const VERUM_VITA = 'DZ-BT11/EX08';
const TASK_FORCE = 'DZ-BT11/EX07';
const CLASH = 'DZ-BT11/EX33'; // "Soul-Stirring Clash"
const TS = 'DZ-BT11/EX10'; // "Assault "TS", Dingo"

describe('the ride deck of Superbia', () => {
  const climb = (V: string, ride: string[], setup: SideSetup = {}): Scenario =>
    scenario({ me: { V, ride, hand: 2, ...setup }, phase: 'ride' }).ride(ride[0]!, G1);

  test('takes Lulu back from the soul at grade 1, if Superbia waits at the end of it', () => {
    const t = climb(ORGANIC_LULU, [LIFEFORM, PASSION, SUPERBIA], { deck: [G2] })
      .until('option')
      .yes();
    expect(t.me.zone('hand')).toContain(ORGANIC_LULU);
    expect(t.me.zone('soul')).not.toContain(ORGANIC_LULU);
    expect(t.me.count('soul')).toBe(1);
    const other = climb(ORGANIC_LULU, [LIFEFORM, PASSION, G3]).until('main');
    expect(other.me.zone('soul')).toEqual([ORGANIC_LULU]);
  });

  test('cannot be boosted at grade 1', () => {
    const boosters = (V: string): (number | null)[] =>
      scenario({ me: { V, BC: G1 }, phase: 'battle' })
        .expect('battle')
        .attackers.map(({ booster }) => booster);
    expect(boosters(LIFEFORM)).toEqual([null]);
    expect(boosters(G1)[0]).toBeTypeOf('number');
  });

  test('makes a hero of Lulu at grade 2, from hand or from the field', () => {
    for (const from of ['hand', 'field'] as const) {
      const t = climb(LIFEFORM, [PASSION], {
        deck: [LULU],
        hand: from === 'hand' ? [ORGANIC_LULU, G1] : 1,
        ...(from === 'field' && { FL: ORGANIC_LULU }),
      });
      t.until('option').yes().pick(LULU).until('main');
      expect([t.me.zone('soul').toSorted(), t.me.at('FL')]).toEqual([[LIFEFORM, ORGANIC_LULU], null]);
      expect([t.me.zone('hand').includes(LULU), t.me.zone('order')]).toEqual([true, [CLASH]]);
    }
  });

  test('puts no Soul-Stirring Clash into the order zone if no Lulu is revealed', () => {
    const t = climb(LIFEFORM, [PASSION], { hand: [ORGANIC_LULU, G1], deck: [LULU] });
    t.until('option').yes().pick().until('main');
    expect(t.me.zone('order')).toEqual([]);
  });
});

describe('Lone Warrior, Superbia', () => {
  const ready = (me: SideSetup, opp: SideSetup = {}): Scenario =>
    scenario({ me: { V: SUPERBIA, ...me }, opp: { V: G3, hand: 1, ...opp }, phase: 'battle' });

  test('is stronger in both turns with the hero Lulu in the soul against grade 3', () => {
    expect(ready({ soul: [LULU] }).me.power('V')).toBe(18_000);
    expect(ready({ soul: [ORGANIC_LULU] }).me.power('V')).toBe(13_000);
    expect(ready({ soul: [LULU] }, { V: G2 }).me.power('V')).toBe(13_000);
    expect(scenario({ active: 'opp', me: { V: SUPERBIA, soul: [LULU] } }).me.power('V')).toBe(18_000);
  });

  test('takes Lulu in for a third drive check, and pays for a column to stand again', () => {
    const t = ready({ BC: LULU, FL: PASSION, BL: TS, FR: G2, damage: 1, rested: ['FL', 'BL', 'FR'] });
    t.attack('V', 'V').yes().yes().to('FL');
    // The opponent's vanguard is grade 3, and Lulu is in the soul now.
    expect([t.attacking, t.me.drive(), t.me.at('BC')]).toEqual([23_000, 3, null]);
    expect([t.me.rested('FL'), t.me.rested('BL')]).toEqual([false, false]);
    expect([t.me.faceUpDamage, t.me.rested('FR')]).toEqual([0, true]);
  });

  test('may do either of them alone', () => {
    const first = ready({ BC: LULU, FL: PASSION, damage: 1, rested: ['FL'] })
      .attack('V', 'V')
      .yes()
      .no();
    expect([first.attacking, first.me.drive(), first.me.rested('FL')]).toEqual([23_000, 3, true]);
    const second = ready({ BC: LULU, FL: PASSION, damage: 1, rested: ['FL'] })
      .attack('V', 'V')
      .no()
      .yes();
    expect([second.to('FL').attacking, second.me.drive()]).toEqual([13_000, 2]);
    expect(second.me.rested('FL')).toBe(false);
  });
});

describe('Brother-in-Arms, Superbia', () => {
  test('draws, and strengthens the front row against grade 3, for a Counter-Blast', () => {
    const attack = (me: SideSetup, opp: SideSetup = {}): Scenario =>
      scenario({
        me: { V: SUPERBIA, FL: BROTHER, FR: G2, damage: 1, order: [CLASH], ...me },
        opp: { V: G3, hand: 1, ...opp },
        phase: 'battle',
      }).attack('FL', 'V');
    const t = attack({}).yes();
    expect([t.me.count('hand'), t.attacking, t.me.power('FR')]).toEqual([1, 15_000, 15_000]);
    const early = attack({}, { V: G2 }).yes();
    expect([early.me.count('hand'), early.attacking]).toEqual([1, 10_000]);
    // Either token will do, but there has to be one.
    expect(attack({ order: ['DZ-BT11/EX32'] }).asking.kind).toBe('option');
    expect(attack({ order: [] }).asking.kind).toBe('guard');
  });

  test('does the same as the mate of a legion, and for both vanguards', () => {
    const t = scenario({
      me: { V: 'DZ-BT11/EX02', mate: BROTHER, FL: G2, damage: 1, order: [CLASH] },
      opp: { V: G3, hand: 1 },
      phase: 'battle',
    });
    t.attack('V', 'V').yes();
    expect([t.attacking, t.me.power('V'), t.me.power('FL')]).toEqual([33_000, 18_000, 15_000]);
  });
});

describe('Hero of the Future, Lulu', () => {
  test('finds Allied Task Force when she is discarded in your turn', () => {
    const ride = { me: { V: PASSION, ride: [SUPERBIA], hand: [LULU, G1], deck: [TASK_FORCE], damage: 1 } };
    const t = scenario({ ...ride, phase: 'ride' })
      .ride(SUPERBIA, LULU)
      .yes()
      .pick(TASK_FORCE);
    expect([t.me.zone('hand'), t.me.faceUpDamage]).toEqual([[G1, TASK_FORCE], 0]);
  });

  test('strengthens a rear-guard, and stands again if that is a Superbia in her column', () => {
    const t = scenario({ me: { V: SUPERBIA, FL: BROTHER, BL: LULU, FR: BROTHER } });
    t.act('BL').pick('FL');
    expect([t.me.power('FL'), t.me.rested('BL'), t.canAct('BL')]).toEqual([15_000, false, false]);
    const other = scenario({ me: { V: SUPERBIA, FL: BROTHER, BL: LULU, FR: BROTHER } });
    other.act('BL').pick('FR');
    expect([other.me.power('FR'), other.me.rested('BL')]).toEqual([15_000, true]);
    expect(scenario({ me: { V: G3, FL: BROTHER, BL: LULU } }).canAct('BL')).toBe(false);
  });
});

describe('Soul-Stirring Clash', () => {
  const clash = (me: SideSetup = {}, opp: SideSetup = {}): Scenario =>
    scenario({
      me: { V: SUPERBIA, BL: LULU, order: [CLASH], soul: 1, ...me },
      opp: { V: G3, FL: G2, FR: G2, hand: 1, ...opp },
    });

  test('makes Superbia battle a front row rear-guard as well, which cannot intercept', () => {
    const t = clash({ BL: undefined });
    t.battle().yes().pick('FL');
    expect([t.me.count('soul'), t.opp.has('FL', 'cannotIntercept')]).toEqual([0, true]);
    t.attack('V', 'V');
    expect(t.expect('guard').targets.map(({ uid }) => uid)).toEqual([t.opp.uid('V'), t.opp.uid('FL')]);
    t.noGuard().until('battle', 'main');
    expect([t.opp.at('FL'), t.opp.count('damage')]).toEqual([null, 1]);
  });

  test('chooses two of them after Lulu has helped against grade 3', () => {
    const t = clash().act('BL').battle().yes().attack('V', 'V').no();
    expect(t.expect('guard').targets).toHaveLength(3);
    const early = clash({}, { V: G2 }).act('BL').battle().yes();
    expect(early.pick('FL').attack('V', 'V').no().expect('guard').targets).toHaveLength(2);
  });

  test('does nothing for a vanguard without Superbia in its name', () => {
    expect(clash({ V: G3 }).battle().asking.kind).toBe('battle');
    // The mate of a legion has the name, but not the grade.
    expect(clash({ V: 'DZ-BT11/EX02', mate: BROTHER }).battle().asking.kind).toBe('battle');
  });

  test('calls Lulu back from the drop zone for Energy', () => {
    const t = clash({ BL: undefined, drop: [LULU], energy: 3 });
    t.act(CLASH).to('BC');
    expect([t.me.at('BC'), t.me.energy]).toEqual([LULU, 0]);
  });
});

describe('True Life, Verum Vita', () => {
  /** What becomes of an attack on the vanguard with this card on top of the deck. */
  const attacked = (top: string, me: SideSetup = {}): Scenario =>
    scenario({
      active: 'opp',
      phase: 'battle',
      me: { V: SUPERBIA, damage: 5, drop: [VERUM_VITA], deck: [top, G1, G2], ...me },
      opp: { V: G3, FL: G3, BL: G1, hand: 1 },
    })
      .attack('V', 'V')
      .until('option', 'main', 'ride', 'battle');

  test('is ridden from the drop zone before the sixth damage would lose the match', () => {
    const t = attacked(G1).yes().until('battle');
    expect([t.me.at('V'), t.me.count('damage'), t.match.winner]).toEqual([VERUM_VITA, 6, null]);
    t.attack('FL', 'V').until('battle', 'main');
    expect(t.match.winner).toBe(1);
  });

  test('stays there for a heal trigger, for four damage, or for a vanguard of another kind', () => {
    expect(attacked('DZ-BT11/EX31').match.winner).toBeNull();
    expect(attacked(G1, { damage: 4 }).me.at('V')).toBe(SUPERBIA);
    expect(attacked(G1, { V: G3 }).match.winner).toBe(1);
    expect(attacked(G1, { V: BROTHER }).match.winner).toBe(1);
  });

  test('retires all rear-guards of both players when it attacks with six damage', () => {
    const t = attacked(G1, { FL: G2, BL: G1, deck: [G1, G2, G1] })
      .yes()
      .until('battle');
    t.endTurn().until('main').battle().attack('V', 'V').yes();
    const left = (['FL', 'BL'] as const).flatMap((at) => [t.me.at(at), t.opp.at(at)]);
    expect([left, t.attacking]).toEqual([[null, null, null, null], 13_000]);
    const early = scenario({ me: { V: VERUM_VITA, damage: 5 }, opp: { hand: 1 }, phase: 'battle' });
    expect(early.attack('V', 'V').asking.kind).toBe('guard');
  });
});
