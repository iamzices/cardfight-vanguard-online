/** Lyserg, who dowses for what the deck brings, and Morphea. */
import { describe, expect, test } from 'vitest';
import { G1, G2, G3, type SideSetup, scenario } from '../../support/scenario.ts';

const LYSERG = 'D-TB03/098';
const JUDGMENT = 'D-TB03/097'; // Judgment and Death Penalty, Lyserg
const PENDULUM = 'D-TB03/096'; // Ever-changing Pendulum, Lyserg
const AVENGER = 'D-TB03/013';
const DOWSING = 'D-TB03/034'; // Dowsing User, Lyserg
const X_LAWS = 'D-TB03/035'; // X-LAWS, Lyserg Diethel
const DANCING = 'D-TB03/036'; // Dancing Beautifully, Morphea
const POPPY = 'D-TB03/054'; // Poppy Spirit, Morphea
const PURSUIT = 'D-TB03/143'; // Spectacular Pursuit Capabilities, Morphea
const JUSTICE = 'D-TB03/047'; // For the Sake of Justice
const HOMING = 'D-TB03/158'; // Homing Pendulum
const WHAT = 'D-TB03/165'; // No Matter What
const RYU = 'D-TTD03/006';

test('Lyserg finds Morphea, who stands behind the vanguard', () => {
  const me = { V: LYSERG, ride: [JUDGMENT], hand: [G1], deck: [POPPY, DANCING] };
  const t = scenario({ phase: 'ride', me }).ride(JUDGMENT).first(JUDGMENT);
  expect(t.pick(DANCING).me.at('BC')).toBe(DANCING);
});

describe('Ever-changing Pendulum', () => {
  const attack = (BC: string) =>
    scenario({ me: { V: PENDULUM, BC, damage: 1, deck: [G2, G3, G1] }, opp: { hand: 1 } })
      .battle()
      .attack('V', 'V', true);
  test('takes one of the top two cards, and checks the other', () => {
    const t = attack(DANCING).yes().pick(G3);
    expect([t.me.zone('hand'), t.me.zone('deck').slice(0, 2)]).toEqual([[G3], [G2, G1]]);
  });
  test('needs a boost by Morphea', () => {
    expect(attack(G1).asking.kind).toBe('guard');
  });
});

describe('Avenger', () => {
  const overSouled = (me: SideSetup = {}) =>
    scenario({ me: { V: AVENGER, FL: POPPY, FR: G2, ...me } }).act('V');
  test('finds an order of his own', () => {
    const t = overSouled({ deck: [WHAT, JUSTICE, HOMING] });
    expect(t.ids(t.expect('cards').from)).toEqual([JUSTICE, HOMING]);
    t.pick(HOMING);
    expect([t.me.zone('hand'), t.me.power('V')]).toEqual([[HOMING], 23_000]);
  });
  test('chooses between two cards for each drive check, which the opponent does not see', () => {
    const t = overSouled().pick().battle();
    const { deck, hand } = t.match.game.s.players[0];
    const [first, second] = deck as [number, number];
    t.attack('V', 'V');
    expect(t.expect('cards', 'me').from).toEqual([first, second]);
    expect(t.match.view(1).cards[second]).toBeUndefined();
    t.answer({ kind: 'cards', cards: [second] });
    expect([hand, deck.at(-1)]).toEqual([[second], first]);
    expect(t.expect('cards', 'me').from).toEqual(deck.slice(0, 2));
  });
  test('checks a trigger that it has chosen', () => {
    const t = overSouled({ deck: Array(20).fill(PURSUIT) }).pick();
    t.battle().attack('V', 'V').pick(PURSUIT).trigger('V');
    expect([t.me.power('V'), t.me.critical('V')]).toEqual([33_000, 2]);
  });
  test('checks as usual without OverSoul, and for rear-guards never', () => {
    const t = scenario({ me: { V: AVENGER, FR: G2 } })
      .battle()
      .attack('V', 'V');
    expect([t.asking.kind, t.me.count('hand')]).toEqual(['battle', 2]);
  });
});

