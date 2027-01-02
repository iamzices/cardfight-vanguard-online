import { describe, expect, test } from 'vitest';
import { G1, G2, G3, type SideSetup, scenario } from '../../support/scenario.ts';

/** Grade 3 with Skill30, grade 2 with Skill60, and grade 1 with Skill90: Hitting, Pinching, and Throwing each. */
const [TARANDUS, GIRAFFE, HERCULES] = ['D-BT13/EX01', 'D-BT13/EX02', 'D-BT13/EX03'] as const;
const [ELEPHANT, PARRY, NEPTUNE] = ['D-BT13/EX04', 'D-BT13/EX05', 'D-BT13/EX06'] as const;
const [FIVE_HORNED, FLAT, JAPANESE] = ['D-BT13/EX07', 'D-BT13/EX08', 'D-BT13/EX09'] as const;
const STARTER = 'D-BT13/EX10';
const [PUNCHES, BULL_LOCK, DRIVER] = ['D-BT13/EX11', 'D-BT13/EX12', 'D-BT13/EX13'] as const;
const [DRAGON_ATTACK, CLUTCH_HOLD, SIDESCREW] = ['D-BT13/EX14', 'D-BT13/EX15', 'D-BT13/EX16'] as const;
const [SUPER_DANGUN, SUPER_HUG, SUPER_TORNADO] = ['D-BT13/EX17', 'D-BT13/EX18', 'D-BT13/EX19'] as const;
const CREST = 'D-BT13/EX20';
/** Wishing for Man's Victory, Göll, a sentinel. */
const SENTINEL = 'D-TTD02/010';

/** Your front left unit, or the vanguard, attacks while these Attacks are ready. */
const fight = (me: SideSetup, opp: SideSetup = {}) =>
  scenario({
    me: { V: TARANDUS, crest: [CREST], ...me },
    opp: { V: G3, hand: 1, ...opp },
  })
    .battle()
    .attack(me.FL ? 'FL' : 'V', 'V');

describe('Mushiking: King of the Beetles Machine', () => {
  test('comes with a grade 1 <Mushi>, and brings an Attack of each kind and grade', () => {
    const t = scenario({
      phase: 'ride',
      me: {
        V: STARTER,
        ride: [FIVE_HORNED],
        hand: [SUPER_TORNADO, G1],
        deck: [PUNCHES, BULL_LOCK, DRAGON_ATTACK, CLUTCH_HOLD, G3],
      },
    });
    t.ride(FIVE_HORNED, G1).choose('deck');
    expect(t.ids(t.expect('cards').from)).toHaveLength(5);
    expect(() => t.pick(PUNCHES, DRAGON_ATTACK)).toThrow('do not go together');
    expect(() => t.pick(PUNCHES, BULL_LOCK)).toThrow('do not go together');
    t.pick(PUNCHES, CLUTCH_HOLD, SUPER_TORNADO);
    expect(t.me.zone('order')).toEqual([PUNCHES, CLUTCH_HOLD, SUPER_TORNADO]);
    expect(t.me.zone('hand')).toEqual([]);
  });

  test('lets nobody ride but <Mushi>', () => {
    const t = scenario({
      phase: 'ride',
      me: { V: ELEPHANT, crest: [CREST], hand: [G3, GIRAFFE] },
    });
    expect(t.ids(t.expect('ride').hand)).toEqual([GIRAFFE]);
  });

  test('keeps set orders from being played, and other abilities from putting them into the order zone', () => {
    // Sincere Confectioner, Viol finds a Flowering Sweet Shop.
    const [VIOL, SHOP] = ['DZ-SS01/024', 'DZ-SS01/025'];
    const called = (crest: string[]) => {
      const me = { V: TARANDUS, crest, hand: [VIOL, SHOP], soul: 1, deck: [SHOP] };
      const t = scenario({ me });
      const playable = t.ids(t.expect('main').order);
      t.call(VIOL, 'BL').yes().until('cards').pick(SHOP);
      return [playable, t.me.zone('order')];
    };
    expect(called([])).toEqual([[SHOP], [SHOP]]);
    expect(called([CREST])).toEqual([[], []]);
  });

  test('looks for a <Mushi> or an Attack once per turn', () => {
    const t = scenario({
      me: { V: TARANDUS, crest: [CREST], soul: 1, deck: [G1, G2, JAPANESE, SIDESCREW, G3, PUNCHES] },
    });
    t.act(CREST);
    expect(t.ids(t.expect('cards').from)).toEqual([JAPANESE, SIDESCREW]);
    t.pick(SIDESCREW);
    expect([t.me.zone('hand'), t.me.count('soul'), t.canAct(CREST)]).toEqual([[SIDESCREW], 0, false]);
  });

  test('rests an Attack for each attack of a <Mushi>, up to the grade of the vanguard', () => {
    const order = [PUNCHES, CLUTCH_HOLD, SUPER_DANGUN];
    const t = fight({ V: ELEPHANT, FL: FLAT, FR: JAPANESE, BL: G1, order }).yes();
    expect(t.ids(t.expect('cards').from)).toEqual([CLUTCH_HOLD, SUPER_DANGUN]);
    t.pick(SUPER_DANGUN).noGuard().until('battle').attack('FR', 'V').yes();
    // There is nothing to choose any more, and after that nothing to rest.
    t.until('battle').attack('V', 'V');
    expect(t.asking.kind).toBe('guard');
    const rested = () => t.match.game.s.players[0].order.map((uid) => t.match.game.card(uid).rest);
    expect(rested()).toEqual([false, true, true]);
    // They stand up again at the beginning of your next turn.
    t.until('main').endTurn().until('main');
    expect([t.active, ...rested()]).toEqual(['me', false, false, false]);
  });

  test('does nothing for the attack of anybody else', () => {
    expect(fight({ FL: G2, order: [PUNCHES] }).asking.kind).toBe('guard');
  });
});

