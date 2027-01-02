import { describe, expect, test } from 'vitest';
import { cont } from '#engine/abilities.ts';
import { card } from '../support/card.ts';
import { G1, G2, scenario } from '../support/scenario.ts';

const CRITICAL = 'D-SD01/011';
const DRAW = 'D-SD01/012';
const FRONT = 'D-SD01/013';
const HEAL = 'D-SD01/014';
const OVER = 'D-SD01/010';
const PERFECT_GUARD = 'D-BT01/031';
const PERSONA = 'D-SD01/001';

describe('riding', () => {
  test('from the ride deck costs a discard and raises the vanguard by one grade', () => {
    const t = scenario({ phase: 'ride', me: { V: 'BLANK/1', ride: ['BLANK/2', 'BLANK/3'], hand: [G1] } });
    expect(t.expect('ride').deck).toHaveLength(1);
    t.ride('BLANK/2');
    expect(t.me.at('V')).toBe('BLANK/2');
    expect(t.me.zone('soul')).toEqual(['BLANK/1']);
    expect(t.me.zone('drop')).toEqual([G1]);
  });

  test('any unit of the same grade or one more can be ridden from hand, triggers too (9.7.2)', () => {
    const t = scenario({ phase: 'ride', me: { V: 'BLANK/0', hand: [CRITICAL, G1, G2, 'D-BT01/054'] } });
    expect(t.expect('ride').hand.map((u) => t.match.game.card(u).def)).toEqual([CRITICAL, G1]);
    expect(t.ride(CRITICAL).me.at('V')).toBe(CRITICAL);
  });

  test('the question says which rides would be persona rides', () => {
    const t = scenario({ phase: 'ride', me: { V: PERSONA, hand: ['BLANK/3', PERSONA] } });
    const { hand, persona } = t.expect('ride');
    expect([hand.length, persona.map((u) => t.match.game.card(u).def)]).toEqual([2, [PERSONA]]);
  });

  test('persona ride draws a card and strengthens the front row for the whole turn', () => {
    const t = scenario({ phase: 'ride', me: { V: PERSONA, hand: [PERSONA, G2], FR: G2, BL: G1 } });
    t.ride(PERSONA);
    expect(t.me.count('hand')).toBe(2);
    expect(t.me.power('V')).toBe(23_000);
    expect(t.me.power('FR')).toBe(20_000);
    expect(t.me.power('BL')).toBe(8000);
    // Units called afterwards benefit too.
    t.call(G2, 'FL');
    expect(t.me.power('FL')).toBe(20_000);
    t.endTurn().until('ride', 'main');
    expect(t.me.power('FR')).toBe(10_000);
  });
});

describe('the main phase', () => {
  test('units above the vanguard’s grade cannot be called', () => {
    const t = scenario({ me: { V: 'BLANK/1', hand: [G1, G2] } });
    expect(t.expect('main').call).toHaveLength(1);
  });

  test('calling over a unit retires it', () => {
    const t = scenario({ me: { FL: G1, hand: [G2] } });
    t.call(G2, 'FL');
    expect(t.me.at('FL')).toBe(G2);
    expect(t.me.zone('drop')).toEqual([G1]);
  });

  test('units trade places within a column, never with the vanguard', () => {
    const t = scenario({ me: { FL: G2, BL: G1, BC: G1 } });
    expect(t.expect('main').move).toEqual([['BL', 'FL']]);
    t.answer({ kind: 'main', do: 'move', from: 'BL', to: 'FL' });
    expect([t.me.at('FL'), t.me.at('BL')]).toEqual([G1, G2]);
  });
});

