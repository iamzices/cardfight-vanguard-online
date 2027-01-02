import { describe, expect, test } from 'vitest';
import { G0, G1, G2, G3, scenario } from '../../support/scenario.ts';

const BRUNHILDE = 'D-TB02/001';
const LU_BU = 'D-TB02/004';
const LOKI = 'D-TB02/007';
const HERMES = 'D-TB02/008';
const THOR = 'D-TB02/009';
const ZEUS = 'D-TB02/010';
const OVER_OF_MEN = 'D-TB02/012';
const OVER_OF_GODS = 'D-TB02/013';
const MANIACAL = 'D-TB02/014';
const ALL_KNOWING = 'D-TB02/021';
const ARES = 'D-TB02/023';
const YOUNGEST = 'D-TB02/029';
const DESTRUCTION = 'D-TB02/031';
const BEAUTY = 'D-TB02/032';
const HEIMDALL = 'D-TB02/033';
const ODIN = 'D-TB02/034';
const ENCOUNTER_OF_MEN = 'D-TB02/038';
const ENCOUNTER_OF_GODS = 'D-TB02/039';
const FOLLOWER = 'D-TB02/065';
const RARING = 'D-TB02/066';
const FIXATED = 'D-TB02/067';
const FORSETI = 'D-TB02/069';
const SEEKING = 'D-TTD02/005';
const GOLL = 'D-TTD02/010';
const MOMENT = 'D-TTD02/011';

describe('God of Cunning, Loki', () => {
  test('calls the top card of the deck if it is a God', () => {
    const called = (top: string) =>
      scenario({ me: { V: THOR, hand: [LOKI], soul: 2, deck: [top] } })
        .call(LOKI, 'BL')
        .yes();
    expect(called(ARES).to('FL').me.at('FL')).toBe(ARES);
    const man = called(MANIACAL);
    expect([man.asking.kind, man.me.zone('deck')[0]]).toEqual(['main', MANIACAL]);
  });

  test('rests in the back row center to strengthen the front row rear-guards', () => {
    const fight = (me: object, V = G3) => scenario({ me: { V: THOR, FL: G2, ...me }, opp: { V } });
    const t = fight({ BC: LOKI }).act('BC');
    expect([t.me.power('FL'), t.me.power('V'), t.me.rested('BC')]).toEqual([15_000, 13_000, true]);
    expect(fight({ BL: LOKI }).canAct('BL')).toBe(false);
    expect(fight({ BC: LOKI }, G2).canAct('BC')).toBe(false);
  });
});

describe('Messenger of the Gods, Hermes', () => {
  test('soul-charges when he comes from hand to a God', () => {
    const called = (V: string) => scenario({ me: { V, hand: [HERMES] } }).call(HERMES, 'BL');
    expect(called(THOR).yes().me.count('soul')).toBe(1);
    expect(called(LU_BU).asking.kind).toBe('main');
  });

  test('calls a God from soul to the back row after his boost hit a vanguard', () => {
    const t = scenario({
      me: { V: G2, FL: G2, BL: HERMES, soul: [ARES, ZEUS, LOKI, G1] },
      opp: { V: G0 },
    });
    t.battle().attack('FL', 'V', true).until('option').yes().pick(G1);
    expect(t.ids(t.expect('cards').from)).toEqual([ARES, LOKI]);
    t.pick(ARES);
    expect(t.expect('circle').circles).toEqual(['BL', 'BC', 'BR']);
    expect(t.to('BR').me.at('BR')).toBe(ARES);
  });
});

