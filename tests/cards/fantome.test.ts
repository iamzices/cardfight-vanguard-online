/** Vanguards that the Crimson Moon has made into Fantômes. Impauldio and Zerith have tests of their own. */
import { describe, expect, test } from 'vitest';
import { G1, G2, G3, scenario } from '../support/scenario.ts';

const MOON = 'DZ-BT13/055';
const LISCIAFAEL = 'DZ-BT16/001';
const VIILEA = 'DZ-BT16/077';
const ALBELLINA = 'DZ-BT16/003';
const ARTISARIA = 'DZ-BT16/004';
const LIANORN = 'DZ-BT16/011';
const FERUCTESS = 'DZ-BT16/060';
const VERTIENA = 'DZ-BT16/061';
const WELSTRA = 'DZ-BT16/015';
const VORDERSTE = 'DZ-BT17/063';
const MAGNOLIA = 'DZ-BT13/017';
const CHARIS = 'DZ-BT13/149';
const AELQUILIBRA = 'DZ-BT14/010';
const WAVERLIS = 'DZ-BT14/033';
const ROUBROY = 'DZ-BT14/058';
const BENVENUTO = 'DZ-BT16/058';
const LEVIDRAS = 'DZ-BT17/012';

test('Lisciafael turns pairs of rear-guards into new ones', () => {
  const me = { V: LISCIAFAEL, FL: G2, BL: G1, damage: 1, deck: [VIILEA] };
  const t = scenario({ me }).battle().attack('V', 'V').yes();
  t.pick(VIILEA).to('FR');
  expect([t.me.at('FR'), t.me.count('soul'), t.me.power('V')]).toEqual([VIILEA, 2, 18_000]);
});

test('Artisaria gets another battle phase', () => {
  const t = scenario({ me: { V: ARTISARIA, damage: 1, drop: [MOON] }, opp: { hand: 0 } });
  const phases: string[] = [];
  t.match.game.watch((beat) => beat.t === 'phase' && beat.side === 0 && phases.push(beat.phase));
  t.battle().attack('V', 'V').until('option').yes().until('main');
  expect([t.active, phases]).toEqual(['opp', ['battle', 'battle', 'end']]);
});

test('Lianorn stands one unit of each side column and adds its partner to it', () => {
  const rested = ['FL', 'BL', 'FR'] as const;
  const me = { V: LIANORN, FL: FERUCTESS, BL: VERTIENA, FR: FERUCTESS, damage: 1, rested: [...rested] };
  const t = scenario({ me }).battle().attack('V', 'V').yes().pick('FL').pick('FR');
  const base = t.match.game.def(t.me.uid('BL')).power;
  expect([t.me.rested('FL'), t.me.rested('BL'), t.me.rested('FR')]).toEqual([false, true, false]);
  expect(t.me.power('FL') - t.me.power('FR')).toBeGreaterThanOrEqual(base);
  expect(t.me.has('FL', 'resist')).toBe(true);
});

describe('Welstra', () => {
  test('unmoors his fleet before the battle', () => {
    const me = { V: WELSTRA, FL: VORDERSTE, BL: G1, soul: 2 };
    const t = scenario({ phase: 'battle', fresh: true, me }).yes().pick(G1).until('battle');
    expect([t.me.count('soul'), t.me.power('BL')]).toEqual([1, 13_000]);
  });
  test('unmoors no more of it than cards were paid', () => {
    const me = { V: WELSTRA, FL: VORDERSTE, FR: VORDERSTE, soul: 2 };
    const t = scenario({ phase: 'battle', fresh: true, me, opp: { V: G3 } })
      .yes()
      .pick(G1);
    expect(t.expect('cards').max).toBe(1);
  });
  test('changes the rows of whole columns', () => {
    const me = { V: WELSTRA, FL: G1, BL: G2, FR: G2, damage: 1 };
    const t = scenario({ me }).battle().attack('V', 'V').yes().choose(0);
    expect([t.me.at('FL'), t.me.at('BL'), t.me.power('FL')]).toEqual([G2, G1, 15_000]);
  });
});

test('Magnolia takes two friends home, who guard better then', () => {
  const me = { V: MAGNOLIA, FL: CHARIS, FR: CHARIS, drop: [MOON, MOON] };
  const t = scenario({ me })
    .endTurn()
    .until('option', 'cards')
    .yes()
    .pick(MOON, MOON)
    .pick('FL', 'FR')
    .until('main');
  expect([t.active, t.me.count('hand')]).toEqual(['opp', 2]);
  const { game } = t.match;
  const hand = game.s.players[0].hand;
  expect(hand.map((uid) => game.asIfGuarding(uid, () => game.shield(uid)))).toEqual([15_000, 15_000]);
});

