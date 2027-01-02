/** Music orders, which lie on the back row center circle once they have been played. The numbers are rule numbers. */
import { describe, expect, test } from 'vitest';
import type { CardDef } from '#engine';
import { type Ability, act, auto, cont, play, type Run, when } from '#engine/abilities.ts';
import { card } from '../support/card.ts';
import { G0, G1, G2, G3, type Scenario, scenario } from '../support/scenario.ts';

const MUSIC: Partial<CardDef> = {
  kind: 'order',
  order: 'normal',
  grade: 1,
  power: 0,
  shield: null,
  tags: ['music'],
};
const music = (...abilities: Ability[]): string => card(abilities, MUSIC);
/** It does nothing at all. */
const SILENT = music();
/** "When this card is put on (RC), draw a card." */
const DRAWS = music(
  auto(
    when.own('custom', (e) => e.name === 'laid'),
    (c) => void c.draw(1),
  ),
);
/** A vanguard that can play a second order in a turn. */
const DUET = card([cont('VC', (c) => c.rule('me', { moreOrders: 1 }))], { grade: 3 });
/** "When this unit is retired, draw a card." */
const MOURNED = card([auto(when.retired(), (c) => void c.draw(1))], { grade: 1, boost: true });

/** A rear-guard that does something in the main phase. */
const doing = (run: Run): string => card([act('RC', {}, run)]);
/** The card behind the vanguard, and those in the drop zone. */
const lying = (t: Scenario): (string | null)[] => [t.me.at('BC'), ...t.me.zone('drop')];

describe('a Music order', () => {
  test('lies on the back row center circle once it is resolved, and is used up at the end of the turn', () => {
    const seen: (string | null)[] = [];
    const song = music(play((c) => void seen.push(c.card(c.self).zone)));
    const t = scenario({ me: { hand: [song] } }).play(song);
    expect(seen).toEqual(['play']);
    expect(lying(t)).toEqual([song]);
    expect(t.endTurn().until('ride').active).toBe('opp');
    expect(lying(t)).toEqual([null, song]);
  });
  test('can be played even if it does nothing then, but only by a vanguard of its grade, and once a turn', () => {
    const t = scenario({ me: { hand: [SILENT, SILENT] } });
    expect(t.expect('main').order).toHaveLength(2);
    expect(t.play(SILENT).expect('main').order).toEqual([]);
    expect(scenario({ me: { V: G0, hand: [SILENT] } }).expect('main').order).toEqual([]);
  });
  test('retires the unit that is there (17.4.2.2)', () => {
    const t = scenario({ me: { BC: MOURNED, hand: [SILENT] } }).play(SILENT);
    expect(lying(t)).toEqual([SILENT, MOURNED]);
    expect(t.me.count('hand')).toBe(1);
  });
  test('sends a locked card away, which is no unit that could retire (17.4.2.2.1)', () => {
    const t = scenario({ me: { BC: MOURNED, hand: [SILENT] } });
    t.match.game.lock([t.me.uid('BC')], null);
    t.play(SILENT);
    expect(lying(t)).toEqual([SILENT, MOURNED]);
    expect(t.me.count('hand')).toBe(0);
  });
  test('takes the place of the one played before it', () => {
    const t = scenario({ me: { V: DUET, hand: [SILENT, DRAWS] } })
      .play(SILENT)
      .play(DRAWS);
    expect(lying(t)).toEqual([DRAWS, SILENT]);
    expect(t.me.count('hand')).toBe(1);
  });
  test('does not stay on an Astral Plane, but has been put there (17.4.2.3)', () => {
    const plane = card([cont('VC', (c) => c.rule('me', { astralPlanes: ['BC'] }))], { grade: 3 });
    const t = scenario({ me: { V: plane, hand: [DRAWS] } }).play(DRAWS);
    expect(lying(t)).toEqual([null, DRAWS]);
    expect(t.me.count('hand')).toBe(1);
  });
});

