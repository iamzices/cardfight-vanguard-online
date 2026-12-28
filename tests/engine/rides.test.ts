/** Rides that draw a card and strengthen the front row, and the names that decide it. */
import { describe, expect, test } from 'vitest';
import { act, cont } from '#engine/abilities.ts';
import { card } from '../support/card.ts';
import { scenario } from '../support/scenario.ts';

describe('persona ride (6.3.8)', () => {
  const HERO = 'D-SD01/001';
  test('only happens when riding normally from hand', () => {
    const again = card([act('RC', {}, (c) => c.ride(c.hand()[0]!))]);
    const t = scenario({ me: { V: HERO, FL: again, hand: [HERO] } });
    t.act('FL');
    expect(t.me.at('V')).toBe(HERO);
    expect(t.me.count('hand')).toBe(0);
    expect(t.me.power('V')).toBe(13_000);
  });
  test('compares the names both cards have on the vanguard circle, where the new one is placed first (6.3.3.4)', () => {
    const posing = card([cont('VC', (c) => c.alsoNamed(c.self, 'Chakrabarthi Divine Dragon, Nirvana'))], {
      grade: 3,
      persona: true,
      drive: 2,
    });
    for (const [from, to] of [
      [HERO, posing],
      [posing, HERO],
    ] as const) {
      const t = scenario({ phase: 'ride', me: { V: from, hand: [to] } });
      t.ride(to);
      expect([t.me.count('hand'), t.me.power('V')]).toEqual([
        1,
        t.match.game.def(t.me.uid('V')).power + 10_000,
      ]);
    }
  });
  test('a name for “when this card would be rode upon” belongs to the card underneath only', () => {
    const modest = card(
      [cont('VC', (c) => c.vg === c.self && c.alsoNamed(c.self, 'Chakrabarthi Divine Dragon, Nirvana'))],
      { grade: 3, persona: true },
    );
    const draws = (V: string, to: string) =>
      scenario({ phase: 'ride', me: { V, hand: [to] } })
        .ride(to)
        .me.count('hand');
    expect([draws(modest, HERO), draws(HERO, modest)]).toEqual([1, 0]);
  });
});
