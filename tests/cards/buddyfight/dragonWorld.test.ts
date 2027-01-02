import { describe, expect, test } from 'vitest';
import { act } from '#engine/abilities.ts';
import { card } from '../../support/card.ts';
import { G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const GAUGE_ZONE = 'D-PR/1241';
const DRAGON_EIN = 'DZ-TB01/128';
const GAO = 'DZ-TB01/001';
const TASUKU = 'DZ-TB01/002';
const FIFTH_OMNI = 'DZ-TB01/003';
const DISPERSAL = 'DZ-TB01/004';
const JACKKNIFE = 'DZ-TB01/005';
const BURN_ENERGY = 'DZ-TB01/006';
const DRUM = 'DZ-TB01/007';
const PISARO = 'DZ-TB01/008';
const YAMIGEDO = 'DZ-TB01/018';
const DRUM_THE_FUTURE = 'DZ-TB01/021';
const THUNDER_STORM = 'DZ-TB01/022';
const BLUE_SKY = 'DZ-TB01/023';
const CAGLIOSTRO = 'DZ-TB01/024';
const JACKKNIFE_GIFT = 'DZ-TB01/025';
const DRAGOWISDOM = 'DZ-TB01/026';
const GOLD_RITTER = 'DZ-TB01/028';
const SUN_FIST = 'DZ-TB01/029';
const CRIMSON_BATTLER = 'DZ-TB01/047';
const THUNDER_KNIGHTS = 'DZ-TB01/049';
const BLUE_DRAGON_SHIELD = 'DZ-TB01/053';
const GARGANTUA_PUNISHER = 'DZ-TB01/054';
const THOUSAND_RAPIER = 'DZ-TB01/081';
const CIRCLEKNIFE = 'DZ-TB01/082';
const BABY = 'DZ-TB01/083';
const DRUM_SD = 'DZ-TB01/086';
const BOOMERANG = 'DZ-TB01/087';
const DRAGOBOND = 'DZ-TB01/090';

/** What lies beneath the unit on a circle as its Buddy Soul. */
const beneath = (t: Scenario, circle: 'FL' | 'FR' | 'BC'): string[] => {
  const { game } = t.match;
  const unit = game.unitAt(0, circle);
  return t.ids(game.s.players[0].gauge.filter((uid) => game.card(uid).gauge?.of === unit));
};
const rich: SideSetup = { gauges: { gauge: 1 }, crest: [GAUGE_ZONE] };

test('Tasuku Ryuenji strengthens his Jackknives and lets one stand in his first battle', () => {
  const t = scenario({
    me: { V: TASUKU, FL: JACKKNIFE, FR: G2, damage: 2, rested: ['FL'] },
    opp: { V: G3 },
  });
  expect([t.me.power('FL'), t.me.power('FR')]).toEqual([15_000, 10_000]);
  t.battle().attack('V', 'V').yes();
  expect(t.me.rested('FL')).toBe(false);
});

describe('Fifth Omni Dragon Lord, Drum', () => {
  test('retires a unit in the front row for a gauge when it attacks a vanguard of grade 3', () => {
    const attacked = (vanguard: string): Scenario =>
      scenario({ me: { ...rich, V: GAO, FL: FIFTH_OMNI }, opp: { V: vanguard, FL: G2, BL: G1 } })
        .battle()
        .attack('FL', 'V');
    const t = attacked(G3).yes();
    expect([t.opp.at('FL'), t.opp.at('BL'), t.me.power('FL')]).toEqual([null, G1, 20_000]);
    expect(attacked(G2).asking.kind).not.toBe('option');
  });

  test('takes a card from the hand of the opponent when damage is checked, unless there is another', () => {
    const struck = (me: SideSetup): number => {
      const t = scenario({ active: 'opp', me: { V: GAO, ...me }, opp: { V: G3, hand: [G1, G2] } });
      return t.battle().attack('V', 'V').noGuard().until('battle', 'main').opp.count('hand');
    };
    const drawn = struck({});
    expect(struck({ FL: FIFTH_OMNI })).toBe(drawn - 1);
    expect(struck({ FL: FIFTH_OMNI, FR: FIFTH_OMNI })).toBe(drawn);
    expect(struck({ BL: FIFTH_OMNI })).toBe(drawn);
    expect(struck({ V: TASUKU, FL: FIFTH_OMNI })).toBe(drawn);
  });
});

describe('Jackknife "Dispersal"', () => {
  test('is stronger with a Jackknife beneath it', () => {
    const power = (below: string): number =>
      scenario({ me: { V: GAO, FL: DISPERSAL, buddySoul: { FL: [below] } } }).me.power('FL');
    expect([power(JACKKNIFE), power(G2)]).toEqual([15_000, 10_000]);
  });

  test('gets [Critical] when Tasuku lets it stand, and [Power] if he is armed with Gold Ritter', () => {
    const stood = (arms: string[]): [number, number] => {
      const me = { V: TASUKU, FL: DISPERSAL, rested: ['FL'], damage: 1, arms } satisfies SideSetup;
      const t = scenario({ me }).battle().attack('V', 'V').yes();
      return [t.me.critical('FL'), t.me.power('FL')];
    };
    expect([stood([]), stood([GOLD_RITTER])]).toEqual([
      [2, 15_000],
      [2, 20_000],
    ]);
  });
});

test('Jackknife "Burn Energy" draws a card and brings two gauges', () => {
  const t = scenario({
    me: { ...rich, V: TASUKU, FL: JACKKNIFE, hand: [BURN_ENERGY], drop: [G1], deck: [G2, G3], damage: 1 },
  });
  t.call(BURN_ENERGY, 'FL').yes();
  // The unit beneath it is kept among the gauges.
  expect([t.me.zone('hand'), t.me.zone('drop'), t.me.count('gauge')]).toEqual([[G2], [], 1 + 2 + 1]);
  // Tasuku gives 5000 to every Jackknife, and it gives itself as much.
  expect(t.me.power('FL')).toBe(20_000);
});

test('Drum Bunker Dragon goes beneath another Drum, and gives it [Power] and [Shield]', () => {
  const t = scenario({ me: { ...rich, V: GAO, FL: DRUM, deck: [DRUM, FIFTH_OMNI, G1] }, opp: { V: G3 } });
  t.act('FL');
  expect(t.ids(t.expect('cards').from)).toEqual([FIFTH_OMNI]);
  t.pick(FIFTH_OMNI);
  expect([t.me.at('FL'), beneath(t, 'FL'), t.me.power('FL')]).toEqual([FIFTH_OMNI, [DRUM], 15_000]);
});

describe('Dragon Knight, Pisaro', () => {
  test('draws a card, and stands again for the battles of an armed vanguard or next to Yamigedo', () => {
    const drew = (me: SideSetup): boolean => {
      const t = scenario({ me: { V: GAO, FL: PISARO, ...me } }).act('FL');
      expect([t.me.count('hand'), t.me.rested('FL')]).toEqual([1, true]);
      return t.battle().me.rested('FL');
    };
    expect([drew({}), drew({ BL: YAMIGEDO }), drew({ arms: ['DZ-TB01/044'] })]).toEqual([true, false, false]);
  });

  test('works in the front row only, and cannot be moved after that', () => {
    const mover = card([act('RC', {}, (c) => c.shift(c.rears({ other: true })[0]!, 'BR'))]);
    expect(scenario({ me: { V: GAO, BL: PISARO } }).canAct('BL')).toBe(false);
    const t = scenario({ me: { V: GAO, FL: PISARO, FR: mover } });
    t.act('FL').act('FR');
    expect(t.me.at('FL')).toBe(PISARO);
  });
});

describe('Ultimate Neo Dragon, Drum the Future', () => {
  test('performs a drive check in its second battle of a turn that Gao Mikado begins with it', () => {
    const t = scenario({
      me: { V: GAO, FL: DRUM_THE_FUTURE, damage: 4, deck: 20 },
      opp: { V: G3, hand: [G1] },
    });
    expect(t.me.power('FL')).toBe(23_000);
    // It is at [Rest] now, so that Gao Mikado has to let it stand before it can attack by itself.
    t.battle().attack('V', 'V').yes().until('battle');
    expect(t.me.rested('FL')).toBe(false);
    const hand = t.me.count('hand');
    t.attack('FL', 'V').yes().yes().noGuard();
    expect(t.me.count('hand')).toBe(hand + 1);
  });

  test('does not get that ability with little damage', () => {
    const t = scenario({ me: { V: GAO, FL: DRUM_THE_FUTURE, damage: 3 }, opp: { V: G3 } });
    t.battle().attack('V', 'V').yes().until('battle').attack('FL', 'V');
    expect(t.asking.kind).not.toBe('option');
  });
});

test('Jackknife "Thunder Storm" retires a unit in the front row', () => {
  const t = scenario({
    me: { ...rich, V: TASUKU, FL: THUNDER_STORM, arms: [GOLD_RITTER] },
    opp: { FL: G2, BL: G1 },
  });
  t.act('FL');
  expect([t.opp.at('FL'), t.opp.at('BL'), t.me.power('FL')]).toEqual([null, G1, 25_000]);
  expect(t.canAct('FL')).toBe(false);
});

describe('Blue Sky Knights, Drum Bunker Dragon', () => {
  test('draws a card for a [Counter-Blast], which Gao Mikado saves', () => {
    const called = (vanguard: string): boolean => {
      const t = scenario({ me: { ...rich, V: vanguard, hand: [BLUE_SKY], damage: 1, deck: [G1, G2] } });
      t.call(BLUE_SKY, 'FL').choose(0);
      if (t.asking.kind === 'option') t.yes();
      expect(t.me.zone('hand')).toEqual([G2]);
      return t.match.game.card(t.match.game.s.players[0].damage[0]!).up;
    };
    expect([called(GAO), called(G3)]).toEqual([true, false]);
  });

  test('brings a gauge or a soul when it attacks a vanguard of grade 3', () => {
    const t = scenario({ me: { ...rich, V: GAO, FL: BLUE_SKY }, opp: { V: G3 } });
    t.battle().attack('FL', 'V').yes().choose('Soul');
    expect([t.me.count('soul'), t.me.count('gauge')]).toEqual([1, 1]);
  });
});

test('Dragon Knight, Cagliostro draws a card, but not for the second one of a turn', () => {
  const drawn = (me: SideSetup): number => {
    const t = scenario({ me: { V: GAO, hand: [CAGLIOSTRO, CAGLIOSTRO], ...me } });
    return t.call(CAGLIOSTRO, 'BL').call(CAGLIOSTRO, 'BR').me.count('hand');
  };
  expect([drawn({ order: [DRAGON_EIN] }), drawn({})]).toEqual([1, 0]);
});

describe('Jackknife Gift', () => {
  test('puts a Jackknife beneath another one and finds Gold Ritter', () => {
    const t = scenario({
      me: {
        V: TASUKU,
        FL: JACKKNIFE,
        FR: G2,
        hand: [JACKKNIFE_GIFT],
        drop: [BURN_ENERGY, G1],
        deck: [GOLD_RITTER],
      },
    });
    t.play(JACKKNIFE_GIFT).until('main');
    expect([beneath(t, 'FL'), t.me.zone('hand')]).toEqual([[BURN_ENERGY], [GOLD_RITTER]]);
  });

  test('becomes a gauge if the vanguard is armed with Gold Ritter', () => {
    const t = scenario({
      me: { V: TASUKU, hand: [JACKKNIFE_GIFT], arms: [GOLD_RITTER], crest: [GAUGE_ZONE] },
    });
    t.play(JACKKNIFE_GIFT);
    expect([t.me.zone('gauge'), t.me.count('hand')]).toEqual([[JACKKNIFE_GIFT], 1]);
    expect(scenario({ me: { V: GAO, hand: [JACKKNIFE_GIFT] } }).expect('main').order).toEqual([]);
  });
});

test('Dragowisdom is played from the drop zone with Gao Mikado or a Fifth Omni, and bound', () => {
  const playable = (me: SideSetup): number =>
    scenario({ me: { drop: [DRAGOWISDOM], ...me } }).expect('main').order.length;
  expect([playable({ V: GAO }), playable({ BC: FIFTH_OMNI }), playable({ V: TASUKU })]).toEqual([1, 1, 0]);
  const t = scenario({ me: { V: GAO, drop: [DRAGOWISDOM], deck: [G1, G2], crest: [GAUGE_ZONE] } });
  t.play(DRAGOWISDOM);
  expect([t.me.zone('bind'), t.me.zone('gauge'), t.me.zone('hand')]).toEqual([[DRAGOWISDOM], [G1], [G2]]);
});

test('Sun Fist, Sunshine Impact strengthens Gao Mikado and his Drums in the front row in his turn', () => {
  const me: SideSetup = { V: GAO, FL: DRUM, BL: DRUM, FR: JACKKNIFE, arms: [SUN_FIST] };
  const powers = (active: 'me' | 'opp'): number[] => {
    const t = scenario({ me, active });
    return (['V', 'FL', 'BL', 'FR'] as const).map((circle) => t.me.power(circle));
  };
  expect(powers('me')).toEqual([18_000, 15_000, 10_000, 10_000]);
  expect(powers('opp')).toEqual([13_000, 10_000, 10_000, 10_000]);
});

test('Crimson Battler, Drum Bunker Dragon gets [Critical] under Gao Mikado once a turn', () => {
  const critical = (vanguard: string): number => {
    const t = scenario({ me: { V: vanguard, FL: CRIMSON_BATTLER }, opp: { V: G3, hand: [G1] } });
    t.battle().attack('FL', 'V');
    if (t.asking.kind === 'option') t.yes();
    return t.me.critical('FL');
  };
  expect([critical(GAO), critical(TASUKU)]).toEqual([2, 1]);
});

test('Thunder Knights, Drum Bunker Dragon intercepts with more for each card beneath it', () => {
  const t = scenario({
    active: 'opp',
    me: { V: G3, FL: THUNDER_KNIGHTS, buddySoul: { FL: [G1, G2] }, hand: [G1] },
    opp: { V: G3 },
  });
  t.battle().attack('V', 'V').guard('FL');
  expect([t.defending, t.me.count('gauge')]).toEqual([13_000 + 5000 + 5000 + 2 * 5000, 2]);
  expect(t.noGuard().until('battle').me.count('gauge')).toBe(0);
});

test('Thunder Knights, Drum Bunker Dragon is stronger when it attacks a unit of grade 3', () => {
  const t = scenario({ me: { V: GAO, FL: THUNDER_KNIGHTS }, opp: { V: G3, FL: G2, hand: [G1] } });
  expect(t.battle().attack('FL', 'V').yes().attacking).toBe(15_000);
});

describe('Blue Dragon Shield', () => {
  const blocked = (damage: SideSetup): Scenario =>
    scenario({ active: 'opp', me: { V: G3, hand: [BLUE_DRAGON_SHIELD, G1, G2], ...damage }, opp: { V: G3 } })
      .battle()
      .attack('V', 'V')
      .blitz(BLUE_DRAGON_SHIELD)
      .pick(G1);
  const up = (t: Scenario): number =>
    t.match.game.s.players[0].damage.filter((uid) => t.match.game.card(uid).up).length;

  test('protects a unit, and turns damage face up if there is none left', () => {
    const t = blocked({ spent: 2 });
    expect([t.me.has('V', 'cannotBeHit'), up(t), t.me.zone('removed')]).toEqual([
      true,
      1,
      [BLUE_DRAGON_SHIELD],
    ]);
    expect(up(blocked({ damage: 1, spent: 1 }))).toBe(1);
  });
});

describe('Gargantua Punisher!!', () => {
  const ended = (damage: number, rides: boolean): Scenario => {
    const t = scenario({
      me: {
        ...rich,
        V: rides ? GAO : G3,
        hand: [GARGANTUA_PUNISHER, ...(rides ? [GAO] : [])],
        gauges: { gauge: 4 },
        damage: 1,
      },
      opp: { V: G3, damage },
      phase: 'ride',
      fresh: true,
    });
    if (t.asking.kind === 'option') t.no();
    if (rides) t.ride(GAO);
    return t.until('main').endTurn();
  };

  test('lets the vanguard attack once more after a persona ride, if the opponent has four damage', () => {
    const t = ended(4, true).yes();
    expect([t.me.count('gauge'), t.me.zone('drop').includes(GARGANTUA_PUNISHER)]).toEqual([0, true]);
    t.until('ride');
    expect(t.opp.count('damage')).toBe(5);
  });

  test('asks for both', () => {
    expect([ended(3, true).active, ended(4, false).active]).toEqual(['opp', 'opp']);
  });
});

test('Thousand Rapier Dragon gets [Critical] for a [Counter-Blast]', () => {
  const t = scenario({ me: { V: G3, FL: THOUSAND_RAPIER, damage: 1 }, opp: { V: G2, hand: [G1] } });
  expect(t.battle().attack('FL', 'V').yes().me.critical('FL')).toBe(2);
});

test('Circleknife Dragon gives way to a Jackknife from the drop zone', () => {
  const t = scenario({ me: { V: G3, FL: CIRCLEKNIFE, drop: [GOLD_RITTER, JACKKNIFE, DRUM] } }).act('FL');
  expect([t.me.at('FL'), t.me.zone('hand')]).toEqual([null, [JACKKNIFE]]);
});

describe('a small dragon in the drop zone', () => {
  const placed = (small: string, big: string): Scenario =>
    scenario({ me: { ...rich, V: G3, hand: [big], drop: [small], soul: [G1], FL: JACKKNIFE } }).call(
      big,
      'FL',
    );

  test('Jackknife Dragon "Baby" is called to the column of another Jackknife', () => {
    const t = placed(BABY, BURN_ENERGY).yes().to('BL');
    expect([t.me.at('BL'), t.me.count('soul')]).toEqual([BABY, 0]);
    const t2 = scenario({ me: { V: G3, hand: [BABY], drop: [BABY], soul: [G1] } }).call(BABY, 'FL');
    expect(t2.asking.kind).toBe('main');
  });

  test('Drum Bunker Dragon "SD" does the same for a Drum, or goes beneath it', () => {
    const t = () => scenario({ me: { ...rich, V: G3, hand: [DRUM], drop: [DRUM_SD], soul: [G1] } });
    const beside = t().call(DRUM, 'FR').yes().choose(1).to('BR');
    expect(beside.me.at('BR')).toBe(DRUM_SD);
    const under = t().call(DRUM, 'FR').yes().choose(0);
    expect(beneath(under, 'FR')).toContain(DRUM_SD);
  });
});

test('Boomerang Dragon returns to hand after a battle that it boosted or attacked in under Gao Mikado', () => {
  const fought = (vanguard: string, boost: boolean): string | null => {
    const t = scenario({
      me: { V: vanguard, FL: G2, BL: BOOMERANG, FR: BOOMERANG },
      opp: { V: G3 },
    }).battle();
    t.attack(boost ? 'FL' : 'FR', 'V', boost).until('battle');
    return t.me.at(boost ? 'BL' : 'FR');
  };
  expect([fought(GAO, true), fought(GAO, false), fought(TASUKU, true)]).toEqual([null, null, BOOMERANG]);
});

test('Dragobond strengthens a vanguard, or protects a rear-guard', () => {
  const attacked = (target: 'V' | 'FL'): Scenario =>
    scenario({
      active: 'opp',
      me: { V: G3, FL: G2, hand: [DRAGOBOND, G1], spent: 1 },
      opp: { V: G3 },
    })
      .battle()
      .attack('V', target)
      .blitz(DRAGOBOND);
  expect(attacked('V').choose(0).me.power('V')).toBe(33_000);
  const t = attacked('FL').choose(1);
  expect([t.me.has('FL', 'cannotBeHit'), t.match.game.card(t.match.game.s.players[0].damage[0]!).up]).toEqual(
    [true, true],
  );
});
