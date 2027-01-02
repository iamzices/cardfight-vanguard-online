import { describe, expect, test } from 'vitest';
import { G0, G1, G2, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const SHIDO = 'DZ-TB03/011';
const BARON_SHIDO = 'DZ-TB03/024';
const TERUMI = 'DZ-TB03/043';
const YOUNG_SHIDO = 'DZ-TB03/120';
const DEATHGAZE_SD = 'DZ-TB03/123';
/** A <Death>. */
const GALLOWS = 'DZ-TB03/034';
const GAUGE_ZONE = 'D-PR/1241';

test('Province Baron, Shido is a <Disaster> as well, and has the [Power] of its grade', () => {
  const t = scenario({ me: { V: SHIDO, FL: G2, BL: BARON_SHIDO } });
  const { game } = t.match;
  expect([t.me.power('BL'), game.def(t.me.uid('BL')).power]).toEqual([8000, 410]);
});

test('Province Baron, Shido is retired after it boosted another <Disaster> only', () => {
  const boosted = (front: string): Scenario => {
    const t = scenario({ me: { V: SHIDO, FL: front, BL: BARON_SHIDO, spent: 1 }, opp: { V: G0 } }).battle();
    return t.attack('FL', 'V', true).until('option', 'battle');
  };
  expect(boosted(G1).asking.kind).toBe('battle');
  const t = boosted(TERUMI).yes().choose('Draw');
  expect([t.me.at('BL'), t.me.count('hand')]).toEqual([null, 1]);
});

test('Aibo Academy, Magoroku Shido attacks on the first turn without a drive check, or draws two cards', () => {
  const used = (turn: number): Scenario =>
    scenario({ turn, me: { V: YOUNG_SHIDO, FL: G1, hand: [GALLOWS] }, opp: { V: G0 } })
      .act('V')
      .battle();
  const first = used(1);
  const { attackers } = first.expect('battle');
  expect([attackers.map(({ uid }) => uid), first.me.drive()]).toEqual([[first.me.uid('V')], 0]);
  first.attack('V', 'V');
  expect([first.active, first.opp.count('damage'), first.me.count('hand')]).toEqual(['opp', 1, 1]);
  const second = used(2);
  expect([second.me.drive(), second.me.count('hand')]).toEqual([1, 2]);
});

describe('Deathgaze Dragon "SD"', () => {
  /** After its attack has retired a rear-guard of the opponent. */
  const hit = (opp: SideSetup): Scenario =>
    scenario({ me: { V: SHIDO, FL: DEATHGAZE_SD }, opp: { FL: G1, soul: [G2], ...opp } })
      .battle()
      .attack('FL', 'FL');
  const gauge: SideSetup = { gauges: { gauge: [G0] }, crest: [GAUGE_ZONE] };

  test('takes a card from the soul of the opponent', () => {
    const t = hit({});
    expect([t.opp.zone('drop'), t.opp.count('soul')]).toEqual([[G1, G2], 0]);
  });

  test('takes a gauge instead if an opponent with a Gauge Zone likes that better', () => {
    const t = hit(gauge).pick(G0);
    expect([t.opp.zone('drop'), t.opp.count('soul')]).toEqual([[G1, G0], 1]);
    // Without soul nobody has to give up a gauge.
    const kept = hit({ ...gauge, soul: 0 }).pick();
    expect([kept.opp.zone('drop'), kept.opp.count('gauge')]).toEqual([[G1], 1]);
  });
});
