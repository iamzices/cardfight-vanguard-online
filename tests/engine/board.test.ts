/** What units are worth and can do while abilities last. The numbers are sections of the comprehensive rules. */
import { describe, expect, test } from 'vitest';
import { act, cont } from '#engine/abilities.ts';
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