describe('attacking and guarding', () => {
  test('nobody battles on the very first turn', () => {
    const t = scenario({ turn: 1, me: { hand: 1 } });
    t.endTurn();
    expect(t.match.game.s.active).toBe(1);
    expect(t.match.game.s.turn).toBe(2);
  });

  test('a hit needs at least the defender’s power; shields and boosts count', () => {
    const board = { me: { FL: G2, BL: G1 }, opp: { hand: [G1, G1] } };
    // 10,000 against 13,000 falls short, 18,000 with a boost does not.
    expect(scenario(board).battle().attack('FL', 'V').noGuard().opp.count('damage')).toBe(0);
    expect(scenario(board).battle().attack('FL', 'V', true).noGuard().opp.count('damage')).toBe(1);
    // One 5,000 shield makes it 18,000 against 18,000, which still hits; two stop it.
    expect(scenario(board).battle().attack('FL', 'V', true).guard(G1).noGuard().opp.count('damage')).toBe(1);
    expect(scenario(board).battle().attack('FL', 'V', true).guard(G1, G1).opp.count('damage')).toBe(0);
  });

  test('a rear-guard that is hit is retired, and guardians go to the drop zone', () => {
    const t = scenario({ me: { FL: G2 }, opp: { FR: G2, hand: [G1, G1] } });
    t.battle().attack('FL', 'FR').noGuard();
    expect(t.opp.at('FR')).toBeNull();
    expect(t.opp.zone('drop')).toEqual([G2]);
    const saved = scenario({ me: { FL: G2 }, opp: { FR: G2, hand: [G1, G1] } });
    saved.battle().attack('FL', 'FR').guard(G1).noGuard();
    expect(saved.opp.at('FR')).toBe(G2);
    expect(saved.opp.zone('drop')).toEqual([G1]);
  });

  test('front-row grade 2 units intercept unless they are the target', () => {
    const board = { me: { FL: G2 }, opp: { FR: G2, FL: G2, BL: G2, hand: 1 } };
    expect(scenario(board).battle().attack('FL', 'V').expect('guard').intercept).toHaveLength(2);
    expect(scenario(board).battle().attack('FL', 'FR').expect('guard').intercept).toHaveLength(1);
    const t = scenario(board).battle().attack('FL', 'V').guard('FR').noGuard();
    expect(t.opp.at('FR')).toBeNull();
  });

  test('any unit may guard from hand, whatever its grade (10.5.1.2.2.2)', () => {
    const t = scenario({ me: { FL: G2 }, opp: { V: 'BLANK/1', hand: [G1, G2, 'BLANK/3'] } });
    expect(t.battle().attack('FL', 'V').expect('guard').hand).toHaveLength(3);
  });

  test('a perfect guard stops any attack and costs a card when two or more are left', () => {
    const t = scenario({ me: { FL: G2, BL: G1 }, opp: { FR: G2, hand: [PERFECT_GUARD, G1, G1] } });
    t.battle().attack('FL', 'V', true).guard(PERFECT_GUARD).pick('V').pick(G1).noGuard();
    expect(t.opp.count('damage')).toBe(0);
    expect(t.opp.count('hand')).toBe(1);
  });

  test('attacking and boosting rests units, and only standing front-row units attack', () => {
    const t = scenario({ me: { FL: G2, BL: G1, FR: G2, rested: ['FR'] } });
    const { attackers } = t.battle().expect('battle');
    expect(attackers.map((a) => t.match.game.card(a.uid).circle).toSorted()).toEqual(['FL', 'V']);
    t.attack('FL', 'V', true);
    expect([t.me.rested('FL'), t.me.rested('BL')]).toEqual([true, true]);
  });
});

