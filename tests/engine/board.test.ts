/** What units are worth and can do while abilities last. The numbers are sections of the comprehensive rules. */
import { describe, expect, test } from 'vitest';
import { act, auto, cont, when } from '#engine/abilities.ts';
import type { Cont } from '#engine/board.ts';
import { counterBlast, soulBlast } from '#engine/costs.ts';
import { card } from '../support/card.ts';
import { G1, G2, scenario } from '../support/scenario.ts';

describe('continuous abilities', () => {
  test('[CONT] abilities can be taken away by a [CONT] ability, whichever comes first', () => {
    const strong = card([cont('RC', (c) => c.give(c.self, { power: 5000 }))]);
    const hush = card([cont('RC', (c) => c.flag(c.rears({ other: true }), 'noCont'))]);
    expect(scenario({ me: { FL: strong, FR: hush } }).me.power('FL')).toBe(10_000);
    expect(scenario({ me: { FL: hush, FR: strong } }).me.power('FR')).toBe(10_000);
  });
  test('continuous abilities do not depend on their order (11.11.3)', () => {
    // The first card reads what the second one changes.
    const reader = card([
      cont('RC', (c) => c.rears({ grade: 1 }).length >= 2 && c.give(c.self, { power: 5000 })),
    ]);
    const lowering = card([cont('RC', (c) => c.give(c.rears({ other: true }), { grade: -1 }))], { grade: 1 });
    const t = scenario({ me: { FL: reader, FR: lowering } });
    expect(t.me.power('FL')).toBe(15_000);
  });
  test('continuous abilities can build on each other in a row, whichever comes first (11.11.3)', () => {
    /** Gets [Power] +5000, always or if a unit has the [Power] that it waits for. */
    const rising = (power: number, awaited?: number): string => {
      const comes = (c: Cont): boolean => c.rears({ where: (uid) => c.power(uid) === awaited }).length > 0;
      return card([cont('RC', (c) => (!awaited || comes(c)) && c.give(c.self, { power: 5000 }))], { power });
    };
    const row = [rising(1000), rising(5000, 6000), rising(9000, 10_000), rising(13_000, 14_000)];
    const powers = ([FL, FR, BL, BR]: string[]): number[] => {
      const { me } = scenario({ me: { FL: FL!, FR: FR!, BL: BL!, BR: BR! } });
      return (['FL', 'FR', 'BL', 'BR'] as const).map((circle) => me.power(circle));
    };
    expect(powers(row)).toEqual([6000, 10_000, 14_000, 18_000]);
    expect(powers(row.toReversed())).toEqual([18_000, 14_000, 10_000, 6000]);
  });
  test('continuous abilities that undo each other do not go on forever', () => {
    const wavering = card([cont('RC', (c) => c.power(c.self) < 15_000 && c.give(c.self, { power: 5000 }))]);
    expect([10_000, 15_000]).toContain(scenario({ me: { FL: wavering } }).me.power('FL'));
  });
  test('a unit that has lost its original abilities keeps what it gets from others', () => {
    const plain = card([
      cont('RC', (c) => c.give(c.self, { power: 1000 })),
      act('RC', {}, (c) => void c.draw(1)),
      auto(when.attacks('RC'), (c) => void c.draw(1)),
    ]);
    const lead = card({
      abilities: [
        cont('RC', (c) => {
          c.flag(c.rears({ other: true }), 'noOriginal');
          c.grant(c.rears({ other: true }), 'fierce');
        }),
      ],
      grants: { fierce: cont('RC', (c) => c.give(c.self, { power: 5000 })) },
    });
    const t = scenario({ me: { FL: plain }, opp: { hand: 0 } });
    expect([t.me.power('FL'), t.canAct('FL')]).toEqual([11_000, true]);
    const tamed = scenario({ me: { FL: plain, FR: lead }, opp: { hand: 0 } });
    expect([tamed.me.power('FL'), tamed.canAct('FL')]).toEqual([15_000, false]);
    expect(tamed.battle().attack('FL', 'V').until('battle').me.count('hand')).toBe(0);
  });
  test('a unit that nothing else can affect still gets what it gives itself', () => {
    const own = card([
      cont('RC', (c) => c.flag(c.self, 'unaffected')),
      act('RC', {}, (c) => void c.give(c.self, { power: 5000 }, 'turn')),
    ]);
    const helper = card([
      act('RC', {}, (c) => void c.give(c.rears({ other: true }), { power: 1000 }, 'turn')),
    ]);
    const t = scenario({ me: { FL: own, FR: helper } })
      .act('FL')
      .act('FR');
    expect(t.me.power('FL')).toBe(15_000);
  });
  test('the [ACT] abilities of a unit can be paid for in another way if something says so', () => {
    const drawing = card([act('RC', { cost: [counterBlast(1)] }, (c) => void c.draw(1))]);
    const generous = card([cont('RC', (c) => c.payActsWith(c.rears({ other: true }), [soulBlast(1)]))]);
    const t = scenario({ me: { FL: drawing, FR: generous, damage: 1, soul: 1 } });
    t.act('FL').choose('Soul-Blast');
    expect([t.me.faceUpDamage, t.me.count('soul'), t.me.count('hand')]).toEqual([1, 0, 1]);
    // What is left is the only way, so nobody is asked.
    t.act('FL');
    expect([t.me.faceUpDamage, t.me.count('hand'), t.canAct('FL')]).toEqual([0, 2, false]);
  });
  test('a continuous ability can give units others, which last as long as it does', () => {
    const lead = card({
      abilities: [cont('RC', (c) => c.myTurn && c.grant(c.rears({ other: true }), 'fierce'))],
      grants: { fierce: cont('RC', (c) => c.give(c.self, { power: 5000 })) },
    });
    const calm = card([cont('RC', (c) => c.flag(c.self, 'noCont'))]);
    const t = scenario({ me: { FL: lead, FR: G2, BL: calm } });
    expect([t.me.power('FL'), t.me.power('FR'), t.me.power('BL')]).toEqual([10_000, 15_000, 10_000]);
    t.endTurn().until('ride');
    expect(t.me.power('FR')).toBe(10_000);
  });
  test('a continuous ability notices the next phase and the next turn at once', () => {
    const fierce = card([
      cont('RC', (c) => c.phase === 'battle' && c.give(c.self, { power: 5000 })),
      cont('RC', (c) => !c.myTurn && c.give(c.self, { power: 1000 })),
    ]);
    const t = scenario({ me: { FL: fierce }, opp: { hand: 1 } });
    expect(t.me.power('FL')).toBe(10_000);
    t.battle();
    expect([t.asking.kind, t.me.power('FL')]).toEqual(['battle', 15_000]);
    t.endTurn().until('ride');
    expect(t.me.power('FL')).toBe(11_000);
  });
  test('a continuous ability notices what happened this turn at once', () => {
    const joyful = card([
      cont('RC', (c) => {
        if (c.past('placed', (e) => e.side === c.me && e.from === 'hand').length)
          c.give(c.self, { power: 5000 });
      }),
    ]);
    const t = scenario({ me: { FL: joyful, hand: [G1] } });
    const before = t.me.power('FL');
    t.call(G1, 'FR');
    expect(t.me.power('FL')).toBe(before + 5000);
  });
});

