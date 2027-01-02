import { describe, expect, test } from 'vitest';
import { RECALLER } from '../../support/card.ts';
import { G1, G2, G3, scenario } from '../../support/scenario.ts';

const RABBITS = 'DZ-BT09/040';
const SKYRULER = 'DZ-BT09/015';
const JOURNEY = 'DZ-BT03/083';
const MUNA = 'DZ-SS01/FFR06';
const STOEIRHAJA = 'DZ-BT03/016';
const UNSATISFACTORINESS = 'DZ-BT03/127';
/** Super Dimensional Robo, Daikaiser and Daiyusha, who make a legion. */
const [DAIKAISER, DAIYUSHA] = ['DZ-BT09/008', 'DZ-BT03/011'];

describe('Beginning of a Journey', () => {
  const against = (FL: string) =>
    scenario({
      active: 'opp',
      phase: 'battle',
      me: { V: G3, hand: [JOURNEY, G1] },
      opp: { V: G3, FL, order: [G1, G1, G1] },
    })
      .attack('FL', 'V')
      .blitz(JOURNEY);
  test('weakens the attacking unit', () => {
    expect(against(G3).opp.power('FL')).toBe(3000);
  });
  test('cannot choose Blitz Staff, Muna while she resists', () => {
    expect(against(MUNA).opp.power('FL')).toBe(13_000);
  });
});

test('The Principles of Unsatisfactoriness weakens both vanguards of a legion', () => {
  const t = scenario({
    me: { V: STOEIRHAJA, hand: [UNSATISFACTORINESS] },
    opp: { V: DAIKAISER, mate: DAIYUSHA },
  });
  const { game } = t.match;
  const powers = () => [t.opp.uid('V'), ...game.s.players[1].beside].map((uid) => game.power(uid));
  const before = powers();
  t.play(UNSATISFACTORINESS);
  expect(powers()).toEqual(before.map((power) => power - 3000));
});

describe('Follower Rabbits', () => {
  const called = () =>
    scenario({ me: { V: SKYRULER, hand: [RABBITS, G1], damage: 1, deck: [G3, RABBITS, RABBITS, RABBITS] } })
      .call(RABBITS, 'FL')
      .no();
  test('call one more of them for a discard, or three if you pay a Counter-Blast as well', () => {
    const three = called().yes().pick(RABBITS, RABBITS, RABBITS).to('FR').to('BL').to('BR');
    expect(['FR', 'BL', 'BR'].map((circle) => three.me.at(circle as 'FR'))).toEqual(Array(3).fill(RABBITS));
    const one = called().no().yes();
    expect(one.expect('cards').max).toBe(1);
    expect([one.me.faceUpDamage, one.me.zone('drop')]).toEqual([1, [G1]]);
  });
});

test('Rorowa puts her partner Radylina on the bottom of the deck and calls a unit of one grade less', () => {
  const [ROROWA, RADYLINA] = ['DZ-BT06/017', 'D-BT08/011'];
  const t = scenario({ me: { V: ROROWA, FL: RADYLINA, deck: [G1, G2, G3] } }).act('V');
  expect(t.ids(t.expect('cards').from)).toEqual([G2]);
  t.pick(G2).to('FL');
  expect([t.me.at('FL'), t.me.zone('deck').includes(RADYLINA)]).toEqual([G2, true]);
});

test('Radylina gains the power that Shell-breaking Wings had before the other Radylina was retired with it', () => {
  const [ROROWA, FIRST, SECOND, WINGS] = ['DZ-BT06/017', 'D-BT05/013', 'D-BT08/011', 'DZ-BT06/044'];
  const me = { V: ROROWA, FL: FIRST, BL: WINGS, hand: [SECOND] };
  const t = scenario({ phase: 'battle', me, opp: { V: G3 } });
  expect(t.me.power('BL')).toBe(25_000);
  t.attack('FL', 'V').noGuard().until('option').yes().to('FL');
  expect([t.me.power('FL'), t.me.at('BL')]).toEqual([38_000, null]);
});