describe('Music on a circle', () => {
  test('is neither a unit nor a rear-guard (17.4.3)', () => {
    const counts: Record<string, number> = {};
    const teller = doing((c) => {
      Object.assign(counts, { units: c.units().length, rears: c.rears().length, open: c.open().length });
    });
    const t = scenario({ me: { FL: teller, BC: SILENT, hand: [G3] }, opp: { BC: SILENT, FL: G2 } }).act('FL');
    expect(counts).toEqual({ units: 2, rears: 1, open: 3 });
    const { [t.me.uid('BC')]: here } = t.match.view(1).cards;
    expect([here!.def, here!.power]).toEqual([SILENT, undefined]);
    t.battle();
    const { attackers } = t.expect('battle');
    expect(attackers.map(({ uid }) => uid)).toEqual([t.me.uid('V'), t.me.uid('FL')]);
    expect(attackers[0]).toMatchObject({ booster: null, targets: [t.opp.uid('V'), t.opp.uid('FL')] });
  });
  test('makes way for a unit without being retired (17.4.4)', () => {
    const watcher = card([auto(when.event('retired', 'RC'), (c) => void c.draw(1))]);
    const caller = doing(function* (c) {
      yield* c.call(c.drop({ unit: true }), { to: ['BC'] });
    });
    const normal = scenario({ me: { FL: watcher, BC: SILENT, hand: [G1] } }).call(G1, 'BC');
    expect(lying(normal)).toEqual([G1, SILENT]);
    const byEffect = scenario({ me: { FL: watcher, FR: caller, BC: SILENT, drop: [G1] } }).act('FR');
    expect(lying(byEffect)).toEqual([G1, SILENT]);
    for (const t of [normal, byEffect]) expect(t.me.count('hand')).toBe(0);
  });
  test('makes way for units that move or trade places', () => {
    const roamer = card([cont('VC', (c) => c.rule('me', { movesSideways: true }))], { grade: 3 });
    const moved = scenario({ me: { V: roamer, BL: G1, BC: SILENT } });
    expect(moved.expect('main').move).toContainEqual(['BL', 'BC']);
    moved.answer({ kind: 'main', do: 'move', from: 'BL', to: 'BC' });
    expect([moved.me.at('BL'), ...lying(moved)]).toEqual([null, G1, SILENT]);
    const mover = doing((c) => void c.shift(c.self, 'BC'));
    const shifted = scenario({ me: { FL: mover, BC: SILENT } }).act('FL');
    expect([shifted.me.at('FL'), ...lying(shifted)]).toEqual([null, mover, SILENT]);
  });
  test('does not move by itself', () => {
    const roamer = card([cont('VC', (c) => c.rule('me', { movesSideways: true }))], { grade: 3 });
    const t = scenario({ me: { V: roamer, BC: SILENT } });
    expect(t.expect('main').move).toEqual([]);
  });
  test('goes in the end phase of either player, after locked cards are unlocked (9.11.3, 9.11.4)', () => {
    const seen: string[] = [];
    const watcher = card([
      auto(when.event('unlocked', 'RC'), () => void seen.push('unlocked')),
      auto(
        when.event('moved', 'RC', (e, c) => c.def(e.uid).tags?.includes('music') === true),
        () => void seen.push('music'),
      ),
    ]);
    const t = scenario({ me: { FL: watcher, FR: G2, BC: SILENT }, opp: { BC: SILENT } });
    t.match.game.lock([t.me.uid('FR')], null);
    t.endTurn();
    while (t.match.decisions[0]?.kind === 'stack') t.answer({ kind: 'stack', pick: 0 });
    expect(t.me.at('FR')).toBe(G2);
    expect([t.me.at('BC'), t.opp.at('BC')]).toEqual([null, null]);
    expect(seen.toSorted()).toEqual(['music', 'music', 'unlocked']);
  });
  test('goes somewhere else if an effect says so', () => {
    const kept = music(
      cont('RC', (c) =>
        c.reroute(c.self, (to) => (to === 'drop' && c.phase === 'end' ? { to: 'soul' } : null)),
      ),
    );
    const t = scenario({ me: { BC: kept, hand: [G1] } });
    expect(t.endTurn().until('ride').me.zone('soul')).toEqual([kept]);
    const called = scenario({ me: { BC: kept, hand: [G1] } }).call(G1, 'BC');
    expect(called.me.zone('drop')).toEqual([kept]);
  });
  test('can be bound by a player who may do that, one card at a time', () => {
    const keeper = card([cont('RC', (c) => c.rule('me', { bindsMusic: [{ grade: 1 }] }))]);
    const late = card([], { ...MUSIC, grade: 2 });
    const me = { V: DUET, FL: keeper, hand: [SILENT, SILENT, late] };
    const t = scenario({ me }).play(SILENT).play(SILENT);
    expect(t.expect('option').options).toEqual(['Yes', 'No']);
    t.yes();
    expect([t.me.zone('bind'), lying(t)]).toEqual([[SILENT], [SILENT]]);
    expect(t.endTurn().no().until('ride').me.zone('drop')).toEqual([SILENT]);
    // Music of another kind goes without a question.
    expect(scenario({ me }).play(late).endTurn().active).toBe('opp');
    // An ability may move a unit there.
    const mover = doing((c) => void c.shift(c.self, 'BC'));
    const shifted = scenario({ me: { FL: mover, FR: keeper, BC: SILENT } })
      .act('FL')
      .yes();
    expect([shifted.me.at('BC'), shifted.me.zone('bind')]).toEqual([mover, [SILENT]]);
  });
  test('may close its circle to units, whether they are called or move', () => {
    const closing = music(cont('RC', (c) => c.rule('me', { closed: ['BC'] })));
    const roamer = card([cont('VC', (c) => c.rule('me', { movesSideways: true }))], { grade: 3 });
    const caller = doing(function* (c) {
      yield* c.call(c.drop({ unit: true }), { to: ['BC'] });
    });
    const me = { V: roamer, FL: caller, BL: G1, BC: closing, hand: [G1], drop: [G1] };
    const t = scenario({ me }).act('FL');
    expect(lying(t)).toEqual([closing, G1]);
    const { move, only } = t.expect('main');
    expect(move.flat()).not.toContain('BC');
    expect(Object.values(only ?? {})).toEqual([['FL', 'FR', 'BL', 'BR']]);
  });
});

describe('an ability that plays Music', () => {
  const SINGER = doing(function* (c) {
    yield* c.play(c.deck({ tag: 'music' })[0]!);
    c.draw(1);
  });

  test('puts it on its circle, and uses up the order of the turn', () => {
    const t = scenario({ me: { FL: SINGER, deck: [SILENT], hand: [SILENT] } }).act('FL');
    expect(t.me.at('BC')).toBe(SILENT);
    expect(t.expect('main').order).toEqual([]);
    expect(t.match.game.past('orderPlayed')).toHaveLength(1);
  });
  test('is resolved before the abilities of the Music', () => {
    const t = scenario({ me: { FL: SINGER, deck: [DRAWS, G3, G2] } }).act('FL');
    expect(t.me.zone('hand')).toEqual([G3, G2]);
  });
  test('leaves it where it is if it cannot be played', () => {
    const t = scenario({ me: { V: G0, FL: SINGER, deck: [SILENT, G1] } }).act('FL');
    expect([t.me.at('BC'), t.me.zone('hand')]).toEqual([null, [SILENT]]);
  });
});
