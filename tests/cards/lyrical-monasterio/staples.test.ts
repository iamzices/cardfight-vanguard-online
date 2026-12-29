import { describe, expect, test } from 'vitest';
import { G1, G2, G3, type SideSetup, scenario } from '../../support/scenario.ts';

const ESTERANZA = 'D-LBT01/023';
const GARVIERA = 'D-LBT01/025';
const SWEET = 'D-LBT02/011';
const YUIKA = 'D-LBT03/014';
const STREGA = 'D-LBT04/012';
const WISH = 'D-SS05/016';
const PRECIA = 'DZ-BT01/018';
const VALEFR = 'DZ-LBT01/013';
const ELDEEL = 'DZ-LBT02/016';
const STILLE_NACHT = 'DZ-LBT02/019';
const KAIRI = 'D-LTD01/001';

/** Your opponent attacks with a grade 3 rear-guard while you hold the given cards. */
const defend = (hand: string[], me: SideSetup = {}, opp: SideSetup = {}, from: 'FL' | 'V' = 'FL') =>
  scenario({
    active: 'opp',
    phase: 'battle',
    me: { hand: [...hand, G1], ...me },
    opp: { FL: G3, FR: G3, ...opp },
  }).attack(from, 'V');

test.each([ESTERANZA, GARVIERA])('%s strengthens all rear-guards on your turns for the fight', (over) => {
  const t = scenario({ me: { FL: G2, BL: G1, deck: [over] }, opp: { hand: 0 } });
  t.battle().attack('V', 'V').trigger('V').until('battle');
  expect([t.me.power('FL'), t.me.power('BL')]).toEqual([20_000, 18_000]);
  expect(t.me.zone('removed')).toEqual([over]);
  t.endTurn().until('main').expect('main', 'opp');
  expect(t.me.power('FL')).toBe(10_000);
  t.endTurn().until('main').expect('main', 'me');
  expect(t.me.power('FL')).toBe(20_000);
  // Seen as damage, it only does what every over trigger does.
  const damage = scenario({
    active: 'opp',
    phase: 'battle',
    me: { FL: G2, deck: [over] },
    opp: { FL: G3 },
  });
  damage.attack('FL', 'V').noGuard().trigger('V').until('main').expect('main', 'me');
  expect(damage.me.power('FL')).toBe(10_000);
});

test('Sweet×Sweet calls any unit from five cards', () => {
  const t = scenario({ me: { hand: [SWEET], damage: 1, deck: [G1, 'D-LBT01/103', G3] } });
  t.play(SWEET).pick(G3).to('FL');
  expect([t.me.at('FL'), t.me.zone('drop'), t.me.faceUpDamage]).toEqual([G3, [SWEET], 0]);
});

test('Stille Nacht helps more against a rear-guard, and most after a hit', () => {
  const rear = defend([STILLE_NACHT]).blitz(STILLE_NACHT);
  expect(rear.me.power('V')).toBe(33_000);
  const vanguard = defend([STILLE_NACHT], {}, {}, 'V').blitz(STILLE_NACHT);
  expect(vanguard.me.power('V')).toBe(23_000);
  const later = defend([STILLE_NACHT]).noGuard().attack('FR', 'V').blitz(STILLE_NACHT).choose(1);
  expect(later.me.power('V')).toBe(43_000);
});

test('Cooling Heart, Yuika grows with her column once per turn and takes the unit she boosted back', () => {
  const t = scenario({ me: { BL: YUIKA, hand: [G2, G2], soul: 1 } });
  t.call(G2, 'FR');
  expect(t.me.power('BL')).toBe(8000);
  t.call(G2, 'FL').yes();
  expect(t.me.power('BL')).toBe(13_000);
  t.battle().attack('FL', 'V', true).yes();
  expect([t.me.at('FL'), t.me.zone('hand')]).toEqual([null, [G2]]);
});