describe('an Attack', () => {
  test('gives power for the Skill and for the Finishing Attack of the unit', () => {
    const power = (FL: string, attack: string) => fight({ FL, order: [attack] }).yes().attacking;
    // Skill60 and Pinching, Skill90 and Hitting, Skill90 and Throwing
    expect([power(PARRY, PUNCHES), power(PARRY, BULL_LOCK), power(PARRY, SUPER_HUG)]).toEqual([
      15_000, 20_000, 15_000,
    ]);
    expect([power(FIVE_HORNED, CLUTCH_HOLD), power(FIVE_HORNED, DRAGON_ATTACK)]).toEqual([13_000, 18_000]);
    expect(power(JAPANESE, SUPER_TORNADO)).toBe(8000 + 15_000);
  });

  test('is no use to a unit that none of its lines is for', () => {
    // Skill30 and Hitting against "Skill50 or greater" and Throwing
    expect(fight({ order: [SIDESCREW] }).asking).toMatchObject({ kind: 'option', idle: true });
  });
});

describe('the Attacks of grade 3', () => {
  test('Machine Gun Punches stand the unit again, with less drive unless one more is discarded', () => {
    const punched = () =>
      fight({ order: [PUNCHES], hand: [PUNCHES, G1], damage: 1 }, { V: G3 })
        .yes()
        .until('option')
        .yes();
    const alone = punched().no();
    expect([alone.me.rested('V'), alone.me.drive('V'), alone.me.power('V')]).toEqual([false, 0, 23_000]);
    const both = punched().yes();
    expect([both.me.rested('V'), both.me.drive('V'), both.me.count('drop')]).toEqual([false, 1, 1]);
    expect(both.me.faceUpDamage).toBe(0);
  });

  test('Bull Lock keeps sentinels away, and holds two rear-guards', () => {
    const t = fight(
      { V: GIRAFFE, order: [BULL_LOCK], hand: [BULL_LOCK], damage: 1 },
      { FL: G2, FR: G2, BC: G1, rested: ['FL', 'FR'], hand: [SENTINEL, G1] },
    );
    t.yes().yes().yes().pick('FL', 'BC');
    const { hand, intercept } = t.expect('guard');
    expect(t.ids(hand)).toEqual([G1]);
    expect(intercept.map((uid) => t.match.game.card(uid).circle)).toEqual(['FR']);
    t.until('main');
    expect([t.opp.rested('FL'), t.opp.rested('FR')]).toEqual([true, false]);
  });

  test('Rolling Driver gives critical, and drive for one more', () => {
    const t = fight({ V: HERCULES, order: [DRIVER], hand: [DRIVER], damage: 1 })
      .yes()
      .yes();
    expect([t.me.critical('V'), t.me.drive('V')]).toEqual([2, 2]);
    expect(t.yes().me.drive('V')).toBe(3);
  });
});