describe('Aelquilibra', () => {
  test('builds Products from hand', () => {
    const t = scenario({ me: { V: AELQUILIBRA, hand: [WAVERLIS, WAVERLIS] } }).act(AELQUILIBRA, '1');
    t.pick(WAVERLIS, WAVERLIS);
    expect([t.me.count('order'), t.me.count('hand'), t.me.power('V')]).toEqual([2, 1, 18_000]);
  });
  test('operates them into units, and charges those', () => {
    const me = { V: AELQUILIBRA, damage: 1, soul: 1, order: [WAVERLIS], drop: [MOON] };
    const t = scenario({ me }).act(AELQUILIBRA, '2').pick(WAVERLIS).to('FL').until('option').no();
    expect([t.me.at('FL'), t.me.power('FL'), t.me.has('FL', 'intercept')]).toEqual([WAVERLIS, 10_000, true]);
    t.act(AELQUILIBRA, '3').pick('FL');
    expect(t.me.power('FL')).toBe(15_000);
  });
  test('charges no Product that is still in the order zone when it is chosen', () => {
    const me = { V: AELQUILIBRA, damage: 1, soul: 1, order: [BENVENUTO] };
    const t = scenario({ me }).act(AELQUILIBRA, '2').pick(BENVENUTO).to('FL').until('main');
    // Its Overcharge would have put another card into the soul.
    expect(t.me.count('soul')).toBe(0);
  });
  test('charges every unit with Overcharge, however that is printed on it', () => {
    const [VASGOLMIMUS, VORZEICHT] = ['DZ-BT07/031', 'DZ-BT13/074'];
    const me = { V: AELQUILIBRA, FL: VASGOLMIMUS, FR: VORZEICHT, BL: G1, drop: [MOON] };
    const t = scenario({ me, opp: { V: G3 } }).act(AELQUILIBRA, '3');
    expect(t.ids(t.expect('cards').from)).toEqual([VASGOLMIMUS, VORZEICHT]);
  });
});

describe('the use of a [Fantôme Skill] is known', () => {
  const SPINNE = 'DZ-BT17/031';

  test.each([
    ['Aelquilibra', AELQUILIBRA, '3'],
    ['Ominagruzio', 'DZ-BT17/007', '2'],
  ])('to Spinne, who fights beside %s', (_, V, skill) => {
    const me = { V, FL: G2, BL: SPINNE, FR: G1, drop: [MOON], spent: 1 };
    const t = scenario({ me, opp: { V: G3, FR: G1, hand: 0 } });
    t.act(V, skill).until('main').battle().attack('FL', 'V', true).until('option').yes();
    expect([t.me.zone('soul'), t.me.faceUpDamage]).toEqual([[SPINNE], 1]);
  });
  test('to Outburst Dragon, once Alphard has struck', () => {
    const [ALPHARD, OUTBURST] = ['DZ-BT13/001', 'DZ-BT14/025'];
    const me = { V: ALPHARD, FL: G2, BL: OUTBURST, drop: [MOON] };
    const t = scenario({ me, opp: { V: G3, hand: 1 } });
    t.battle().attack('V', 'V').yes().noGuard().until('battle').attack('FL', 'V', true);
    expect(t.me.power('BL')).toBe(13_000);
  });
  test('to Schussei, who comes from the drop for it', () => {
    const SCHUSSEI = 'DZ-BT16/038';
    const me = { V: WELSTRA, hand: [MOON], drop: [SCHUSSEI, SCHUSSEI], energy: 3 };
    // The Skill calls one of them, and the other one follows.
    const t = scenario({ me }).act(WELSTRA, '3').pick(SCHUSSEI).to('FL').yes().to('FR');
    expect([t.me.power('FL'), t.me.power('FR')]).toEqual([10_000, 15_000]);
  });
});

describe('a Librate Wingman', () => {
  test('goes to the order zone when Crimson Moonlight puts it into hand', () => {
    const me = { V: AELQUILIBRA, hand: [MOON], deck: [G1, WAVERLIS] };
    const t = scenario({ me }).play(MOON).pick(WAVERLIS);
    expect([t.me.zone('order'), t.me.zone('hand')]).toEqual([[WAVERLIS], []]);
  });
  test('stays in hand when it is drawn, even if Crimson Moonlight draws it', () => {
    const drawn = scenario({ active: 'opp', me: { V: AELQUILIBRA, deck: [WAVERLIS] } }).endTurn();
    expect([drawn.me.zone('order'), drawn.me.zone('hand')]).toEqual([[], [WAVERLIS]]);
    // Whatever is on top once the deck has been shuffled is another one.
    const me = { V: AELQUILIBRA, hand: [MOON], deck: Array(20).fill(WAVERLIS) };
    const t = scenario({ me }).play(MOON).pick();
    expect([t.me.zone('order'), t.me.zone('hand')]).toEqual([[], [WAVERLIS]]);
  });
  test('stays in hand when Benvenuto finds it, and can be played from there', () => {
    const t = scenario({ me: { V: AELQUILIBRA, FL: BENVENUTO, deck: [G1, ROUBROY] } });
    t.act(BENVENUTO).pick(ROUBROY);
    expect([t.me.zone('order'), t.me.zone('hand')]).toEqual([[], [ROUBROY]]);
    t.play(ROUBROY);
    expect([t.me.zone('order'), t.me.zone('hand')]).toEqual([[ROUBROY], []]);
  });
});

test('Levidras puts a lens that draws a card and strengthens who attacks from it', () => {
  const t = scenario({ me: { V: LEVIDRAS, FL: G2, damage: 1 }, opp: { hand: 1 } })
    .act(LEVIDRAS, '1')
    .to('FL');
  expect([t.me.markers, t.me.count('hand')]).toEqual([{ FL: ['Infinity Lens'] }, 1]);
  t.battle().attack('FL', 'V');
  expect([t.attacking, t.me.energy]).toEqual([15_000, 1]);
});

test('Lisciafael calls Albellina from the deck when it attacks', () => {
  const me = { V: LISCIAFAEL, FL: G2, BL: G1, damage: 2, energy: 3, deck: [ALBELLINA], soul: 0 };
  const t = scenario({ me, opp: { hand: 0 } })
    .battle()
    .attack('V', 'V')
    .yes();
  t.pick(ALBELLINA).to('FL').until('battle', 'option');
  expect(t.me.at('FL')).toBe(ALBELLINA);
});
