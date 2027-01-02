import { describe, expect, test } from 'vitest';
import { decide } from '#ai';
import { LEVELS } from '#ai/level.ts';
import { G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const GAUGE_ZONE = 'D-PR/1241';
const TASUKU = 'DZ-TB01/002';
const JACKKNIFE = 'DZ-TB01/005';
/** Lets a rear-guard with "Jackknife" in its card name attack again, for two gauges. */
const DRAGONIC_PUNISHER = 'DZ-TB01/055';
const ROUGA = 'DZ-TB03/001';
const AXE = 'DZ-TB03/088';
/** Gives an attacking Rouga an original [Critical] of 2, from soul. */
const CERBERUS_A = 'DZ-TB03/002';
const DRILL_BUNKER = 'DZ-TB03/051';
const SLOW_PAIN_FALL = 'DZ-TB03/073';
const DISTORTION_PUNISHER = 'DZ-TB03/074';
const NIGHTMARE_DESPAIR = 'DZ-TB03/075';
/** A <Black Dragon>, and a <Death>. */
const BLOODY_MOON = 'DZ-TB03/065';
const DEATH = 'DZ-TB03/034';
/** Has an original [Power] of 410 without its ability. */
const PROVINCE_BARON = 'DZ-TB03/024';

describe('an Impact order', () => {
  const me: SideSetup = {
    V: TASUKU,
    FL: JACKKNIFE,
    hand: [DRAGONIC_PUNISHER, DRAGONIC_PUNISHER],
    gauges: { gauge: [G1, G1, G2, G2] },
    crest: [GAUGE_ZONE],
    damage: 2,
  };
  /** At the end of a turn in which its rear-guard has attacked. */
  const atTheEnd = (setup = me, opp: SideSetup = {}): Scenario =>
    scenario({ me: setup, opp: { V: G3, hand: [G1, G2], ...opp } })
      .battle()
      .attack('FL', 'V')
      .until('battle')
      .endTurn();

  test('cannot be played, but lets a unit attack at the end of the turn', () => {
    expect(scenario({ me }).expect('main').order).toEqual([]);
    const t = atTheEnd();
    const before = t.opp.count('damage');
    t.yes().pick(G1, G1).until('guard');
    expect([t.attacking, t.match.game.s.phase, t.me.at('FL')]).toEqual([15_000, 'end', JACKKNIFE]);
    t.noGuard();
    expect([t.opp.count('damage'), t.active]).toEqual([before + 1, 'opp']);
    expect(t.me.zone('drop').sort()).toEqual([DRAGONIC_PUNISHER, G1, G1].sort());
  });

  test('is used once in a fight, whether another one is in hand by then or comes later', () => {
    const t = atTheEnd();
    t.yes().until('guard').noGuard();
    // The other one has waited for the end of the turn as well.
    expect([t.active, t.me.count('hand'), t.me.count('gauge')]).toEqual(['opp', 1, 2]);
    // The Gauge Zone asks at the beginning of the ride phase.
    t.until('main').endTurn().until('option').no().until('main');
    t.battle().attack('FL', 'V').until('battle').endTurn();
    expect([t.active, t.me.zone('hand').includes(DRAGONIC_PUNISHER)]).toEqual(['opp', true]);
    expect(t.me.count('gauge')).toBe(2);
  });

  test('is not used up by being left alone', () => {
    const t = atTheEnd().no().yes().until('guard');
    expect(t.match.game.s.phase).toBe('end');
  });

  test('leads to the same place in a copy that is made in the middle of the attack', () => {
    const t = atTheEnd();
    t.yes().until('guard');
    const copy = t.match.fork();
    for (const match of [t.match, copy]) match.answer(1, { kind: 'guard', do: 'done' });
    expect(copy.game.s).toEqual(t.match.game.s);
    expect([t.active, t.me.count('hand')]).toEqual(['opp', 1]);
  });

  test.each(LEVELS)('is used by the computer on %s if it ends the fight', (level) => {
    const isUsed = (soul: number): boolean => {
      const t = atTheEnd({ ...me, soul }, { damage: 4, hand: [], deck: [G1, G1, G1, G1] });
      for (let i = 0; i < 20 && t.match.decisions.length && t.match.game.s.turn === 6; i++)
        t.answer(decide(t.match, t.asking.side, level));
      return t.me.count('hand') === 1;
    };
    // On easy it overlooks an ability now and then, depending on the situation.
    if (level === 'easy') expect([0, 1, 2, 3, 4].filter(isUsed).length).toBeGreaterThan(2);
    else expect(isUsed(0)).toBe(true);
  });
});

describe('an Impact order at the end of the turn', () => {
  const ready = (order: string, more: SideSetup = {}): SideSetup => ({
    hand: [order],
    damage: 1,
    gauges: { gauge: 2 },
    crest: [GAUGE_ZONE],
    ...more,
  });
  const atTheEnd = (me: SideSetup, opp: SideSetup = {}): Scenario =>
    scenario({ me, opp: { hand: 1, ...opp } }).endTurn();

  test('Drill Bunker!! lets an armed vanguard attack again after a persona ride, with a [Critical] of 1', () => {
    const me = { V: ROUGA, arms: [AXE], soul: [CERBERUS_A] };
    expect(atTheEnd(ready(DRILL_BUNKER, me)).active).toBe('opp');
    const t = scenario({
      phase: 'ride',
      me: ready(DRILL_BUNKER, { ...me, hand: [ROUGA, DRILL_BUNKER] }),
      opp: { hand: 1 },
    });
    t.ride(ROUGA).until('main').battle().attack('V', 'V').until('guard');
    expect(t.me.critical('V')).toBe(2);
    t.noGuard().until('battle', 'option').yes().until('guard');
    expect([t.me.critical('V'), t.me.faceUpDamage, t.me.count('gauge')]).toEqual([1, 0, 0]);
  });

  test('Slow Pain Fall lets a <Black Dragon> attack', () => {
    const t = atTheEnd(ready(SLOW_PAIN_FALL, { FL: BLOODY_MOON }))
      .yes()
      .until('guard');
    expect([t.me.rested('FL'), t.me.faceUpDamage, t.me.count('gauge')]).toEqual([true, 0, 0]);
    expect(atTheEnd(ready(SLOW_PAIN_FALL, { FL: G2 })).active).toBe('opp');
  });

  test('Distortion Punisher!! deals the fifth damage, also as an answer to that of the opponent', () => {
    const me = ready(DISTORTION_PUNISHER, { damage: 4, gauges: { gauge: 4 } });
    const t = atTheEnd(me, { damage: 4 }).yes();
    expect([t.opp.count('damage'), t.me.count('gauge')]).toEqual([5, 0]);
    expect(atTheEnd(me, { damage: 5 }).active).toBe('opp');
    expect(atTheEnd({ ...me, damage: 3 }, { damage: 4 }).active).toBe('opp');
    const theirs = ready(SLOW_PAIN_FALL, { FL: BLOODY_MOON });
    const answered = scenario({ active: 'opp', me, opp: theirs }).endTurn().yes();
    // It comes before the attack (7.36.1).
    expect(answered.me.count('damage')).toBe(4);
    answered.yes();
    expect([answered.opp.count('damage'), answered.me.count('damage')]).toEqual([2, 5]);
  });

  test('Nightmare Despair turns a rear-guard of the opponent without its abilities against its vanguard', () => {
    const me = ready(NIGHTMARE_DESPAIR, { drop: [DEATH, DEATH, DEATH, DEATH, DEATH] });
    const opp = { FL: PROVINCE_BARON, V: G3, hand: 1 };
    expect(atTheEnd({ ...me, drop: [DEATH] }, opp).active).toBe('opp');
    expect(atTheEnd(me, { ...opp, V: G2 }).active).toBe('opp');
    const ridden = scenario({
      phase: 'ride',
      me: { ...me, V: ROUGA, hand: [ROUGA, NIGHTMARE_DESPAIR] },
      opp,
    });
    ridden.ride(ROUGA).until('main').endTurn().yes().until('guard');
    expect(ridden.attacking).toBe(20_410);
    expect(ridden.noGuard().opp.count('damage')).toBe(2);
    // Without a persona ride it has only 10410 [Power], which nobody has to guard.
    const weak = atTheEnd(me, opp).yes();
    expect([weak.opp.rested('FL'), weak.opp.count('damage')]).toEqual([true, 0]);
  });
});
