/** Faust VIII, Eliza, and what rises from the graves. */
import { describe, expect, test } from 'vitest';
import { G1, G2, G3, type SideSetup, scenario } from '../../support/scenario.ts';

const FAUST = 'D-TB03/094';
const OMINOUS = 'D-TB03/093';
const MADNESS = 'D-TB03/052'; // Inheriting Madness, Faust VIII
const BELOVED = 'D-TB03/011'; // Together with Beloved, Faust VIII
const MEPHISTO = 'D-TB03/031';
const LEGS = 'D-TB03/012'; // I'll Sacrifice These Legs for Her Sake, Faust VIII
const NECROMANCER = 'D-TB03/032';
const ELIZA = 'D-TB03/033'; // Beloved Wife, Eliza
const MANIFESTED = 'D-TTD03/009'; // Manifested Form, Eliza
const MINDLESS = 'D-TB03/141'; // Mindless Strike, Eliza
const GIANT = 'D-TB03/053';
const NECROMANCY = 'D-TB03/082';
const PET = 'D-TB03/095'; // Pet of the Faust Family, Frankensteiny
const SKELETON = 'D-TB03/168';
const YOH = 'D-TTD03/001';
const POWERED_UP = 'D-TB03/050'; // Powered Up, "Wooden Sword" Ryu

describe('the way to Faust', () => {
  test('digs for Eliza, and finds her in the drop as well', () => {
    const me = { V: FAUST, ride: [OMINOUS], hand: [G1], deck: [G2, G2, G2, G2, ELIZA], drop: [MINDLESS] };
    const t = scenario({ phase: 'ride', me }).ride(OMINOUS).first(OMINOUS);
    expect(t.ids(t.expect('cards').from)).toEqual([MINDLESS, ELIZA]);
    expect(t.pick(ELIZA).me.zone('hand')).toContain(ELIZA);
    expect(t.me.zone('drop')).toEqual([MINDLESS, G1, G2, G2, G2, G2]);
  });
  test('takes every Necromancy from the drop', () => {
    const me = {
      V: OMINOUS,
      ride: [MADNESS],
      hand: [G1],
      damage: 1,
      deck: [NECROMANCY, G2, G2, G2, G2],
      drop: [NECROMANCY],
    };
    const t = scenario({ phase: 'ride', me }).ride(MADNESS).yes().until('main');
    expect(t.me.zone('hand')).toEqual([NECROMANCY, NECROMANCY]);
    expect([t.me.zone('drop'), t.me.faceUpDamage]).toEqual([[G1, G2, G2, G2, G2], 0]);
  });
});

describe('Necromancy', () => {
  test('looks for Eliza when it is set', () => {
    const t = scenario({ me: { V: BELOVED, hand: [NECROMANCY], deck: [ELIZA, G2] } }).play(NECROMANCY);
    t.pick(ELIZA);
    expect([t.me.zone('order'), t.me.zone('hand'), t.me.zone('drop')]).toEqual([[NECROMANCY], [ELIZA], [G2]]);
  });
  test('raises as many skeletons as there are copies of it', () => {
    const me: SideSetup = { V: BELOVED, order: [NECROMANCY, NECROMANCY], drop: [G1, G1, G2, G3] };
    const t = scenario({ me });
    t.act(NECROMANCY).pick(G1, G1, G2);
    t.choose('2').to('FL').to('BL');
    expect([t.me.at('FL'), t.me.at('BL'), t.me.zone('drop')]).toEqual([SKELETON, SKELETON, [G3]]);
    expect([t.me.power('FL'), t.canAct(NECROMANCY)]).toEqual([5000, false]);
  });
  test('needs Faust as the vanguard to raise them', () => {
    const me = { V: YOH, FL: LEGS, order: [NECROMANCY], drop: 3 };
    expect(scenario({ me }).canAct(NECROMANCY)).toBe(false);
  });
});

describe('Together with Beloved', () => {
  test('charges, and calls another Eliza that is a normal unit', () => {
    const me = { V: BELOVED, FL: MANIFESTED, drop: [ELIZA, MINDLESS, G1], spent: 1 };
    const t = scenario({ me }).act('V');
    expect(t.ids(t.expect('cards').from)).toEqual([ELIZA]);
    t.pick(ELIZA).to('FL');
    expect([t.me.at('FL'), t.me.power('FL'), t.me.critical('FL')]).toEqual([ELIZA, 18_000, 1]);
    expect([t.me.faceUpDamage, t.me.zone('soul')]).toEqual([1, [MANIFESTED]]);
  });
  test('builds a Calcium Giant from three skeletons', () => {
    const me: SideSetup = {
      V: BELOVED,
      FL: SKELETON,
      BL: SKELETON,
      FR: SKELETON,
      order: [NECROMANCY, NECROMANCY],
      hand: [GIANT],
      damage: 1,
    };
    const t = scenario({ me });
    expect(t.expect('main').call).toEqual([]);
    t.act('V').pick(GIANT).to('FL');
    expect([t.me.at('FL'), t.me.at('BL'), t.me.at('FR')]).toEqual([GIANT, null, null]);
    expect([t.me.power('FL'), t.me.zone('drop')]).toEqual([23_000, []]);
    t.endTurn().until('main');
    expect([t.active, t.me.at('FL'), t.me.zone('drop')]).toEqual(['opp', null, [GIANT]]);
  });
});

