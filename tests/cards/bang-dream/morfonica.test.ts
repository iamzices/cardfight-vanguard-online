import { describe, expect, test } from 'vitest';
import { G1, G2, G3, type SideSetup, scenario } from '../../support/scenario.ts';

const METAMORPHOSIS = 'DZ-BT01/EX01';
const ILLUSIONARY = 'DZ-BT01/EX02';
const MYSELF = 'DZ-BT01/EX03';
const SUMMER_SKY = 'DZ-BT01/EX04';
const TOKO = 'DZ-BT01/EX06';
const NANAMI = 'DZ-BT01/EX07';
const TSUKUSHI = 'DZ-BT01/EX08';
const RUI = 'DZ-BT01/EX09';
const CRITICAL = 'DZ-BT01/EX22';
const FRONT = 'DZ-BT01/EX24';
const DAYLIGHT = 'DZ-BT01/EX36';
const FLY = 'DZ-BT01/EX37';
const YORUBE = 'DZ-BT01/EX38';
const HARUHIKAGE = 'DZ-BT01/EX39';
const HEKITEN = 'DZ-BT01/EX40';
const MAYOIUTA = 'DZ-BT01/EX41';

describe('Incomplete Metamorphosis, Mashiro Kurata', () => {
  /** An attack of the opponent on her, with a Morfonica rear-guard that could take it. */
  const attacked = (from: 'FL' | 'V', me: SideSetup = {}) => {
    const t = scenario({
      me: { V: METAMORPHOSIS, FL: TOKO, FR: G2, hand: [METAMORPHOSIS, G3], ...me },
      opp: { V: G3, FL: G2 },
      active: 'opp',
      phase: 'battle',
      turn: 7,
    });
    return t.attack(from, 'V');
  };

  test('for a grade 3 Mashiro Kurata another Morfonica unit is attacked in her place', () => {
    const t = attacked('FL').yes();
    expect(t.ids(t.expect('guard').targets.map(({ uid }) => uid))).toEqual([TOKO]);
    expect(t.me.zone('drop')).toEqual([METAMORPHOSIS]);
    t.noGuard();
    expect([t.me.at('FL'), t.me.count('damage')]).toEqual([null, 0]);
  });

  test('that costs such a card, needs such a unit, and only works against rear-guards', () => {
    expect(attacked('FL', { hand: [ILLUSIONARY] }).asking.kind).toBe('option');
    expect(attacked('FL', { hand: [G3, MYSELF] }).asking.kind).toBe('guard');
    expect(attacked('V').asking.kind).toBe('guard');
    const alone = attacked('FL', { FL: G2 });
    expect(alone.expect('option').idle).toBe(true);
  });

  test('plays a Morfonica Music from the deck or drop, unless an order was played before', () => {
    const t = scenario({
      me: { V: METAMORPHOSIS, damage: 1, drop: [DAYLIGHT, MAYOIUTA], deck: [YORUBE, MAYOIUTA] },
    });
    t.act('V').choose('drop');
    expect(t.ids(t.expect('cards').from)).toEqual([DAYLIGHT]);
    t.pick(DAYLIGHT);
    expect([t.me.at('BC'), t.me.faceUpDamage, t.canAct('V')]).toEqual([DAYLIGHT, 0, false]);
    const late = scenario({ me: { V: METAMORPHOSIS, damage: 1, hand: [DAYLIGHT], drop: [YORUBE] } });
    expect(late.play(DAYLIGHT).canAct('V')).toBe(false);
  });
});