describe('triggers', () => {
  const attack = (top: string[], me = {}, opp = {}) =>
    scenario({ me: { deck: [...top, G1, G1], ...me }, opp: { hand: 0, ...opp } })
      .battle()
      .attack('V', 'V');

  test('critical: +10,000 and +1 critical, to different units if you like', () => {
    const t = attack([CRITICAL], { FL: G2 });
    t.trigger('FL', 'V');
    expect(t.opp.count('damage')).toBe(2);
    expect(t.me.power('FL')).toBe(20_000);
    expect(t.me.zone('hand')).toEqual([CRITICAL, G1]);
  });

  test('draw: a card and +10,000', () => {
    const t = attack([DRAW], { FL: G2 });
    t.trigger('FL');
    expect(t.me.count('hand')).toBe(3);
  });

  test('front: +10,000 for the whole front row', () => {
    const t = attack([FRONT], { FL: G2, FR: G2, BL: G1 });
    expect([t.me.power('FL'), t.me.power('FR'), t.me.power('BL')]).toEqual([20_000, 20_000, 8000]);
  });

  test('what one unit gets can reach another one as well (11.10.4.1)', () => {
    const sharing = card([cont('RC', (c) => c.flag(c.self, 'sharesTriggers'))], { power: 8000 });
    const passing = card([cont('RC', (c) => c.flag(c.self, 'passesTriggers'))], { power: 9000 });
    const powers = (top: string, to?: 'V' | 'FL' | 'BR') => {
      const t = attack([top], { FL: passing, BR: sharing });
      if (to) t.trigger(to, to);
      return (['V', 'FL', 'BR'] as const).map((at) => t.me.power(at));
    };
    expect(powers(CRITICAL, 'V')).toEqual([23_000, 9000, 18_000]);
    expect(powers(CRITICAL, 'FL')).toEqual([23_000, 19_000, 8000]);
    expect(powers(CRITICAL, 'BR')).toEqual([13_000, 9000, 18_000]);
    // A front trigger gives it to each unit of the front row, so the vanguard gets it twice.
    expect(powers(FRONT)).toEqual([33_000, 19_000, 18_000]);
  });

  test('heal: only with at least as much damage as the opponent', () => {
    expect(attack([HEAL], { damage: 2 }, { damage: 2 }).me.count('damage')).toBe(1);
    expect(attack([HEAL], { damage: 1 }, { damage: 2 }).me.count('damage')).toBe(1);
  });

  test('heal: its player chooses the card, with spent damage suggested (11.10.2.5)', () => {
    const t = attack([HEAL], { damage: [G2, G1], spent: 1 }, { damage: 2 });
    const { from, suggest } = t.expect('cards', 'me');
    expect([from.length, suggest.map((u) => t.match.game.card(u).up)]).toEqual([3, [false]]);
    t.pick(G2);
    expect([t.me.zone('drop'), t.me.count('damage')]).toEqual([[G2], 2]);
    // Nothing to choose among equal cards.
    expect(attack([HEAL], { damage: 3 }, { damage: 2 }).asking.kind).not.toBe('cards');
  });

  test('over: leaves the game, draws, and grants an enormous bonus', () => {
    const t = attack([OVER], { FL: G2 });
    t.trigger('FL').pick('FL');
    expect(t.me.power('FL')).toBe(200_010_000);
    expect(t.me.zone('removed')).toEqual([OVER]);
    expect(t.me.count('hand')).toBe(2);
  });

  test('a heal trigger can save you from the sixth damage', () => {
    const t = scenario({ me: { FL: 'BLANK/3' }, opp: { damage: 5, deck: [HEAL], hand: 0 } });
    t.battle().attack('FL', 'V').until('battle', 'main', 'ride');
    expect(t.match.winner).toBeNull();
    expect(t.opp.count('damage')).toBe(5);
  });
});

describe('losing', () => {
  test('six damage ends the match at once', () => {
    const t = scenario({ me: { FL: 'BLANK/3' }, opp: { damage: 5, hand: 0 } });
    t.battle().attack('FL', 'V');
    expect([t.match.winner, t.match.game.s.reason]).toEqual([0, 'damage']);
    expect(t.match.decisions).toEqual([]);
  });

  test('so does an empty deck', () => {
    const t = scenario({ me: { hand: 1 } });
    const { deck, drop } = t.match.game.s.players[1];
    for (const uid of deck.splice(1)) {
      drop.push(uid);
      t.match.game.card(uid).zone = 'drop';
    }
    t.endTurn();
    expect([t.match.winner, t.match.game.s.reason]).toEqual([0, 'deckOut']);
  });
});

describe('energy', () => {
  test('grows by three every ride phase, up to ten', () => {
    const t = scenario({ phase: 'ride', fresh: true, me: { energy: 8, hand: 1 } });
    t.until('main');
    expect(t.me.energy).toBe(10);
    t.act('DZ-TD01/005');
    expect(t.me.energy).toBe(3);
    expect(t.me.count('hand')).toBe(2);
  });
});
