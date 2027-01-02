import { describe, expect, test } from 'vitest';
import type { RearCircle } from '#engine';
import { act } from '#engine/abilities.ts';
import { card } from '../../support/card.ts';
import { G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const OBLIVIONIS = 'DZ-BT09/EX15';
const RESOLVE = 'DZ-BT09/EX16';
const SECRET = 'DZ-BT09/EX17';
const DESTINY = 'DZ-BT09/EX18';
const DOLORIS = 'DZ-BT09/EX19';
const MORTIS = 'DZ-BT09/EX20';
const TIMORIS = 'DZ-BT09/EX21';
const AMORIS = 'DZ-BT09/EX22';
const STAGE_DOLL = 'DZ-BT09/EX23';
const MUTSUMI = 'DZ-BT09/EX24';
const KILLKISS = 'DZ-BT09/EX45';
const CRUCIFIX = 'DZ-BT09/EX46';
const CAELESTIS = 'DZ-BT09/EX47';
const IMPRISONED = 'DZ-BT09/EX48';
const TANEBI = 'DZ-BT09/EX43';

const BAND = { V: OBLIVIONIS, FL: MORTIS, BL: AMORIS, FR: DOLORIS, BR: TIMORIS };
const isLocked = (t: Scenario, circle: RearCircle): boolean => t.match.game.isLocked(0, circle);

describe('Oblivionis the Noble', () => {
  test('plays a Music of the band from the deck or drop, unless an order was played before', () => {
    const t = scenario({ me: { V: OBLIVIONIS, damage: 1, drop: [TANEBI, CRUCIFIX], deck: [KILLKISS] } });
    t.act('V').choose('drop');
    expect(t.ids(t.expect('cards').from)).toEqual([CRUCIFIX]);
    t.pick(CRUCIFIX).until('main');
    expect([t.me.at('BC'), t.me.faceUpDamage]).toEqual([CRUCIFIX, 0]);
    const late = scenario({ me: { V: OBLIVIONIS, damage: 1, hand: [KILLKISS] } }).play(KILLKISS);
    expect(late.until('main').canAct('V')).toBe(false);
  });

  test('locks whoever has attacked or boosted, and unlocks all of them with her own attack', () => {
    const t = scenario({ me: { ...BAND, hand: [KILLKISS] } });
    t.play(KILLKISS).until('main').battle().attack('FL', 'V', true).until('battle');
    expect([isLocked(t, 'FL'), isLocked(t, 'BL'), isLocked(t, 'FR')]).toEqual([true, true, false]);
    t.attack('FR', 'V').until('battle');
    expect([isLocked(t, 'FR'), isLocked(t, 'BR')]).toEqual([true, false]);
    t.attack('V', 'V').until('battle');
    expect((['FL', 'BL', 'FR'] as const).map((circle) => isLocked(t, circle))).toEqual([false, false, false]);
    // They stand, and are locked again after their next attack.
    t.attack('FL', 'V', true).until('battle');
    expect([isLocked(t, 'FL'), isLocked(t, 'BL')]).toEqual([true, true]);
  });

  test('unlocks nobody before a Music of the band was played', () => {
    for (const hand of [[], [TANEBI]]) {
      const t = scenario({ me: { ...BAND, hand } });
      if (hand.length) t.play(TANEBI).until('main');
      t.battle().attack('FL', 'V').until('battle').attack('V', 'V').until('battle');
      expect(isLocked(t, 'FL')).toBe(true);
    }
  });

  test('leaves units of others and grade 4 units alone', () => {
    const t = scenario({ me: { V: OBLIVIONIS, FL: STAGE_DOLL, FR: G2, BR: TIMORIS } });
    t.battle().attack('FL', 'V').until('battle').attack('FR', 'V', true).until('battle');
    expect([isLocked(t, 'FL'), isLocked(t, 'FR'), isLocked(t, 'BR')]).toEqual([false, false, true]);
  });
});

describe('the way up to Oblivionis', () => {
  test('draws a card after going second', () => {
    const hand = (turn: number) =>
      scenario({ me: { V: DESTINY, hand: [SECRET] }, phase: 'ride', turn })
        .ride(SECRET)
        .until('main')
        .me.count('hand');
    expect([hand(2), hand(1)]).toEqual([1, 0]);
  });

  test('finds Music of grade 1, and a card of the band among seven', () => {
    const t = scenario({
      me: { V: DESTINY, hand: [SECRET], deck: [CRUCIFIX, KILLKISS, TIMORIS] },
      phase: 'ride',
      turn: 4,
    });
    t.ride(SECRET).first(SECRET);
    expect(t.ids(t.expect('cards').from)).toEqual([KILLKISS]);
    const top = [G1, TANEBI, CRUCIFIX, MUTSUMI, G2, G3, G1, TIMORIS];
    const u = scenario({ me: { V: RESOLVE, hand: [OBLIVIONIS], deck: top }, phase: 'ride' });
    expect(u.ride(OBLIVIONIS).ids(u.expect('cards').from)).toEqual([CRUCIFIX, MUTSUMI]);
  });
});

describe('the band of Oblivionis', () => {
  /** The unit on a circle has attacked, and the attack of the vanguard has unlocked it. */
  const unlocked = (from: 'FL' | 'FR', boost: boolean, me: SideSetup = {}, V = G3): Scenario =>
    scenario({ me: { ...BAND, hand: [KILLKISS], ...me }, opp: { V, FL: G1, hand: [G1] } })
      .play(KILLKISS)
      .until('main')
      .battle()
      .attack(from, 'V', boost)
      .until('battle')
      .attack('V', 'V')
      .yes();

  test('Doloris discards one of five cards of the deck in the main phase', () => {
    const t = scenario({ me: { V: OBLIVIONIS, hand: [DOLORIS], deck: [G1, MUTSUMI, G2] } });
    t.call(DOLORIS, 'FR').pick(MUTSUMI).until('main');
    expect(t.me.zone('drop')).toEqual([MUTSUMI]);
  });

  test('Doloris draws once unlocked, or drives with four cards in the damage zone', () => {
    const t = unlocked('FR', false, { damage: 3 }).until('battle');
    const before = t.me.count('hand');
    t.attack('FR', 'V').yes().until('battle');
    expect([t.me.count('hand') - before, t.me.faceUpDamage]).toEqual([1, 2]);
    const late = unlocked('FR', false, { damage: 4 }).until('battle');
    late.attack('FR', 'V').yes().expect('guard');
    expect([late.me.drive('FR'), late.me.faceUpDamage]).toEqual([1, 3]);
    const first = scenario({ me: { ...BAND, damage: 4 } }).battle();
    expect(first.attack('FR', 'V').until('battle', 'option').asking.kind).toBe('battle');
  });

  test('Mortis takes a card of the band for a vanguard of it', () => {
    const called = (V: string) =>
      scenario({ me: { V, hand: [MORTIS], damage: 1, deck: [G1, KILLKISS, TANEBI, TIMORIS] } }).call(
        MORTIS,
        'FL',
      );
    const t = called(OBLIVIONIS).yes();
    expect(t.ids(t.expect('cards').from)).toEqual([KILLKISS, TIMORIS]);
    expect(called(G3).asking.kind).toBe('main');
  });

  test('Mortis strengthens the rows of the band once unlocked', () => {
    const power = (t: Scenario) =>
      (['V', 'FL', 'FR', 'BL', 'BR'] as const).map((circle) => t.me.power(circle));
    const t = unlocked('FL', false).until('battle');
    expect(power(t)).toEqual([13_000, 15_000, 15_000, 18_000, 13_000]);
    expect(power(unlocked('FL', false, {}, G2).until('battle'))).toEqual([
      13_000, 15_000, 15_000, 13_000, 8000,
    ]);
  });

  test('Timoris calls another unit from the drop or bind zone, and only stays with the band', () => {
    const acted = (V: string) => {
      const t = scenario({
        me: { V, BR: TIMORIS, energy: 3, drop: [STAGE_DOLL, TIMORIS, KILLKISS], bind: [MUTSUMI, G3] },
      });
      t.act('BR');
      expect(t.ids(t.expect('cards').from)).toEqual([MUTSUMI, G3]);
      return t.pick(G3).to('FL').until('main');
    };
    const t = acted(OBLIVIONIS);
    expect([t.me.at('FL'), t.me.at('BR'), t.me.energy]).toEqual([G3, TIMORIS, 0]);
    expect(acted(G3).me.at('BR')).toBeNull();
    const low = scenario({ me: { V: G2, BR: TIMORIS, energy: 3, drop: [MUTSUMI] } });
    expect(low.canAct('BR')).toBe(false);
  });

  test('Timoris charges for two cards from soul once unlocked', () => {
    const t = unlocked('FR', true, { soul: 2, spent: 1 }).yes().until('battle');
    expect([t.me.count('soul'), t.me.faceUpDamage, t.me.power('BR')]).toEqual([0, 1, 13_000]);
    const early = unlocked('FR', true, { soul: 2, spent: 1 }, G2).yes().until('battle');
    expect([early.me.faceUpDamage, early.me.power('BR')]).toEqual([1, 8000]);
  });

  test('Amoris is strong on the left of the back row and on guard, and retires a unit once unlocked', () => {
    const power = (me: SideSetup, circle: RearCircle) => scenario({ me }).me.power(circle);
    expect(power({ V: OBLIVIONIS, BL: AMORIS }, 'BL')).toBe(13_000);
    expect(power({ V: OBLIVIONIS, BR: AMORIS }, 'BR')).toBe(8000);
    expect(power({ V: G3, BL: AMORIS }, 'BL')).toBe(8000);
    const t = scenario({
      me: { V: OBLIVIONIS, hand: [AMORIS, G1] },
      opp: { V: G3 },
      active: 'opp',
      phase: 'battle',
      turn: 7,
    });
    t.attack('V', 'V').guard(AMORIS);
    expect(t.defending).toBe(23_000);
    const u = unlocked('FL', true, { damage: 1 }).first(AMORIS).yes().until('battle');
    expect([u.opp.at('FL'), u.me.faceUpDamage]).toEqual([null, 0]);
  });
});

describe('the Music of Ave Mujica', () => {
  test('KiLLKiSS takes a card of the band out of five', () => {
    const t = scenario({
      me: { V: OBLIVIONIS, hand: [KILLKISS], deck: [G1, TANEBI, CRUCIFIX, G2, MORTIS, TIMORIS] },
    });
    expect(t.play(KILLKISS).ids(t.expect('cards').from)).toEqual([CRUCIFIX, MORTIS]);
  });

  test('Crucifix X calls a unit from the drop zone that is not there yet', () => {
    const played = (me: SideSetup) =>
      scenario({
        me: { V: OBLIVIONIS, hand: [CRUCIFIX], drop: [MORTIS, TIMORIS, G1, KILLKISS], ...me },
      }).play(CRUCIFIX);
    const t = played({});
    expect(t.ids(t.expect('cards').from)).toEqual([MORTIS, TIMORIS]);
    t.pick(MORTIS).to('FL');
    expect([t.me.at('FL'), t.asking.kind]).toEqual([MORTIS, 'main']);
    const again = played({ FR: MORTIS }).pick(MORTIS);
    expect([again.me.zone('drop'), again.asking.kind]).toEqual([[MORTIS, TIMORIS, G1, KILLKISS], 'main']);
    expect(played({ V: G3 }).asking.kind).toBe('main');
  });

  test('Crucifix X keeps the cards locked until the end of the next turn of the opponent', () => {
    const played = (pay: boolean) => {
      const t = scenario({ me: { ...BAND, hand: [CRUCIFIX, G1] }, opp: { hand: [G3] } }).play(CRUCIFIX);
      if (pay) t.yes().until('main');
      else t.no();
      return t.battle().attack('FL', 'V', true).until('battle').endTurn().until('ride');
    };
    const t = played(true);
    expect([t.asking.side, isLocked(t, 'FL'), isLocked(t, 'BL')]).toEqual([1, true, true]);
    t.answer({ kind: 'ride', uid: null }).endTurn().expect('main', 'me');
    expect([isLocked(t, 'FL'), isLocked(t, 'BL')]).toEqual([false, false]);
    expect(isLocked(played(false), 'FL')).toBe(false);
  });

  test('Musica Caelestis makes the vanguard stronger the more units were unlocked', () => {
    const fought = (me: SideSetup, attackers: RearCircle[], V = G3) => {
      const t = scenario({ me: { ...BAND, hand: [CAELESTIS], ...me }, opp: { V, hand: [G1] } });
      t.play(CAELESTIS).until('main').battle();
      for (const circle of attackers) {
        const boost = t.me.at(circle === 'FL' ? 'BL' : 'BR') !== null;
        t.attack(circle, 'V', boost).until('battle');
      }
      t.attack('V', 'V').yes().until('guard');
      return [t.me.critical('V'), t.me.drive()];
    };
    expect(fought({}, ['FL', 'FR'])).toEqual([2, 3]);
    expect(fought({}, ['FL', 'FR'], G2)).toEqual([2, 2]);
    expect(fought({}, ['FL'])).toEqual([2, 2]);
    expect(fought({ BL: undefined }, ['FL'])).toEqual([1, 2]);
    // Two cards with the same name are not different.
    expect(fought({ FR: MORTIS, BL: undefined, BR: undefined }, ['FL', 'FR'])).toEqual([1, 2]);
  });

  test('Imprisoned XII only lets Mutsumi and Mortis be called from then on', () => {
    const t = scenario({
      me: {
        V: OBLIVIONIS,
        hand: [IMPRISONED, TIMORIS, MUTSUMI],
        deck: [STAGE_DOLL],
        drop: [MORTIS, AMORIS],
        energy: 3,
      },
    });
    t.play(IMPRISONED).pick(STAGE_DOLL);
    expect(t.ids(t.expect('main').call)).toEqual([MUTSUMI]);
    t.act(IMPRISONED).to('FL');
    expect([t.me.at('FL'), t.me.energy, t.me.zone('drop')]).toEqual([MORTIS, 0, [AMORIS]]);
    // The abilities of other cards cannot call anybody else either.
    const caller = card([act('RC', {}, (c) => c.callFrom(c.drop(), { to: ['FL'] }))]);
    const called = [MORTIS, AMORIS].map((id) => {
      const me = { V: OBLIVIONIS, BL: caller, order: [IMPRISONED], drop: [id] };
      return scenario({ me }).act('BL').until('main').me.at('FL');
    });
    expect(called).toEqual([MORTIS, null]);
  });

  test('Imprisoned XII stays on its circle if nobody was ridden', () => {
    const t = scenario({ me: { ...BAND, hand: [IMPRISONED, TIMORIS] } })
      .play(IMPRISONED)
      .until('main');
    expect([t.me.at('V'), t.me.at('BC'), t.me.at('FR')]).toEqual([OBLIVIONIS, IMPRISONED, DOLORIS]);
    expect(t.ids(t.expect('main').call)).toEqual([TIMORIS]);
    const other = scenario({ me: { V: G3, hand: [IMPRISONED] } });
    expect(other.expect('main').order).toEqual([]);
  });
});

describe('A Stage Doll for You, Mortis', () => {
  test('is ridden by Imprisoned XII, which makes everybody else leave', () => {
    const t = scenario({
      me: { ...BAND, FR: MUTSUMI, hand: [IMPRISONED, STAGE_DOLL], deck: [G1, STAGE_DOLL], damage: 1 },
    });
    t.play(IMPRISONED).pick(STAGE_DOLL);
    expect([t.me.at('V'), t.me.rested('V'), t.me.at('BC')]).toEqual([STAGE_DOLL, false, null]);
    expect((['FL', 'FR', 'BL', 'BR'] as const).map((circle) => t.me.at(circle))).toEqual([
      MORTIS,
      MUTSUMI,
      null,
      null,
    ]);
    expect(t.me.zone('order')).toEqual([IMPRISONED]);
  });

  test('cannot be ridden from hand', () => {
    const t = scenario({ me: { V: OBLIVIONIS, hand: [STAGE_DOLL] }, phase: 'ride' });
    expect(t.asking.kind).toBe('main');
  });

  test('gets [Power] for Mutsumi and Mortis in the bind zone during your turn', () => {
    const power = (bind: string[], V = G3, active: 'me' | 'opp' = 'me') =>
      scenario({
        me: { V: STAGE_DOLL, FL: STAGE_DOLL, bind },
        opp: { V },
        active,
        turn: active === 'me' ? 6 : 7,
      });
    const both = (t: Scenario) => [t.me.power('V'), t.me.power('FL')];
    expect(both(power([MUTSUMI]))).toEqual([18_000, 18_000]);
    expect(both(power([MUTSUMI, MORTIS, AMORIS]))).toEqual([18_000, 18_000]);
    expect(both(power([MUTSUMI, MORTIS, STAGE_DOLL]))).toEqual([28_000, 28_000]);
    expect(both(power([MUTSUMI], G2))).toEqual([13_000, 13_000]);
    expect(both(power([MUTSUMI], G3, 'opp'))).toEqual([13_000, 13_000]);
  });

  test('stands up again for two of them from hand or the field', () => {
    const t = scenario({
      me: { V: STAGE_DOLL, FL: MUTSUMI, FR: AMORIS, hand: [MORTIS, TIMORIS, MUTSUMI, KILLKISS], damage: 1 },
    });
    t.battle().attack('V', 'V').until('option').yes();
    expect(t.ids(t.expect('cards').from).toSorted()).toEqual([MORTIS, MUTSUMI, MUTSUMI]);
    t.pick(MORTIS, 'FL');
    expect([t.me.rested('V'), t.me.drive(), t.me.faceUpDamage]).toEqual([false, 1, 0]);
    expect(t.me.zone('bind')).toEqual(expect.arrayContaining([MORTIS, MUTSUMI]));
    t.attack('V', 'V').until('battle', 'option', 'ride');
    expect(t.asking.kind).not.toBe('option');
  });

  test('pays no Counter-Blast for that in the turn of Imprisoned XII', () => {
    const t = scenario({ me: { ...BAND, FR: MUTSUMI, hand: [IMPRISONED], deck: [STAGE_DOLL] } });
    t.play(IMPRISONED).pick(STAGE_DOLL).until('main').battle().attack('V', 'V').until('option').yes();
    expect(t.me.rested('V')).toBe(false);
  });

  test('takes the place of Mortis the Obedient as soon as that one is unlocked', () => {
    const t = scenario({ me: { ...BAND, hand: [KILLKISS], drop: [STAGE_DOLL] }, opp: { hand: [G3] } });
    t.play(KILLKISS).until('main').battle().attack('FL', 'V').until('battle').attack('V', 'V').yes();
    t.first(STAGE_DOLL).yes();
    expect([t.me.at('FL'), t.me.rested('FL'), t.me.zone('bind')]).toEqual([STAGE_DOLL, false, [MORTIS]]);
    t.until('battle').endTurn().until('ride');
    expect([t.me.at('FL'), t.me.zone('bind')]).toEqual([null, [MORTIS, STAGE_DOLL]]);
  });
});

describe('"Mutsumi" of Many a Smile in the Audience', () => {
  test('gets more the more of them there are in the bind zone', () => {
    const t = (n: number) =>
      scenario({
        me: { V: OBLIVIONIS, BL: MUTSUMI, bind: [MORTIS, ...Array<string>(n - 1).fill(MUTSUMI), G1] },
      });
    const look = (n: number) => [
      t(n).me.has('BL', 'boost'),
      t(n).me.has('BL', 'interceptsFromBack'),
      t(n).me.power('BL'),
    ];
    expect(look(1)).toEqual([false, false, 10_000]);
    expect(look(2)).toEqual([true, false, 10_000]);
    expect(look(4)).toEqual([true, true, 10_000]);
    expect(look(6)).toEqual([true, true, 20_000]);
  });

  test('guards better with four of them there', () => {
    const shield = (bind: string[]) =>
      scenario({
        me: { V: OBLIVIONIS, hand: [MUTSUMI, G1], bind },
        active: 'opp',
        phase: 'battle',
        turn: 7,
      })
        .attack('V', 'V')
        .guard(MUTSUMI).me.shield;
    expect(shield([MORTIS, MORTIS, MUTSUMI])).toBe(5000);
    expect(shield([MORTIS, MORTIS, MUTSUMI, MUTSUMI])).toBe(10_000);
  });
});