describe('Symphonic Illusionary World, Mashiro Kurata', () => {
  const ridden = (me: SideSetup = {}) =>
    scenario({
      me: { V: METAMORPHOSIS, hand: [ILLUSIONARY, CRITICAL], drop: [YORUBE], ...me },
      opp: { hand: [G3] },
      phase: 'ride',
    }).ride(ILLUSIONARY);

  test('activates persona ride, and plays Music from the drop zone', () => {
    const t = ridden();
    t.pick(YORUBE);
    expect([t.me.at('BC'), t.me.power('V'), t.me.count('hand')]).toEqual([YORUBE, 23_000, 2]);
  });

  test('stands up once for a trigger from hand, and hands the circle back at the end of the turn', () => {
    const t = ridden().until('main').battle().attack('V', 'V').noGuard().until('option').yes();
    expect([t.me.rested('V'), t.me.drive(), t.me.zone('soul')]).toEqual([
      false,
      1,
      [METAMORPHOSIS, CRITICAL],
    ]);
    t.attack('V', 'V').noGuard().expect('ride', 'opp');
    expect([t.me.at('V'), t.me.rested('V')]).toEqual([METAMORPHOSIS, true]);
    expect(t.me.zone('soul')).toEqual([CRITICAL, ILLUSIONARY]);
  });

  test('has none of that when she is placed in another way', () => {
    const t = ridden({ V: G3 });
    expect([t.expect('main').side, t.me.power('V')]).toEqual([0, 13_000]);
    t.battle().attack('V', 'V').noGuard();
    expect(t.until('battle', 'option').asking.kind).toBe('battle');
    t.endTurn();
    expect(t.me.at('V')).toBe(ILLUSIONARY);
  });
});