describe('the Attacks of grade 2', () => {
  test('Dragon Attack retires a rear-guard, and another one for one more', () => {
    const t = fight(
      { FL: ELEPHANT, order: [DRAGON_ATTACK], hand: [DRAGON_ATTACK], soul: 1 },
      { FL: G2, FR: G2, BC: G1 },
    );
    t.yes().yes().pick('FR').yes().pick('BC');
    expect([t.opp.at('FL'), t.opp.at('FR'), t.opp.at('BC')]).toEqual([G2, null, null]);
  });

  test('Rolling Clutch Hold holds a rear-guard, and does so one more time for one more', () => {
    const t = fight(
      { FL: PARRY, order: [CLUTCH_HOLD], hand: [CLUTCH_HOLD], soul: 1 },
      { FL: G2, FR: G2, BC: G1, rested: ['FL', 'FR', 'BC'] },
    );
    t.yes().yes().pick('FL').yes().pick('BC');
    expect(t.expect('guard').intercept).toHaveLength(1);
    t.until('main');
    expect([t.opp.rested('FL'), t.opp.rested('FR'), t.opp.rested('BC')]).toEqual([true, false, true]);
  });

  describe('Sidescrew Throw', () => {
    const thrown = () =>
      fight(
        { FL: NEPTUNE, order: [SIDESCREW], hand: [SIDESCREW], soul: 1 },
        { V: G1, FL: G2, BL: G1, BR: G1 },
      );
    const attacked = (t: ReturnType<typeof fight>) =>
      t.expect('guard').targets.map(({ uid }) => t.match.game.card(uid).circle);

    test('throws the attack at a rear-guard in the back row', () => {
      const t = thrown().yes().yes();
      expect(t.expect('cards').from).toHaveLength(2);
      t.pick('BR').no();
      expect(attacked(t)).toEqual(['BR']);
      t.until('battle', 'main');
      expect([t.opp.at('BR'), t.opp.count('damage')]).toEqual([null, 0]);
    });

    test('battles the vanguard as well for one more', () => {
      const t = thrown().yes().yes().pick('BL').yes();
      expect(attacked(t)).toEqual(['BL', 'V']);
      t.until('battle', 'main');
      expect([t.opp.at('BL'), t.opp.count('damage')]).toEqual([null, 1]);
    });
  });
});

describe('the Attacks of grade 1', () => {
  test('Super Dangun retires all of the opposing rear-guards', () => {
    const t = fight(
      { FL: FIVE_HORNED, order: [SUPER_DANGUN], hand: [SUPER_DANGUN], damage: 2 },
      { FL: G2, BC: G1 },
    );
    t.yes();
    expect(t.me.power('FL')).toBe(23_000);
    t.yes();
    expect([t.opp.at('FL'), t.opp.at('BC'), t.me.faceUpDamage]).toEqual([null, null, 0]);
  });

  test('Super Kingfisher Hug holds the vanguard during the next stand phase', () => {
    const t = fight({ FL: FLAT, order: [SUPER_HUG], hand: [SUPER_HUG], damage: 2 }, { rested: ['V'] });
    t.yes().yes().until('main');
    expect([t.active, t.opp.rested('V')]).toEqual(['opp', true]);
  });

  test('Super Tornado Throw lets a rear-guard check for drive', () => {
    const t = fight({ FL: JAPANESE, order: [SUPER_TORNADO], hand: [SUPER_TORNADO], damage: 2, deck: [G2] });
    t.yes().yes().until('battle', 'main');
    expect(t.me.zone('hand')).toEqual([G2]);
  });
});