describe('One Night Witch, Strega', () => {
  test('needs a normal order, not a set order, and no unit may have called her', () => {
    const t = scenario({
      me: { hand: [SWEET, STREGA], damage: 2, soul: 1, deck: [G1, G2, SWEET] },
    });
    t.play(SWEET).pick(G2).to('BL').call(STREGA, 'FL').yes();
    const offered = t.ids(t.expect('cards').from);
    expect(new Set(offered)).toEqual(new Set([G1, ...(offered.includes(SWEET) ? [SWEET] : [])]));
    t.pick(G1).to('FR');
    t.battle().attack('FL', 'V').yes();
    expect(t.me.count('hand')).toBeGreaterThanOrEqual(1);
    const set = scenario({
      me: { V: 'D-LBT03/007', hand: ['D-LBT03/050', STREGA], damage: 2, soul: 1 },
    });
    set.play('D-LBT03/050').call(STREGA, 'FL').expect('main');
  });

  test('draws and gets +10000 only on the turn she arrives', () => {
    const t = scenario({ me: { hand: [STREGA], damage: 1 }, opp: { hand: 1 } });
    t.call(STREGA, 'FL').battle().attack('FL', 'V').yes();
    expect([t.me.power('FL'), t.me.count('hand')]).toEqual([20_000, 1]);
    const old = scenario({ me: { FL: STREGA, damage: 1 }, opp: { hand: 1 } });
    old.battle().attack('FL', 'V').expect('guard');
  });
});

test('What Color is Your Wish, Valsheblan recycles herself in the ride phase, and shines after a persona ride', () => {
  const t = scenario({
    phase: 'ride',
    me: { V: 'D-LTD01/003', ride: ['D-LTD01/002'], hand: [WISH], soul: 0 },
  });
  t.ride('D-LTD01/002', WISH).yes();
  expect([t.me.count('hand'), t.me.zone('deck').at(-1), t.me.count('soul')]).toEqual([1, WISH, 0]);
  const persona = scenario({
    phase: 'ride',
    me: { V: KAIRI, FL: G2, hand: [KAIRI, WISH], damage: 1 },
  });
  persona.ride(KAIRI).call(WISH, 'FR').yes();
  expect([persona.me.power('V'), persona.me.power('FL')]).toEqual([28_000, 25_000]);
  expect(scenario({ me: { hand: [WISH], damage: 1 } }).call(WISH, 'FR').asking.kind).toBe('main');
});

describe('Dazzle Bubble Paradise, Precia', () => {
  test('replaces herself when guarding from hand or discarded for a ride', () => {
    const t = defend([PRECIA], { energy: 3 }).guard(PRECIA).yes();
    expect([t.me.count('hand'), t.me.energy]).toEqual([2, 0]);
    const ride = scenario({
      phase: 'ride',
      me: { V: 'D-LTD01/003', ride: ['D-LTD01/002'], hand: [PRECIA], damage: 1 },
    });
    ride.ride('D-LTD01/002', PRECIA).yes();
    expect([ride.me.count('hand'), ride.me.faceUpDamage]).toEqual([1, 0]);
  });

  test('strengthens a rear-guard after a persona ride and takes it back at the end of the turn', () => {
    const t = scenario({
      phase: 'ride',
      me: { V: KAIRI, FL: G2, hand: [KAIRI, PRECIA], damage: 1 },
      opp: { hand: 0 },
    });
    t.ride(KAIRI).call(PRECIA, 'FR').yes().pick('FL');
    expect(t.me.power('FL')).toBe(25_000);
    t.endTurn();
    expect([t.me.at('FL'), t.me.at('FR')]).toEqual([null, PRECIA]);
  });
});