describe('Morfonica', () => {
  test('Summer Sky’s Harmony finds a grade 1 Morfonica Music on the way up', () => {
    const t = scenario({
      me: { V: 'DZ-BT01/EX05', hand: [SUMMER_SKY], deck: [DAYLIGHT, YORUBE, MAYOIUTA] },
      phase: 'ride',
      turn: 4,
    });
    t.ride(SUMMER_SKY).first(SUMMER_SKY);
    expect(t.ids(t.expect('cards').from)).toEqual([DAYLIGHT]);
  });

  test('Myself as Special finds any card of the band among seven, and Tsukushi one of Mashiro', () => {
    const top = [G1, YORUBE, TOKO, MYSELF, MAYOIUTA, CRITICAL, G2, METAMORPHOSIS];
    const t = scenario({ me: { V: SUMMER_SKY, hand: [MYSELF], deck: top }, phase: 'ride', turn: 4 });
    expect(t.ride(MYSELF).ids(t.expect('cards').from)).toEqual([YORUBE, TOKO, MYSELF]);
    const u = scenario({ me: { V: METAMORPHOSIS, damage: 1, hand: [TSUKUSHI], deck: top } });
    u.call(TSUKUSHI, 'BL').yes();
    expect(u.ids(u.expect('cards').from)).toEqual([MYSELF]);
    expect(u.me.faceUpDamage).toBe(0);
    // Whoever takes nothing gets the Counter-Blast back.
    expect(u.pick().until('main').me.faceUpDamage).toBe(1);
  });

  test('Toko gets stronger for the attack of Mashiro and for every trigger of the drive check', () => {
    const t = scenario({ me: { V: METAMORPHOSIS, FL: TOKO, FR: TOKO, deck: [CRITICAL, G1] } });
    t.battle().attack('V', 'V');
    expect([t.me.power('FL'), t.me.power('FR')]).toEqual([15_000, 10_000]);
    t.noGuard().trigger('FL', 'V').until('battle');
    expect([t.me.power('FL'), t.me.power('FR')]).toEqual([30_000, 10_000]);
  });

  test('Nanami calls a unit of which there is no other, for a trigger from soul or a Counter-Blast', () => {
    const t = scenario({
      me: { V: METAMORPHOSIS, FL: NANAMI, FR: RUI, soul: [CRITICAL, G1], damage: 1, drop: [RUI, TOKO, G2] },
    });
    t.act('FL').choose('Soul-Blast');
    expect(t.ids(t.expect('cards').from)).toEqual([RUI, TOKO]);
    t.pick(TOKO).to('BL');
    expect([t.me.at('BL'), t.me.zone('soul'), t.canAct('FL')]).toEqual([TOKO, [G1], false]);
    const twin = scenario({ me: { V: METAMORPHOSIS, FL: NANAMI, FR: RUI, damage: 1, drop: [RUI] } });
    twin.act('FL');
    expect([twin.asking.kind, twin.me.zone('drop')]).toEqual(['main', [RUI]]);
  });

  test('Tsukushi strengthens Morfonica when the whole band is there', () => {
    const band = { V: METAMORPHOSIS, FL: TOKO, FR: RUI, BL: NANAMI, BR: TSUKUSHI, BC: G1 };
    const whole = scenario({ me: band });
    expect([whole.me.power('V'), whole.me.power('FL'), whole.me.power('BC')]).toEqual([18_000, 15_000, 8000]);
    expect(scenario({ me: { ...band, BL: TSUKUSHI } }).me.power('FL')).toBe(10_000);
    expect(scenario({ me: { ...band, V: MYSELF } }).me.power('FL')).toBe(10_000);
    expect(scenario({ me: band, active: 'opp', turn: 7 }).me.power('FL')).toBe(10_000);
  });

  test('Rui takes Music back if some was played this turn', () => {
    const stage = {
      V: METAMORPHOSIS,
      FR: RUI,
      soul: 1,
      hand: [DAYLIGHT, CRITICAL],
      drop: [YORUBE, MAYOIUTA],
    };
    const t = scenario({ me: stage });
    t.play(DAYLIGHT).until('main').battle().attack('FR', 'V').yes();
    expect(t.me.zone('hand')).toContain(YORUBE);
    const silent = scenario({ me: stage }).battle().attack('FR', 'V');
    expect(silent.until('battle', 'option').asking.kind).toBe('battle');
  });

  test('Daylight strengthens the vanguard if it reveals a trigger', () => {
    const power = (top: string) => {
      const t = scenario({ me: { V: METAMORPHOSIS, hand: [DAYLIGHT], deck: [top] } }).play(DAYLIGHT);
      expect(t.me.zone('hand')).toEqual([top]);
      return t.me.power('V');
    };
    expect([power(CRITICAL), power(G2)]).toEqual([18_000, 13_000]);
  });

  test('fly with the night protects the rear-guards, also the one that it calls', () => {
    const t = scenario({
      me: { V: METAMORPHOSIS, FL: TOKO, FR: G2, hand: [FLY], drop: [RUI, G2] },
      opp: { hand: [G3] },
    });
    t.play(FLY);
    expect(t.ids(t.expect('cards').from)).toEqual([RUI]);
    t.pick(RUI).to('BL').until('main');
    expect((['V', 'FL', 'FR', 'BL'] as const).map((circle) => t.me.has(circle, 'resist'))).toEqual([
      false,
      true,
      false,
      true,
    ]);
    t.battle().endTurn().expect('ride', 'opp');
    expect(t.me.has('FL', 'resist')).toBe(true);
    const other = scenario({ me: { V: G3, FL: TOKO, hand: [FLY], drop: [RUI] } }).play(FLY);
    expect([other.asking.kind, other.me.has('FL', 'resist')]).toEqual(['main', false]);
  });

  test('Yorube no Sunny, Sunny makes it hard to guard against Mashiro, but not against others', () => {
    const t = scenario({
      me: { V: METAMORPHOSIS, FL: METAMORPHOSIS, hand: [YORUBE] },
      opp: { hand: [G1, G1] },
    });
    t.play(YORUBE).battle().attack('FL', 'V');
    expect([t.expect('guard').atLeast, t.attacking]).toEqual([1, 13_000]);
    t.noGuard().attack('V', 'V');
    expect([t.expect('guard').atLeast, t.attacking]).toEqual([2, 18_000]);
  });
});