describe('power, drive and critical', () => {
  test('“becomes N” wins over every bonus (11.11.1.9)', () => {
    const fixed = card([
      cont('RC', (c) => c.set(c.self, { critical: 2 })),
      cont('RC', (c) => c.give(c.self, { critical: 1 })),
    ]);
    expect(scenario({ me: { FL: fixed } }).me.critical('FL')).toBe(2);
  });
  test('original grade and drive can be others as well, and “Triple Drive” is never less than three', () => {
    const teacher = card([
      cont('RC', (c) => c.original(c.vg, { grade: 3, power: 13_000, critical: 1, drive: 2 })),
    ]);
    const t = scenario({ me: { V: G2, FL: teacher } });
    const uid = t.me.uid('V');
    const { game } = t.match;
    expect([game.grade(uid), t.me.power('V'), t.me.drive()]).toEqual([3, 13_000, 2]);
    game.modify({ on: [uid], give: { power: 5000, drive: -1 } }, 'turn', 0);
    expect([t.me.power('V'), t.me.drive()]).toEqual([18_000, 1]);
    game.modify({ on: [uid], flags: ['tripleDrive'] }, 'turn', 0);
    expect(t.me.drive()).toBe(2);
  });
  test('a later “original value” replaces an earlier one, and bonuses still add to it', () => {
    const sharpen = card([
      act('RC', {}, (c) => {
        c.original(c.vg, { critical: 2 }, 'turn');
        c.give(c.vg, { power: 1000 }, 'turn');
      }),
    ]);
    const t = scenario({ me: { FL: sharpen } });
    t.act('FL').act('FL');
    expect([t.me.critical('V'), t.me.power('V')]).toEqual([2, 15_000]);
  });
  test('power can drop below zero, and then a boost makes an attack weaker (11.11.1.7, 11.11.1.8)', () => {
    const drained = card([act('RC', { limit: 'turn' }, (c) => c.give(c.self, { power: -10_000 }, 'turn'))], {
      grade: 1,
      power: 8000,
      boost: true,
    });
    const t = scenario({ me: { BC: drained }, opp: { hand: 1 } });
    t.act('BC').battle().attack('V', 'V', true).expect('guard');
    expect([t.me.power('BC'), t.match.game.attackPower()]).toEqual([-2000, 11_000]);
    expect(t.match.view(1).battle!.attack).toBe(11_000);
  });
  test('drive and critical of 0 or less do nothing, but further changes count from there (10.6.1.2.2, 10.7.1.4.1)', () => {
    const tired = card(
      [
        act('VC', {}, (c) => c.give(c.self, { drive: -3, critical: -2 }, 'turn')),
        // "Increase or decrease its drive to 1".
        act('VC', {}, (c) => c.give(c.self, { drive: 1 - c.drive(c.self) }, 'turn')),
        act('VC', {}, (c) => c.give(c.self, { critical: 1 }, 'turn')),
      ],
      { grade: 3, drive: 2, power: 13_000 },
    );
    const t = scenario({ me: { V: tired }, opp: { hand: 0 } });
    t.act('V', '1');
    expect([t.me.drive(), t.me.critical('V')]).toEqual([-1, -1]);
    t.act('V', '3').battle().attack('V', 'V');
    expect([t.me.count('hand'), t.opp.count('damage')]).toEqual([0, 0]);
    const again = scenario({ me: { V: tired }, opp: { hand: 0 } });
    again.act('V', '1').act('V', '2').battle().attack('V', 'V');
    expect(again.me.count('hand')).toBe(1);
  });
});