test('A Little Demonic Method, Valefr charges, draws, and likes a persona ride', () => {
  const t = scenario({ me: { V: KAIRI, hand: [VALEFR], damage: 1 }, opp: { hand: 1 } });
  t.call(VALEFR, 'FL').yes().yes();
  expect([t.me.count('soul'), t.me.count('hand'), t.me.faceUpDamage]).toEqual([1, 1, 0]);
  t.battle().attack('FL', 'V');
  expect(t.me.power('FL')).toBe(10_000);
  const twin = scenario({ me: { V: KAIRI, FL: VALEFR, soul: [KAIRI] }, opp: { hand: 1 } });
  twin.battle().attack('FL', 'V');
  expect(twin.me.power('FL')).toBe(15_000);
  // DressUp shares the name.
  const dressed = scenario({
    me: { V: 'DZ-LBT02/003', FL: VALEFR, soul: ['D-LBT04/002'] },
    opp: { hand: 1 },
  });
  dressed.battle().attack('FL', 'V');
  expect(dressed.me.power('FL')).toBe(15_000);
});

test('Joyance Delivery, Eldeel boosts better after an order and leaves for a card', () => {
  const t = scenario({
    me: { BC: ELDEEL, hand: [SWEET], damage: 1, deck: ['D-LBT02/011'] },
    opp: { hand: 1 },
  });
  t.play(SWEET).pick().battle().attack('V', 'V', true);
  expect(t.me.power('BC')).toBe(13_000);
  t.noGuard().until('option').yes();
  expect([t.me.zone('soul'), t.me.at('BC')]).toEqual([[ELDEEL], null]);
  const idle = scenario({ me: { BC: ELDEEL, FL: G2 }, opp: { hand: 0 } });
  idle.battle().attack('V', 'V', true).until('battle', 'option').expect('battle');
  const dressed = scenario({ me: { V: 'DZ-LBT02/003', BC: ELDEEL }, opp: { hand: 0 } });
  dressed.battle().attack('V', 'V', true).yes();
  expect(dressed.me.zone('soul')).toEqual([ELDEEL]);
});

test('Prism Pearl & Twinkle Powder lets Mermaids boost and strengthens one', () => {
  const [PRISM, KIYORA] = ['DZ-BT07/150', 'D-LTD01/002'];
  const t = scenario({ me: { order: [PRISM], BL: KIYORA, BR: G2, soul: 1 } });
  expect([t.me.has('BL', 'boost'), t.me.has('BR', 'boost')]).toEqual([true, false]);
  const power = t.me.power('BL');
  t.act(PRISM);
  expect(t.me.power('BL')).toBe(power + 5000);
  expect(t.expect('main').act).toEqual([]);
});

test('Snow & Sorrow counts as a Trick & Treat! that was played, even once it is shuffled into the deck', () => {
  const [FENELLE, TREAT, SNOW, STREGA] = ['DZ-LBT02/005', 'D-LBT04/091', 'DZ-LBT02/065', 'D-LBT04/012'];
  for (const called of [G1, STREGA]) {
    const me = { V: FENELLE, hand: [SNOW, TREAT], drop: [called], soul: 1, spent: 1 };
    const t = scenario({ me, opp: { FL: G1 } })
      .play(SNOW)
      .until('circle')
      .to('FL');
    // Strega looks at five cards and shuffles.
    if (called === STREGA) t.until('option').yes().pick();
    t.play(TREAT);
    // The second one of a turn draws a card and [Counter-Charge]s.
    expect([t.me.count('hand'), t.me.faceUpDamage, t.opp.at('FL')], called).toEqual([1, 1, G1]);
  }
});

test('after Lyrical ShootingStarS ☆ Special Issue only the original can be played, and no other Special Issue', () => {
  const [KYOUKA, SPECIAL_ISSUE, ORIGINAL] = ['D-LBT03/006', 'DZ-SS08/FFR18', 'D-LBT03/030'];
  const me = { V: KYOUKA, FL: G1, FR: G2, hand: [SPECIAL_ISSUE, SPECIAL_ISSUE, ORIGINAL], damage: 2 };
  const t = scenario({ me }).play(SPECIAL_ISSUE).until('main');
  expect(t.ids(t.expect('main').order)).toEqual([ORIGINAL]);
});