const DISSONANCE = 'DZ-BT08/EX01';
const FORTE_TOKO = 'DZ-BT08/EX02';
const FORTE_NANAMI = 'DZ-BT08/EX03';
const FORTE_TSUKUSHI = 'DZ-BT08/EX04';
const FORTE_RUI = 'DZ-BT08/EX05';
const CONFLICTS = 'DZ-BT08/EX06';
const CAMP = 'DZ-BT08/EX24';
const MERRY = 'DZ-BT08/EX25';
const MUGEN = 'DZ-BT08/EX26';
const DIFFERENCE = 'DZ-BT08/EX27';
const ESORA = 'DZ-BT08/EX28';
const MIRAGE = 'DZ-BT08/EX29';

describe('Dissonance of a Hollow World, Mashiro Kurata', () => {
  /** She has come out of Today’s Merry go rounD, after a persona ride if there is one in hand. */
  const merry = (me: SideSetup = {}, opp: SideSetup = {}) => {
    const t = scenario({
      me: {
        V: METAMORPHOSIS,
        FL: FORTE_TOKO,
        BR: FORTE_NANAMI,
        hand: [METAMORPHOSIS, MERRY],
        deck: [G1, FORTE_RUI, DISSONANCE],
        drop: [],
        ...me,
      },
      opp,
      phase: 'ride',
    });
    t.ride(METAMORPHOSIS).until('main').play(MERRY);
    return t;
  };

  test('comes out of Today’s Merry go rounD with somebody else', () => {
    const t = merry();
    expect(t.ids(t.expect('cards').from)).toEqual([FORTE_RUI, DISSONANCE]);
    t.pick(FORTE_RUI).to('FR').pick(DISSONANCE);
    expect([t.me.at('FR'), t.me.at('V'), t.me.rested('V')]).toEqual([FORTE_RUI, DISSONANCE, false]);
    expect(t.me.zone('soul')).toContain(METAMORPHOSIS);
  });

  test('lets everybody attack from the back row, where the persona ride counts as well', () => {
    const t = merry();
    t.pick(FORTE_RUI).to('FR').pick(DISSONANCE).until('main');
    expect([t.me.power('BR'), t.me.power('FR')]).toEqual([8000, 20_000]);
    t.battle();
    expect([t.me.power('V'), t.me.power('FR'), t.me.power('BR')]).toEqual([28_000, 25_000, 23_000]);
    expect(t.expect('battle').attackers.map(({ uid }) => uid)).toContain(t.me.uid('BR'));
  });

  test('wants every unit to be another one of them, and the song on the circle', () => {
    const calm = (me: SideSetup, opp?: SideSetup) => {
      const t = merry(me, opp).pick(FORTE_RUI).to('FR').pick(DISSONANCE).until('main').battle();
      return [t.me.power('V'), t.me.power('BR')];
    };
    expect(calm({ BL: G1 })).toEqual([23_000, 8000]);
    expect(calm({ BL: FORTE_NANAMI })).toEqual([23_000, 8000]);
    expect(calm({}, { V: G2 })).toEqual([23_000, 8000]);
    const silent = scenario({ me: { V: DISSONANCE, FL: FORTE_TOKO } }).battle();
    expect(silent.me.power('FL')).toBe(10_000);
  });

  test('has the abilities of the Mashiro in her soul, and a trigger pays for them too', () => {
    const t = scenario({
      me: { V: DISSONANCE, soul: [METAMORPHOSIS], hand: [CRITICAL, G1], drop: [YORUBE], damage: 0 },
    });
    t.act('V').choose('drop').pick(YORUBE);
    expect([t.me.at('BC'), t.me.zone('soul')]).toEqual([YORUBE, [METAMORPHOSIS, CRITICAL]]);
    const both = scenario({
      me: { V: DISSONANCE, soul: [METAMORPHOSIS], hand: [CRITICAL], drop: [YORUBE], damage: 1 },
    });
    both.act('V').choose('Counter-Blast').choose('drop').pick(YORUBE);
    expect([both.me.faceUpDamage, both.me.count('hand')]).toEqual([0, 1]);
    expect(scenario({ me: { V: DISSONANCE, damage: 1, drop: [YORUBE] } }).canAct('V')).toBe(false);
  });

  test('is defended by her band as well', () => {
    const t = scenario({
      me: { V: DISSONANCE, soul: [METAMORPHOSIS], FL: TOKO, hand: [METAMORPHOSIS, G1] },
      opp: { FL: G2 },
      active: 'opp',
      phase: 'battle',
      turn: 7,
    });
    t.attack('FL', 'V').yes();
    expect(t.ids(t.expect('guard').targets.map(({ uid }) => uid))).toEqual([TOKO]);
  });
});