describe('Mephisto E', () => {
  test('calls Eliza, and then takes the strength of every Eliza in the soul', () => {
    const me = { V: MEPHISTO, soul: [MANIFESTED, G1, G1], drop: [ELIZA] };
    const t = scenario({ me });
    const [call] = t.acts('V');
    t.act('V', call!.key).pick(G1, G1).to('FL');
    expect([t.me.power('FL'), t.me.zone('soul')]).toEqual([23_000, [MANIFESTED]]);
    t.act('V');
    expect([t.me.power('V'), t.me.zone('soul')]).toEqual([33_000, [MANIFESTED, ELIZA]]);
  });
  test('is ridden from a grade 3 Faust only', () => {
    const on = (V: string) => scenario({ phase: 'ride', me: { V, hand: [MEPHISTO] } }).asking.kind;
    expect([on(BELOVED), on(G3), on(MADNESS)]).toEqual(['ride', 'main', 'main']);
  });
});

describe('Beloved Wife', () => {
  test('stands again for three skeletons', () => {
    const me: SideSetup = { V: BELOVED, FL: ELIZA, BL: SKELETON, BC: SKELETON, FR: SKELETON, damage: 1 };
    const t = scenario({ me }).battle().attack('FL', 'V').until('option').yes();
    expect([t.me.rested('FL'), t.me.at('BL'), t.me.at('BC'), t.me.at('FR')]).toEqual([
      false,
      null,
      null,
      null,
    ]);
    const two = scenario({ me: { ...me, FR: G1 } })
      .battle()
      .attack('FL', 'V')
      .until('option', 'battle');
    expect(two.asking.kind).toBe('battle');
  });
});

test('Manifested Form boosts Faust better', () => {
  const boosted = (V: string) =>
    scenario({ me: { V, BC: MANIFESTED }, opp: { hand: 1 } })
      .battle()
      .attack('V', 'V', true).attacking;
  expect([boosted(BELOVED), boosted(YOH)]).toEqual([26_000, 21_000]);
});

describe('the other Fausts', () => {
  test('one calls a shaman from the drop for Yoh or Ryu', () => {
    const drop = [NECROMANCER, BELOVED, MEPHISTO, ELIZA, G1];
    const call = (V: string) => scenario({ me: { V, hand: [LEGS], drop, damage: 1 } }).call(LEGS, 'FL');
    const t = call(YOH).yes();
    expect(t.ids(t.expect('cards').from)).toEqual([NECROMANCER, BELOVED, MEPHISTO]);
    t.pick(NECROMANCER).to('BL');
    expect([t.me.at('BL'), t.me.faceUpDamage]).toEqual([NECROMANCER, 0]);
    expect(call(BELOVED).asking.kind).toBe('main');
    // No other than the Necromancer is of grade 2 or less.
    expect(call(POWERED_UP).yes().to('BL').me.at('BL')).toBe(NECROMANCER);
  });
  test('one calls Eliza behind him', () => {
    const t = scenario({ me: { FR: NECROMANCER, drop: [ELIZA], damage: 1 } }).act('FR');
    expect(t.expect('circle').circles).toEqual(['FR', 'BR']);
    expect(t.to('BR').me.at('BR')).toBe(ELIZA);
  });
  test('and digs for a little power', () => {
    const t = scenario({ me: { FR: NECROMANCER }, opp: { hand: 1 } })
      .battle()
      .attack('FR', 'V')
      .yes();
    expect([t.me.power('FR'), t.me.count('drop')]).toEqual([12_000, 2]);
  });
});

test('Frankensteiny takes a Faust and an Eliza', () => {
  const call = (V: string, deck: string[]) => scenario({ me: { V, hand: [PET], deck } }).call(PET, 'FL');
  const t = call(MADNESS, [ELIZA, LEGS]).pick(LEGS).pick(ELIZA);
  expect([t.me.zone('hand'), t.me.zone('drop')]).toEqual([[LEGS, ELIZA], []]);
  const u = call(MADNESS, [ELIZA, MINDLESS]).pick(MINDLESS);
  expect([u.me.zone('hand'), u.me.zone('drop')]).toEqual([[MINDLESS], [ELIZA]]);
  expect(call(YOH, [ELIZA, LEGS]).me.count('drop')).toBe(0);
});