describe('the over triggers', () => {
  const revealed = (trigger: string, me: object) =>
    scenario({ me: { V: THOR, ...me, deck: [trigger] }, opp: { hand: 1 } })
      .battle()
      .attack('V', 'V')
      .noGuard();

  test('strengthen the Men and Valkyries, or the Gods, of the front row and stand a rear-guard', () => {
    const rears = { FL: MANIACAL, FR: ARES, BL: BRUNHILDE, rested: ['FL' as const] };
    const men = revealed(OVER_OF_MEN, rears).until('trigger').trigger('V').pick('FL');
    expect([men.me.power('FL'), men.me.power('FR'), men.me.power('BL')]).toEqual([20_000, 10_000, 13_000]);
    expect(men.me.rested('FL')).toBe(false);
    const gods = revealed(OVER_OF_GODS, rears).until('trigger').trigger('FL').pick('FL');
    expect([gods.me.power('V'), gods.me.power('FR')]).toEqual([23_000, 20_000]);
  });

  test('give 100 million twice with The Moment History is Transformed', () => {
    const t = revealed(MOMENT, { FL: G2 }).until('trigger').trigger('V').pick('V');
    expect(t.me.power('V')).toBe(200_013_000);
  });
});

test('God of War, Ares draws a card and is stronger, for a God of grade 3', () => {
  const attack = (V: string) =>
    scenario({ me: { V, FL: ARES, damage: 1, soul: 1 }, opp: { hand: 1 } })
      .battle()
      .attack('FL', 'V');
  const t = attack(ZEUS).yes();
  expect([t.attacking, t.me.count('hand')]).toEqual([15_000, 1]);
  expect(attack(ALL_KNOWING).asking.kind).toBe('guard');
  expect(attack(BRUNHILDE).asking.kind).toBe('guard');
});

describe('the sentinels', () => {
  const guarded = (sentinel: string, others: string[]) =>
    scenario({ active: 'opp', phase: 'battle', me: { V: THOR, hand: [sentinel, ...others] } })
      .attack('V', 'V')
      .guard(sentinel)
      .yes();

  test('of grade 1 with 6000 power cost a second card while two are left in hand', () => {
    for (const sentinel of [YOUNGEST, ODIN]) {
      const two = guarded(sentinel, [G0, G1, G2]).pick(G0).pick(G1);
      expect([two.me.zone('hand'), two.expect('guard').targets[0]!.cannotBeHit]).toEqual([[G2], true]);
      const one = guarded(sentinel, [G0, G1]).pick(G0);
      expect([one.me.zone('hand'), one.expect('guard').targets[0]!.cannotBeHit]).toEqual([[G1], true]);
    }
  });

  test('cost one card with Göll of the trial deck', () => {
    const t = guarded(GOLL, [G0, G1, G2]).pick(G0);
    expect([t.me.zone('hand'), t.expect('guard').targets[0]!.cannotBeHit]).toEqual([[G1, G2], true]);
  });
});

test('the guardians are stronger for the vanguards they belong to, against grade 3', () => {
  const guarded = (V: string, guardian: string, opposing = G3) =>
    scenario({
      active: 'opp',
      phase: 'battle',
      me: { V, hand: [guardian, G3] },
      opp: { V: opposing },
    })
      .attack('V', 'V')
      .guard(guardian).defending - 13_000;
  expect([guarded(THOR, DESTRUCTION), guarded(LU_BU, DESTRUCTION)]).toEqual([10_000, 5000]);
  expect(guarded(THOR, DESTRUCTION, G2)).toBe(5000);
  for (const [men, gods, shield] of [
    ['D-TB02/040', 'D-TB02/041', 15_000],
    ['D-TB02/042', 'D-TB02/043', 5000],
  ] as const) {
    expect([guarded(LU_BU, men), guarded(THOR, men)]).toEqual([shield + 5000, shield]);
    expect([guarded(LU_BU, gods), guarded(THOR, gods)]).toEqual([shield, shield + 5000]);
  }
});