describe('Conflicts Hidden in Their Hearts', () => {
  const ridden = (forte: string, me: SideSetup = {}) => {
    const t = scenario({
      me: { V: MYSELF, hand: [CONFLICTS], deck: [forte, TOKO, DISSONANCE], drop: [], ...me },
      phase: 'ride',
      turn: 6,
    });
    t.ride(CONFLICTS);
    expect(t.ids(t.expect('cards').from)).toEqual([forte]);
    return t.pick(forte).until('main');
  };

  test('gives the circle to a member, who becomes a grade 3 with Twin Drive', () => {
    const t = ridden(FORTE_RUI);
    expect([t.me.at('V'), t.me.rested('V'), t.me.zone('order')]).toEqual([FORTE_RUI, false, [CONFLICTS]]);
    const { game } = t.match;
    const uid = t.me.uid('V');
    expect([game.grade(uid), t.me.power('V'), t.me.critical('V'), t.me.drive()]).toEqual([3, 13_000, 1, 2]);
  });

  test('stays in soul if nobody comes', () => {
    const t = scenario({ me: { V: MYSELF, hand: [CONFLICTS], deck: [G1], drop: [] }, phase: 'ride' });
    t.ride(CONFLICTS).until('main');
    expect([t.me.at('V'), t.me.count('order')]).toEqual([CONFLICTS, 0]);
  });

  test('plays a song that is made for the member, but none for another one', () => {
    expect(ridden(FORTE_RUI, { drop: [MUGEN, MIRAGE] }).me.at('BC')).toBe(MIRAGE);
    expect(ridden(FORTE_RUI, { drop: [MUGEN] }).me.at('BC')).toBe(null);
  });

  test('opens the next turns with a persona ride and a song, but no ride', () => {
    const t = scenario({
      me: { V: FORTE_TOKO, order: [CONFLICTS], hand: [CONFLICTS, G3, METAMORPHOSIS], drop: [MUGEN] },
      phase: 'ride',
      fresh: true,
    });
    t.yes();
    expect([t.me.power('V'), t.me.zone('soul')]).toEqual([23_000, [CONFLICTS]]);
    t.choose('drop').pick(MUGEN);
    expect(t.me.at('BC')).toBe(MUGEN);
  });

  test('takes away what is printed on the vanguard, but not what it gets', () => {
    const t = scenario({
      me: { V: FORTE_RUI, order: [CONFLICTS], FL: FORTE_TOKO, soul: 2, hand: [CRITICAL], drop: [YORUBE] },
    });
    expect(t.match.game.has(t.me.uid('V'), 'noOriginal')).toBe(true);
    // For the others she is a grade 3 vanguard of theirs.
    t.battle().attack('FL', 'V').yes().until('battle');
    expect(t.me.power('FL')).toBe(20_000);
    const silent = {
      order: [CONFLICTS],
      damage: 1,
      hand: [METAMORPHOSIS, CRITICAL],
      drop: [YORUBE],
      FL: TOKO,
    };
    for (const V of [METAMORPHOSIS, DISSONANCE]) {
      const u = scenario({ me: { ...silent, V, soul: [METAMORPHOSIS] } });
      expect([u.canAct('V'), u.me.power('V')]).toEqual([false, 13_000]);
      const attacked = { opp: { FL: G2 }, active: 'opp', phase: 'battle', turn: 7 } as const;
      const defence = scenario({ me: { ...silent, V, soul: [METAMORPHOSIS] }, ...attacked });
      expect(defence.attack('FL', 'V').asking.kind).toBe('guard');
    }
  });
});

