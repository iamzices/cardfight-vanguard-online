import { describe, expect, test } from 'vitest';
import { G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const LAYER = 'DZ-TBP01/031';
const LOCK = 'DZ-TBP01/032';
const MASKING = 'DZ-TBP01/033';
const PAREO = 'DZ-TBP01/034';
const CHU2 = 'DZ-TBP01/035';
const CORUSCATE = 'DZ-TBP01/061';
const INVADE_SHOW = 'DZ-TBP01/062';
const FIGHT_ADDICT = 'DZ-TBP01/063';
const LAYER_2 = 'DZ-TBP01/085';
const CHU2_1 = 'DZ-TBP01/086';
const DRIVE_YOUR_HEART = 'DZ-TBP01/045';

const REAR = ['FL', 'FR', 'BL', 'BR'] as const;
const resting = (t: Scenario): string[] => REAR.filter((circle) => t.me.at(circle) && t.me.rested(circle));

describe("LAYER [You've Always Been]", () => {
  test('plays three orders in a turn, all of them Music of the band with different names', () => {
    const hand = [CORUSCATE, INVADE_SHOW, FIGHT_ADDICT, FIGHT_ADDICT, DRIVE_YOUR_HEART];
    const t = scenario({ me: { V: LAYER, hand } });
    const orders = (): string[] => t.ids(t.expect('main').order);
    expect(orders()).toEqual([CORUSCATE, INVADE_SHOW, FIGHT_ADDICT, FIGHT_ADDICT]);
    t.play(FIGHT_ADDICT).pick();
    expect(orders()).toEqual([CORUSCATE, INVADE_SHOW]);
    // What was played before is bound as it makes room.
    t.play(INVADE_SHOW).yes();
    expect([t.me.at('BC'), t.me.zone('bind')]).toEqual([INVADE_SHOW, [FIGHT_ADDICT]]);
    t.play(CORUSCATE).no();
    expect([t.me.at('BC'), t.me.zone('drop'), orders()]).toEqual([CORUSCATE, [INVADE_SHOW], []]);
    // The last one leaves at the end of the turn.
    expect(t.endTurn().yes().me.zone('bind')).toEqual([FIGHT_ADDICT, CORUSCATE]);
  });
  test('stands one of the band for every two Music cards in the bind zone', () => {
    const me: SideSetup = { V: LAYER, FL: LOCK, FR: G2, BL: CHU2, BR: MASKING, damage: 1, rested: [...REAR] };
    const stood = (bind: string[], ...who: string[]): string[] => {
      const t = scenario({ me: { ...me, bind } })
        .battle()
        .attack('V', 'V')
        .yes();
      return resting(who.length ? t.pick(...who) : t);
    };
    const music = [DRIVE_YOUR_HEART, FIGHT_ADDICT, CORUSCATE, INVADE_SHOW];
    expect(stood(music, 'FL', 'BL')).toEqual(['FR', 'BR']);
    expect(stood(music.slice(1), 'BR')).toEqual(['FL', 'FR', 'BL']);
    expect(stood(music.slice(3))).toEqual([...REAR]);
    const t = scenario({ me: { ...me, bind: music.slice(3) } });
    expect(t.battle().attack('V', 'V').expect('option').idle).toBe(true);
  });
});

describe('LOCK [All-in]', () => {
  const music = [FIGHT_ADDICT, INVADE_SHOW, CORUSCATE];
  test('is stronger for bound Music of the band, and safe with three of them, in both turns', () => {
    for (const active of ['me', 'opp'] as const) {
      const seen = (bind: string[]): unknown[] => {
        const { me } = scenario({ active, me: { V: LAYER, FL: LOCK, bind } });
        return [me.power('FL'), me.has('FL', 'resist'), me.has('FL', 'cannotBeRetired')];
      };
      expect(seen([DRIVE_YOUR_HEART])).toEqual([10_000, false, false]);
      expect(seen([...music.slice(1), DRIVE_YOUR_HEART])).toEqual([15_000, false, false]);
      expect(seen(music)).toEqual([15_000, true, true]);
    }
  });
  test('guards with more shield', () => {
    const t = scenario({ active: 'opp', me: { V: LAYER, hand: [LOCK, G1], bind: [INVADE_SHOW] } });
    expect(t.battle().attack('V', 'V').guard(LOCK).me.shield).toBe(10_000);
  });
});

describe("CHU² [I Won't Leave You]", () => {
  const me: SideSetup = {
    V: LAYER_2,
    BL: CHU2,
    energy: 2,
    soul: 2,
    drop: [MASKING, FIGHT_ADDICT],
    deck: [LAYER, LOCK, INVADE_SHOW, CORUSCATE],
  };
  test('calls a unit of the band that her vanguard could ride, or takes Music that it could play', () => {
    const t = scenario({ me }).act('BL').choose('call').choose('deck');
    expect([t.me.energy, t.me.rested('BL')]).toEqual([0, true]);
    expect(t.ids(t.expect('cards').from)).toEqual([LOCK]);
    expect(t.pick(LOCK).to('FL').me.at('FL')).toBe(LOCK);
    const other = scenario({ me }).act('BL').choose('hand').choose('deck');
    expect(other.ids(other.expect('cards').from)).toEqual([INVADE_SHOW]);
  });
  test('brings MASKING, who can be paid for from the soul then', () => {
    const t = scenario({ me }).act('BL').choose('call').choose('drop').pick(MASKING).to('FL').yes();
    expect([t.me.count('soul'), t.me.count('hand')]).toEqual([0, 1]);
    // Anybody else who calls her has to pay with damage.
    const plain = scenario({ me: { ...me, hand: [MASKING] } }).call(MASKING, 'FR');
    expect(plain.expect('main')).toBeDefined();
    const paid = scenario({ me: { ...me, damage: 1, hand: [MASKING] } })
      .call(MASKING, 'FR')
      .yes();
    expect([paid.me.faceUpDamage, paid.me.count('soul'), paid.me.count('hand')]).toEqual([0, 2, 1]);
  });
  test('needs the back row left circle and LAYER', () => {
    expect(scenario({ me: { ...me, BL: G1, BR: CHU2 } }).canAct('BR')).toBe(false);
    expect(scenario({ me: { ...me, V: CHU2_1 } }).canAct('BL')).toBe(false);
  });
});

describe('PAREO [A Morning That Changed It All]', () => {
  const me: SideSetup = {
    V: LAYER,
    FL: LOCK,
    BL: CHU2,
    rested: ['BL'],
    hand: [INVADE_SHOW, CORUSCATE],
    drop: [PAREO, PAREO],
  };
  test('comes from the drop zone with Music of the band once a turn, and stands CHU²', () => {
    const t = scenario({ me }).play(INVADE_SHOW).first(PAREO).yes();
    expect(t.expect('circle').circles).toEqual(['FR', 'BR']);
    t.to('FR');
    expect([t.me.power('FR'), t.me.rested('BL'), t.me.drive()]).toEqual([15_000, false, 3]);
    t.play(CORUSCATE).no();
    expect([t.me.zone('drop'), t.expect('main').kind]).toEqual([[PAREO, INVADE_SHOW], 'main']);
  });
  test('stays there without a grade 3 vanguard or an open circle', () => {
    for (const other of [
      { ...me, V: LAYER_2 },
      { ...me, FR: G1, BR: G1 },
    ])
      expect(scenario({ me: other }).play(INVADE_SHOW).expect('main')).toBeDefined();
  });
});

test('CORUSCATE -DNA- stands CHU² and strengthens the band on the front row', () => {
  const me: SideSetup = { V: LAYER, FL: LOCK, FR: G2, BL: CHU2, rested: ['BL'], hand: [CORUSCATE] };
  const powers = (t: Scenario): number[] => (['FL', 'V', 'FR', 'BL'] as const).map((c) => t.me.power(c));
  const t = scenario({ me }).play(CORUSCATE).pick(CHU2);
  expect([powers(t), t.me.rested('BL')]).toEqual([[20_000, 23_000, 10_000, 8_000], false]);
  const early = scenario({ me, opp: { V: G2 } })
    .play(CORUSCATE)
    .pick();
  expect(powers(early)).toEqual([15_000, 18_000, 10_000, 8_000]);
});

test('!NVADE SHOW! gives drive to a vanguard of the band', () => {
  const drive = (V: string): number =>
    scenario({ me: { V, hand: [INVADE_SHOW] } })
      .play(INVADE_SHOW)
      .me.drive();
  expect([drive(LAYER_2), drive(LAYER), drive(G3)]).toEqual([2, 3, 2]);
});

describe('LAYER [Take My Hand]', () => {
  test('finds a card of the band when CHU² is placed', () => {
    const me = { V: LAYER_2, hand: [CHU2, CHU2], deck: [LOCK, G1, INVADE_SHOW, G1, G1, G1, G1, PAREO] };
    const t = scenario({ me }).call(CHU2, 'BL').yes();
    expect(t.ids(t.expect('cards').from)).toEqual([LOCK, INVADE_SHOW]);
    t.pick(LOCK);
    expect([t.me.zone('hand'), t.call(CHU2, 'BR').expect('main').kind]).toEqual([[CHU2, LOCK], 'main']);
  });
  test('may bind Music of the band, too', () => {
    const t = scenario({ me: { V: LAYER_2, hand: [INVADE_SHOW] } })
      .play(INVADE_SHOW)
      .endTurn()
      .yes();
    expect([t.me.zone('bind'), t.me.count('drop')]).toEqual([[INVADE_SHOW], 0]);
  });
});

test('CHU² [Uncontrollable Feelings] calls her later self from the soul, if that is not there yet', () => {
  const me: SideSetup = { V: LAYER_2, soul: [CHU2_1, G1], deck: [CHU2], drop: [CHU2] };
  const t = scenario({ me }).act(CHU2_1).pick(G1).choose('drop').pick(CHU2).to('BL');
  expect([t.me.at('BL'), t.me.zone('soul'), t.me.zone('drop')]).toEqual([CHU2, [CHU2_1], [G1]]);
  expect(scenario({ me: { ...me, FL: CHU2 } }).canAct(CHU2_1)).toBe(false);
  expect(scenario({ me: { ...me, V: CHU2_1 } }).canAct(CHU2_1)).toBe(false);
});