describe('Dancing Beautifully', () => {
  /** Nobody finds an order in such a deck, whose top card comes next. */
  const paid = (card: string) =>
    scenario({ me: { V: AVENGER, FL: DANCING, hand: [G1], deck: Array(20).fill(card) } })
      .act('V')
      .pick()
      .pick();
  test('calls the top card of the deck', () => {
    const t = paid(G2).choose(0).to('BC');
    expect([t.me.at('BC'), t.me.zone('hand'), t.me.power('V')]).toEqual([G2, [G1], 23_000]);
  });
  test('or takes it for another card', () => {
    const t = paid(G2).choose(1).pick(G1);
    expect([t.me.zone('hand'), t.me.zone('drop')]).toEqual([[G2], [G1]]);
  });
  test('cannot call an order', () => {
    expect(paid(WHAT).pick(G1).me.zone('hand')).toEqual([WHAT]);
  });
});

describe('Dowsing User', () => {
  test('calls a Poppy Spirit next to him', () => {
    const t = scenario({ me: { hand: [DOWSING], deck: [POPPY], damage: 1 } }).call(DOWSING, 'FR');
    t.yes().pick(POPPY);
    expect(t.expect('circle').circles).toEqual(['FR', 'BR']);
    t.to('BR').until('main');
    expect([t.me.at('BR'), t.me.power('BR')]).toEqual([POPPY, 8000]);
  });
  test('looks at the top card when he attacks a vanguard', () => {
    const t = scenario({ me: { FL: DOWSING, deck: [G3, G2] }, opp: { FL: G2, hand: 1 } }).battle();
    t.attack('FL', 'V').pick(G3);
    expect([t.me.zone('deck')[0], t.me.zone('deck').at(-1)]).toEqual([G2, G3]);
    const u = scenario({ me: { FL: DOWSING }, opp: { FL: G2, hand: 1 } })
      .battle()
      .attack('FL', 'FL');
    expect(u.asking.kind).toBe('guard');
  });
});

test('Poppy Spirit keeps the column of Lyserg from being chosen', () => {
  const resist = (FL: string) => {
    const t = scenario({ me: { FL, BL: POPPY, FR: DOWSING } });
    return [t.me.has('FL', 'resist'), t.me.has('BL', 'resist'), t.me.has('FR', 'resist')];
  };
  expect([resist(DOWSING), resist(RYU)]).toEqual([
    [true, true, false],
    [false, false, false],
  ]);
});

describe('X-LAWS, Lyserg Diethel', () => {
  const attack = (played: boolean) => {
    const me = { FL: X_LAWS, hand: [WHAT], deck: [G3, G2] };
    const t = scenario({ me, opp: { hand: 1 } });
    if (played) t.play(WHAT);
    return t.battle().attack('FL', 'V');
  };
  test('is stronger after an order', () => {
    expect([attack(true).me.power('FL'), attack(false).me.power('FL')]).toEqual([15_000, 10_000]);
  });
  test('may leave after the battle to look at the top card, order or not', () => {
    for (const played of [true, false]) {
      const t = attack(played).noGuard().yes().pick(G3);
      expect([t.me.at('FL'), t.me.zone('soul'), t.me.zone('deck')[0]]).toEqual([null, [X_LAWS], G2]);
    }
  });
});

describe('the orders of Lyserg', () => {
  test('For the Sake of Justice rewards triggers of his drive checks', () => {
    const me = {
      V: AVENGER,
      FL: G2,
      FR: G1,
      BL: G1,
      hand: [JUSTICE],
      deck: [G1, PURSUIT, PURSUIT],
      damage: 1,
    };
    const t = scenario({ me }).play(JUSTICE).battle().attack('V', 'V');
    t.trigger('V').until('battle', 'trigger');
    expect((['FL', 'FR', 'BL'] as const).map((c) => t.me.power(c))).toEqual([15_000, 13_000, 8000]);
  });
  test('Homing Pendulum battles the whole front row', () => {
    const me = { V: AVENGER, hand: [HOMING], damage: 1, soul: 1 };
    const t = scenario({ me, opp: { FL: G2, FR: G1, BL: G1, hand: 1 } })
      .play(HOMING)
      .battle();
    t.attack('V', 'FL');
    expect(t.expect('guard').targets.map(({ uid }) => uid)).toEqual([
      t.opp.uid('V'),
      t.opp.uid('FL'),
      t.opp.uid('FR'),
    ]);
  });
});