describe('the members of Morfonica in DZ-BT08', () => {
  const stage = { V: DISSONANCE, soul: 3, energy: 3 };

  test('Toko comes back from the drop zone unless she is there already', () => {
    const t = scenario({ me: { ...stage, drop: [FORTE_TOKO] } });
    t.act(FORTE_TOKO).to('FL');
    expect([t.me.power('FL'), t.me.energy]).toEqual([15_000, 0]);
    expect(scenario({ me: { ...stage, FL: FORTE_TOKO, drop: [FORTE_TOKO] } }).expect('main').act).toEqual([]);
    const other = scenario({ me: { ...stage, V: METAMORPHOSIS, drop: [FORTE_TOKO] } });
    expect(other.expect('main').act).toEqual([]);
  });

  test('Nanami intercepts from the back row, and pays with a trigger or a Counter-Blast', () => {
    const t = scenario({ me: { ...stage, FL: FORTE_NANAMI, soul: [CRITICAL, G1], damage: 1 } });
    t.battle().attack('FL', 'V').yes().choose('Soul-Blast');
    expect([t.me.power('FL'), t.me.zone('soul'), t.me.faceUpDamage]).toEqual([13_000, [G1], 1]);
    const guard = scenario({
      me: { ...stage, BL: FORTE_NANAMI },
      active: 'opp',
      phase: 'battle',
      turn: 7,
    }).attack('V', 'V');
    expect(guard.ids(guard.expect('guard').intercept)).toEqual([FORTE_NANAMI]);
  });

  test('Tsukushi attacks from the back row after a trigger has strengthened another unit', () => {
    const attack = (power: 'FL' | 'BR') => {
      const t = scenario({
        me: { ...stage, FL: G2, BR: FORTE_TSUKUSHI, deck: [CRITICAL, G1] },
      });
      t.match.game.modify({ on: [t.me.uid('BR')], flags: ['attacksFromBack'] }, 'turn', 0);
      t.battle().attack('V', 'V').noGuard().trigger(power, 'V').until('battle');
      t.attack('BR', 'V').until('battle', 'ride');
      return t.me.power('BR');
    };
    expect(attack('FL')).toBe(18_000);
    // What it gets itself does not count.
    expect(attack('BR')).toBe(18_000);
  });

  test('Tsukushi takes back somebody else of the band, or a song', () => {
    const t = scenario({
      me: { ...stage, damage: 1, hand: [FORTE_TSUKUSHI], drop: [FORTE_TSUKUSHI, TOKO, YORUBE, MAYOIUTA, G1] },
    });
    t.call(FORTE_TSUKUSHI, 'BR').yes();
    expect(t.ids(t.expect('cards').from)).toEqual([TOKO, YORUBE]);
    expect(t.pick(TOKO).me.power('BR')).toBe(13_000);
  });

  test('Rui grows with the songs in the drop zone', () => {
    const attack = (drop: string[], pays = true) => {
      const t = scenario({ me: { ...stage, soul: 1, FR: FORTE_RUI, drop }, opp: { hand: [G1] } });
      t.battle().attack('FR', 'V');
      if (t.asking.kind === 'option') t[pays ? 'yes' : 'no']();
      if (t.asking.kind === 'option') t[pays ? 'yes' : 'no']();
      t.expect('guard');
      return [t.me.power('FR'), t.me.count('soul')];
    };
    expect(attack([])).toEqual([10_000, 1]);
    expect(attack([YORUBE, YORUBE, YORUBE])).toEqual([15_000, 1]);
    expect(attack([YORUBE, DAYLIGHT, MAYOIUTA])).toEqual([20_000, 0]);
  });

  test('Rui sends any card of the band from the deck to the drop zone', () => {
    const t = scenario({ me: { ...stage, hand: [FORTE_RUI], deck: [G1, TOKO, MAYOIUTA, YORUBE] } });
    t.call(FORTE_RUI, 'FR').yes();
    expect(t.ids(t.expect('cards').from)).toEqual([TOKO, YORUBE]);
    expect(t.pick(YORUBE).me.zone('drop')).toEqual([YORUBE]);
  });
});