describe('Goddess of Beauty, Aphrodite', () => {
  test('rests for the attack of another God, and stands again when it hits a vanguard', () => {
    const t = scenario({ me: { V: THOR, FL: ARES, BC: BEAUTY, soul: 1 }, opp: { hand: 1 } });
    t.battle().attack('FL', 'V').yes();
    expect([t.attacking, t.me.rested('BC')]).toEqual([15_000, true]);
    t.noGuard().until('option').yes();
    expect([t.me.rested('BC'), t.me.count('soul')]).toEqual([false, 0]);
  });

  test('rests for nobody else, and does not stand again in the front row', () => {
    const t = scenario({ me: { V: THOR, FL: BEAUTY, FR: G2, soul: 1 }, opp: { V: G0, hand: 1 } });
    t.battle().attack('FR', 'V');
    expect(t.asking.kind).toBe('guard');
    expect(t.noGuard().until('option', 'battle').asking.kind).toBe('battle');
  });
});

test('Heimdall has both players counter-charge', () => {
  const t = scenario({ me: { V: THOR, hand: [HEIMDALL], spent: 2 }, opp: { spent: 2 } });
  t.call(HEIMDALL, 'BL');
  expect([t.asking.kind, t.me.faceUpDamage, t.opp.faceUpDamage]).toEqual(['main', 1, 1]);
});

test('Much Awaited Encounter goes into soul after its boost for 2000 power', () => {
  const boosted = (boost: string) =>
    scenario({ me: { V: LU_BU, FR: THOR, FL: G2, BL: boost } })
      .battle()
      .attack('FL', 'V', true)
      .until('option')
      .yes();
  const men = boosted(ENCOUNTER_OF_MEN).until('battle');
  expect([men.me.power('V'), men.me.zone('soul')]).toEqual([15_000, [ENCOUNTER_OF_MEN]]);
  const gods = boosted(ENCOUNTER_OF_GODS).until('battle');
  expect([gods.me.power('FR'), gods.me.zone('soul')]).toEqual([15_000, [ENCOUNTER_OF_GODS]]);
});

test('Follower, Hermes puts the top card into soul, or leaves it there', () => {
  const called = (V: string) => scenario({ me: { V, hand: [FOLLOWER], deck: [G2] } }).call(FOLLOWER, 'BL');
  expect(called(THOR).pick(G2).me.zone('soul')).toEqual([G2]);
  expect(called(THOR).pick().me.zone('deck')[0]).toBe(G2);
  expect(called(LU_BU).asking.kind).toBe('main');
});

test('Raring to Fight, Shiva is stronger in your turn for a God of grade 3', () => {
  const t = scenario({ me: { V: THOR, FL: RARING } });
  expect(t.me.power('FL')).toBe(15_000);
  expect(t.endTurn().until('ride').me.power('FL')).toBe(10_000);
  expect(scenario({ me: { V: ALL_KNOWING, FL: RARING } }).me.power('FL')).toBe(10_000);
  expect(scenario({ me: { V: LU_BU, FL: RARING } }).me.power('FL')).toBe(10_000);
});

test('Fixated Gaze, Aphrodite boosts a God with more power', () => {
  const attacking = (FL: string) =>
    scenario({ me: { V: THOR, FL, BL: FIXATED }, opp: { hand: 1 } })
      .battle()
      .attack('FL', 'V', true).attacking;
  expect([attacking(ARES), attacking(G2)]).toEqual([20_000, 18_000]);
});

test('God of Peace, Forseti draws a card for a hit on a vanguard', () => {
  const hit = (target: 'V' | 'FL', V = THOR) =>
    scenario({ me: { V, FL: FORSETI, soul: 2 }, opp: { V: G0, FL: G0 } })
      .battle()
      .attack('FL', target)
      .until('option', 'battle');
  expect(hit('V').yes().me.count('hand')).toBe(1);
  expect([hit('FL').asking.kind, hit('V', LU_BU).asking.kind]).toEqual(['battle', 'battle']);
});

test('Seeking the Strongest Opponent, Lü Bu is stronger with the boost of a Valkyrie', () => {
  const attacking = (BL: string) =>
    scenario({ me: { V: BRUNHILDE, FL: SEEKING, BL }, opp: { hand: 1 } })
      .battle()
      .attack('FL', 'V', true).attacking;
  expect([attacking('D-TTD02/003'), attacking(G1)]).toEqual([23_000, 18_000]);
});