test('Berucrea keeps her drive checks for the second attack after Eternal Gran Magick, Segre Ljos', () => {
  const [BERUCREA, SEGRE_LJOS] = ['DZ-BT13/014', 'DZ-BT13/098'];
  const order = ['DZ-BT13/141', 'DZ-BT13/142', 'DZ-BT13/143'];
  const again = (plays: boolean): number => {
    const me = { V: BERUCREA, hand: [SEGRE_LJOS], order, damage: 1 };
    const t = scenario({ me, opp: { V: G3, hand: 0 } });
    if (plays) t.play(SEGRE_LJOS).until('main');
    t.battle().attack('V', 'V').until('option').yes();
    expect(t.me.rested('V')).toBe(false);
    return t.me.drive();
  };
  expect([again(false), again(true)]).toEqual([0, 2]);
});

test('Bellnoir gets no [Critical] for having been stood by Nannaclir before she was called again', () => {
  const [NANNACLIR, BELLNOIR] = ['DZ-BT10/013', 'DZ-BT11/035'];
  const criticals = [false, true].map((back) => {
    const me = { V: NANNACLIR, FL: BELLNOIR, FR: RECALLER, rested: ['FL' as const], damage: 1 };
    const t = scenario({ phase: 'battle', me, opp: { V: G3, hand: [G1] } });
    t.attack('V', 'V').yes().pick('FL').noGuard().until('battle');
    if (back) t.attack('FR', 'V').noGuard().until('battle');
    return t.attack('FL', 'V').me.critical('FL');
  });
  expect(criticals).toEqual([2, 1]);
});

describe('Takahashi Bebebebe, Clinging to Cristianos', () => {
  const [BEBEBEBE, BLITZ] = ['DZ-SS08/Re26', 'D-BT01/119'];
  const orders = (n: number) => Array<string>(n).fill(BLITZ);
  test('counts the blitz orders in the drop zone after discarding one of seven cards', () => {
    const act = (before: number, discarded: string) => {
      const deck = [G1, G1, G1, G1, G1, G1, BLITZ, G3];
      const me = { V: BEBEBEBE, FL: G1, BL: G1, drop: orders(before), deck, energy: 3 };
      const t = scenario({ me }).act('V');
      expect(t.ids(t.expect('cards').from)).toEqual(deck.slice(0, 7));
      t.pick(discarded);
      return [t.me.drive(), t.me.power('V'), t.me.power('FL'), t.me.power('BL')];
    };
    expect(act(0, G1)).toEqual([2, 13_000, 8000, 8000]);
    expect(act(0, BLITZ)).toEqual([3, 13_000, 8000, 8000]);
    expect(act(3, BLITZ)).toEqual([3, 18_000, 13_000, 8000]);
  });
  test('calls a card from the drop zone for the battle phase, or up to two beside four blitz orders', () => {
    const drop = (n: number) => ({ V: BEBEBEBE, drop: [...orders(n), G1, G2], damage: 1 });
    const t = scenario({ me: drop(3) })
      .battle()
      .yes();
    expect(() => t.pick(G1, G2)).toThrow();
    t.pick(G2).to('FL');
    expect([t.asking.kind, t.me.at('FL')]).toEqual(['battle', G2]);
    const both = scenario({ me: drop(4) })
      .battle()
      .yes()
      .pick(G1, G2)
      .to('BL')
      .to('FL');
    expect([both.me.at('BL'), both.me.at('FL')]).toEqual([G1, G2]);
  });
});

test('Connection Ivy, Eniel calls one of two cards from the deck, no bigger than the vanguard', () => {
  const ENIEL = 'BSL2021/VGD01';
  const me = { V: G2, hand: [ENIEL], soul: 2, deck: [G3, G2, G1] };
  const t = scenario({ me }).call(ENIEL, 'FL').yes();
  expect(t.ids(t.expect('cards').from)).toEqual([G2]);
  t.pick(G2).to('FR');
  expect([t.me.at('FR'), t.me.zone('drop')]).toEqual([G2, [G1, G1, G3]]);
});