describe('the songs of DZ-BT08', () => {
  /** The vanguard is a member who became a grade 3 by way of their conflicts, and the song has been played. */
  const sung = (song: string, V: string, me: SideSetup = {}, opp: SideSetup = {}) =>
    scenario({
      me: { V, order: [CONFLICTS], BC: song, hand: [V, G1], damage: 2, soul: 2, ...me },
      opp: { hand: [G1, G1], ...opp },
    }).battle();

  test.each([
    [MUGEN, FORTE_TOKO],
    [DIFFERENCE, FORTE_NANAMI],
    [ESORA, FORTE_TSUKUSHI],
    [MIRAGE, FORTE_RUI],
  ])('%s brings Mashiro as a booster for this turn, if its own member is the vanguard', (song, V) => {
    const t = scenario({ me: { V, order: [CONFLICTS], hand: [song], deck: [G1, DISSONANCE] } });
    t.play(song).pick(DISSONANCE).to('BL');
    const power = song === ESORA ? 23_000 : 18_000;
    expect([t.me.power('BL'), t.me.has('BL', 'boost')]).toEqual([power, true]);
    t.battle().endTurn().until('ride', 'main');
    expect([t.me.at('BL'), t.me.zone('drop').includes(DISSONANCE)]).toEqual([null, true]);
    const others = scenario({ me: { V: DISSONANCE, hand: [song] } });
    expect(others.expect('main').order).toEqual([]);
  });

  test('Today’s Merry go rounD gives Mashiro Triple Drive for a card of hers', () => {
    const t = scenario({ me: { V: DISSONANCE, BC: MERRY, hand: [METAMORPHOSIS, G3] }, opp: { hand: [G1] } });
    t.battle().attack('V', 'V').yes();
    expect([t.me.drive(), t.me.zone('soul').at(-1)]).toEqual([3, METAMORPHOSIS]);
    const other = scenario({
      me: { V: METAMORPHOSIS, BC: MERRY, hand: [METAMORPHOSIS] },
      opp: { hand: [G1] },
    });
    expect(other.battle().attack('V', 'V').asking.kind).toBe('guard');
  });

  test('MUGEN Reverberate! stands two rear-guards up and strengthens the vanguard', () => {
    const t = sung(MUGEN, FORTE_TOKO, { FL: TOKO, FR: RUI });
    t.attack('FL', 'V').until('battle').attack('FR', 'V').until('battle');
    t.attack('V', 'V').yes().pick('FL').yes().pick('FR');
    expect([t.me.rested('FL'), t.me.rested('FR'), t.me.power('V'), t.me.critical('V')]).toEqual([
      false,
      false,
      23_000,
      2,
    ]);
    const early = sung(MUGEN, FORTE_TOKO, { FL: TOKO }, { V: G2 });
    early.attack('FL', 'V').until('battle').attack('V', 'V').yes();
    expect([early.asking.kind, early.me.rested('FL')]).toEqual(['guard', false]);
  });

  test('Find my difference passes on to the vanguard what triggers give the others', () => {
    const checked = (trigger: string, to: 'FL' | 'FR') => {
      const t = sung(DIFFERENCE, FORTE_NANAMI, { FL: RUI, FR: FORTE_NANAMI, deck: [trigger, G1] });
      t.attack('V', 'V').yes().no().noGuard();
      if (t.asking.kind === 'trigger') t.trigger(to, to);
      t.until('battle');
      return (['FL', 'FR', 'V'] as const).map((at) => [t.me.power(at), t.me.critical(at)]);
    };
    expect(checked(CRITICAL, 'FL')).toEqual([
      [20_000, 2],
      [8000, 1],
      [23_000, 2],
    ]);
    expect(checked(CRITICAL, 'FR')).toEqual([
      [10_000, 1],
      [18_000, 2],
      [13_000, 1],
    ]);
    // A front trigger strengthens everybody, and the vanguard once more for the one who passes it on.
    expect(checked(FRONT, 'FL')).toEqual([
      [20_000, 1],
      [18_000, 1],
      [33_000, 1],
    ]);
  });

  test('Find my difference takes two of four cards for a card of Nanami', () => {
    const t = sung(DIFFERENCE, FORTE_NANAMI, { deck: [G1, G2, TOKO, RUI, G3] });
    t.attack('V', 'V').yes().yes();
    expect(t.expect('cards')).toMatchObject({ min: 2, max: 2 });
    expect(t.ids(t.expect('cards').from)).toEqual([G1, G2, TOKO, RUI]);
    t.pick(TOKO, RUI).until('guard');
    expect(t.me.zone('hand')).toEqual([G1, TOKO, RUI]);
    expect(t.me.zone('drop')).toEqual([FORTE_NANAMI]);
  });

  test('esora no clover strengthens the band, and brings a Tsukushi who attacks from the back row', () => {
    const t = sung(ESORA, FORTE_TSUKUSHI, { FL: TOKO, FR: G2, drop: [TSUKUSHI, RUI] });
    expect([t.me.power('FL'), t.me.power('FR'), t.me.power('V')]).toEqual([15_000, 10_000, 13_000]);
    t.attack('V', 'V').yes();
    expect(t.ids(t.expect('cards').from).toSorted()).toEqual([TSUKUSHI, FORTE_TSUKUSHI].toSorted());
    t.pick(TSUKUSHI).to('BR');
    if (t.asking.kind === 'option') t.no();
    expect([t.me.power('BR'), t.me.has('BR', 'attacksFromBack')]).toEqual([13_000, true]);
  });

  test('Phrasing Mirage counts the songs in the drop zone', () => {
    const attack = (drop: string[]) => {
      const t = sung(MIRAGE, FORTE_RUI, { FL: TOKO, FR: G2, drop });
      t.attack('V', 'V');
      if (t.asking.kind === 'option') t.yes();
      const power = t.me.power('V');
      t.noGuard();
      if (t.until('option', 'battle').asking.kind === 'option') t.yes();
      return [power, t.me.rested('V'), t.me.drive(), t.me.power('FL'), t.me.power('FR')];
    };
    const songs = [YORUBE, DAYLIGHT, MAYOIUTA, HARUHIKAGE, HEKITEN];
    expect(attack([])).toEqual([13_000, true, 2, 10_000, 10_000]);
    expect(attack([YORUBE, YORUBE, YORUBE])).toEqual([18_000, true, 2, 10_000, 10_000]);
    expect(attack(songs.slice(0, 3))).toEqual([18_000, false, 1, 10_000, 10_000]);
    expect(attack(songs)).toEqual([18_000, false, 1, 15_000, 10_000]);
  });
});

test('End of a Camp of Acceptance for the Five brings back five different units of the band', () => {
  const band = [TOKO, TOKO, NANAMI, TSUKUSHI, RUI, FORTE_TOKO];
  const t = scenario({
    me: { V: METAMORPHOSIS, deck: [CAMP, G1], drop: [...band, CRITICAL, YORUBE, 'DZ-BT01/EX16', G2] },
  });
  t.battle().attack('V', 'V').noGuard();
  if (t.asking.kind === 'trigger') t.trigger('V');
  expect(t.ids(t.expect('cards').from)).toEqual(band);
  expect(t.expect('cards')).toMatchObject({ min: 5, max: 5 });
  expect(() => t.pick(TOKO, TOKO, NANAMI, TSUKUSHI, RUI)).toThrow();
  t.pick(TOKO, NANAMI, TSUKUSHI, RUI, FORTE_TOKO);
  expect(t.me.zone('drop')).toContain(TOKO);
  expect(t.me.zone('hand')).toEqual(expect.arrayContaining([NANAMI, TSUKUSHI, RUI, FORTE_TOKO]));
});
