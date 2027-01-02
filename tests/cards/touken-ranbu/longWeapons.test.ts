/** The swords of the kinds Ootachi, Naginata, and Yari, as rear-guards. */
import { describe, expect, test } from 'vitest';
import type { Circle } from '#engine';
import { G0, G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const ISHIKIRIMARU = 'D-TTD01/005';
const IWATOOSHI = 'D-TB01/011';
const HOTARUMARU = 'D-TB01/015';
const TONBOKIRI = 'D-TB01/027';
const TAROUTACHI = 'D-TB01/034';
const JIROUTACHI = 'D-TB01/035';
const NIHONGOU = 'D-TB01/036';
const OTEGINE = 'D-TB01/037';
const TOMOEGATA = 'D-TB01/077';
const SHIZUKAGATA = 'D-TB01/081';
const NENEKIRIMARU = 'D-TB01/085';
/** Their Kiwame forms. */
const IWATOOSHI_KIWAME = 'D-TB04/016';
const HOTARUMARU_KIWAME = 'D-TB04/017';
const TONBOKIRI_KIWAME = 'D-TB04/018';
const TAROUTACHI_KIWAME = 'D-TB04/019';
const JIROUTACHI_KIWAME = 'D-TB04/037';
const OTEGINE_KIWAME = 'D-TB04/038';
const TOMOEGATA_KIWAME = 'D-TB04/039';
const SHIZUKAGATA_KIWAME = 'D-TB04/040';
const ISHIKIRIMARU_KIWAME = 'D-TB04/059';
const NIHONGOU_KIWAME = 'D-TB04/060';
const OOCHIDORI = 'D-TB04/061';
const NINGENMUKOTSU = 'D-TB04/062';
/** In Ceremonial Attire. */
const ISHIKIRIMARU_ATTIRE = 'DZ-TB02/021';
const HOTARUMARU_ATTIRE = 'DZ-TB02/025';
const TOMOEGATA_ATTIRE = 'DZ-TB02/030';
const NIHONGOU_ATTIRE = 'DZ-TB02/050';
const SHIZUKAGATA_ATTIRE = 'DZ-TB02/053';
const TONBOKIRI_ATTIRE = 'DZ-TB02/089';
const OTEGINE_ATTIRE = 'DZ-TB02/106';

/** Vanguards with the crest of each kind. */
const WITH_OOTACHI: SideSetup = { V: 'D-TB04/059/changed', crest: ['D-TB04/096'] };
const WITH_YARI: SideSetup = { V: 'D-TB04/060/changed', crest: ['D-TB04/097'] };
const WITH_NAGINATA: SideSetup = { V: 'D-TB04/016/changed', crest: ['D-TB04/098'] };
/** It rests itself and another rear-guard for its cost. */
const JUZUMARU = 'D-TB01/003';

const attackWith = (me: SideSetup, opp: SideSetup = { hand: 1 }): Scenario =>
  scenario({ me, opp }).battle().attack('FL', 'V');
const powers = (t: Scenario, ...circles: Circle[]): number[] => circles.map((c) => t.me.power(c));
/** The circles of your opponent that are being attacked. */
const attacked = (t: Scenario): (Circle | null)[] =>
  t.expect('guard').targets.map(({ uid }) => t.match.game.card(uid).circle);

test('Ishikirimaru is stronger in your turn while no damage card is face up', () => {
  const power = (damage: number, active: 'me' | 'opp' = 'me'): number =>
    scenario({ active, me: { FL: ISHIKIRIMARU, damage, spent: 1 } }).me.power('FL');
  expect([power(1), power(0), power(0, 'opp')]).toEqual([13_000, 18_000, 13_000]);
});

describe('Iwatooshi', () => {
  const me = { FL: IWATOOSHI, BL: G1, BC: G1, BR: G0, FR: G1 };
  const opp = { FL: G2, FR: G1, BL: G3, BC: G1, hand: 1 };

  test('also battles all high rear-guards as it attacks the vanguard', () => {
    expect(attacked(attackWith(me, opp))).toEqual(['V', 'FL', 'BL']);
  });

  test('battles only one unit without four low units, or if it attacks a rear-guard', () => {
    expect(attacked(attackWith({ ...me, FR: G2 }, opp))).toEqual(['V']);
    expect(attacked(scenario({ me, opp }).battle().attack('FL', 'FL'))).toEqual(['FL']);
  });
});

describe('Hotarumaru', () => {
  test('comes with power, and more of it against a grade 3 vanguard', () => {
    const call = (V: string): number =>
      scenario({ me: { hand: [HOTARUMARU] }, opp: { V } })
        .call(HOTARUMARU, 'FL')
        .me.power('FL');
    expect([call(G3), call(G2)]).toEqual([20_000, 15_000]);
  });

  test('returns to your hand if it is retired in the turn of your opponent', () => {
    const t = scenario({ active: 'opp', me: { FL: HOTARUMARU, damage: 1 }, opp: { FR: G2 } });
    t.battle().attack('V', 'FL').yes();
    expect([t.me.zone('hand'), t.me.count('drop'), t.me.faceUpDamage]).toEqual([[HOTARUMARU], 0, 0]);
    // Another unit called to its circle retires it in your own turn.
    const mine = scenario({ me: { FL: HOTARUMARU, hand: [G1], damage: 1 } }).call(G1, 'FL');
    expect([mine.asking.kind, mine.me.zone('drop')]).toEqual(['main', [HOTARUMARU]]);
  });
});

test('Tonbokiri is stronger in your turn, and stands once if it rests for a cost', () => {
  const me = { FL: JUZUMARU, FR: TONBOKIRI, BL: JUZUMARU, damage: 2 };
  const t = scenario({ me }).act('FL').pick('FR').yes();
  expect([t.me.rested('FL'), t.me.rested('FR'), t.me.power('FR')]).toEqual([true, false, 15_000]);
  t.act('BL').until('main');
  expect(t.me.rested('FR')).toBe(true);
  expect(scenario({ me, active: 'opp' }).me.power('FR')).toBe(13_000);
});

test('Taroutachi and Jiroutachi are strong in your turn next to each other', () => {
  for (const [one, other] of [
    [TAROUTACHI, JIROUTACHI],
    [JIROUTACHI, TAROUTACHI],
  ] as const) {
    expect(powers(scenario({ me: { FL: one, BR: other } }), 'FL', 'BR')).toEqual([23_000, 23_000]);
    expect(powers(scenario({ active: 'opp', me: { FL: one, BR: other } }), 'FL')).toEqual([13_000]);
    // The Kiwame forms have another name.
    expect(powers(scenario({ me: { FL: one, BR: TAROUTACHI_KIWAME } }), 'FL')).toEqual([13_000]);
  }
});

test('Nihongou is strong in the first battle of the turn', () => {
  const t = attackWith({ FL: NIHONGOU, FR: NIHONGOU });
  expect(t.attacking).toBe(23_000);
  t.noGuard();
  expect(t.me.power('FL')).toBe(13_000);
  expect(t.attack('FR', 'V').attacking).toBe(13_000);
});

test('Otegine attacks a whole column of a grade 3 vanguard', () => {
  const me = { FL: OTEGINE };
  const opp = { FL: G2, BL: G1, BC: G1, hand: 1 };
  const column = scenario({ me, opp }).battle().attack('FL', 'FL');
  expect(attacked(column).sort()).toEqual(['BL', 'FL']);
  expect(attacked(attackWith(me, opp)).sort()).toEqual(['BC', 'V']);
  expect(attacked(attackWith(me, { ...opp, V: G2 }))).toEqual(['V']);
});

test('Tomoegata Naginata, Shizukagata Naginata, and Nenekirimaru pay for power', () => {
  const tomoegata = scenario({ me: { FL: TOMOEGATA, FR: G2, soul: 1 } })
    .act('FL')
    .pick('V', 'FR');
  expect(powers(tomoegata, 'V', 'FL', 'FR')).toEqual([15_000, 13_000, 12_000]);
  expect(tomoegata.canAct('FL')).toBe(false);

  expect(attackWith({ FL: SHIZUKAGATA, hand: 1, spent: 1 }).yes().attacking).toBe(28_000);
  attackWith({ FL: SHIZUKAGATA, hand: 1, damage: 1 }).expect('guard');

  const nenekirimaru = scenario({ me: { FL: NENEKIRIMARU, soul: 6 } });
  nenekirimaru.act('FL').until('main').act('FL').until('main');
  expect([nenekirimaru.me.power('FL'), nenekirimaru.me.count('soul')]).toEqual([43_000, 0]);
});

describe('Iwatooshi Kiwame', () => {
  test('is called or taken when the crest discards it', () => {
    const begin = (): Scenario => scenario({ me: { ...WITH_NAGINATA, deck: [IWATOOSHI_KIWAME] } }).battle();
    expect(begin().choose('Call').to('FL').me.at('FL')).toBe(IWATOOSHI_KIWAME);
    expect(begin().choose('hand').me.zone('hand')).toEqual([IWATOOSHI_KIWAME]);
  });

  test('draws and is stronger with nobody in front of it', () => {
    const me = { FL: IWATOOSHI_KIWAME, damage: 1, deck: [G0] };
    // The left column of one player lies opposite the right column of the other.
    const t = attackWith(me, { FL: G1, BR: G1, hand: 1 }).yes();
    expect([t.attacking, t.me.zone('hand')]).toEqual([18_000, [G0]]);
    attackWith(me, { FR: G1, hand: 1 }).expect('guard');
  });
});

describe('Hotarumaru Kiwame', () => {
  const me = { FL: HOTARUMARU_KIWAME, BL: G1, damage: 2 };

  test('rests a unit to stand after it has hit, and is stronger then', () => {
    const t = attackWith(me, {}).yes().until('battle');
    expect([t.me.rested('FL'), t.me.rested('BL'), t.me.power('FL')]).toEqual([false, true, 18_000]);
    // Once a turn
    expect(t.attack('FL', 'V').asking.kind).not.toBe('option');
  });

  test('is much stronger with the crest', () => {
    const t = scenario({ me: { ...WITH_OOTACHI, FL: HOTARUMARU_KIWAME, damage: 1 }, opp: { deck: 30 } });
    t.battle().attack('FL', 'V').expect('battle');
    // The crest stands a grade 3 rear-guard as the vanguard attacks.
    t.attack('V', 'V').yes().until('battle');
    expect([t.me.rested('FL'), t.me.power('FL')]).toEqual([false, 23_000]);
  });
});

describe('Tonbokiri Kiwame', () => {
  const me = { ...WITH_YARI, FL: TONBOKIRI_KIWAME, damage: 1, deck: [G0] };

  test('moves a unit behind the vanguard, then draws for a price', () => {
    const t = attackWith(me, { FL: G2, FR: G1, hand: 1 }).pick('FL').yes();
    expect([t.opp.at('FL'), t.opp.at('BC'), t.opp.at('FR')]).toEqual([null, G2, G1]);
    expect([t.attacking, t.me.zone('hand')]).toEqual([15_000, [G0]]);
  });

  test('moves nobody if there is no room, and draws all the same', () => {
    const t = attackWith(me, { FL: G2, BC: G1, hand: 1 }).until('option').yes();
    expect([t.opp.at('FL'), t.opp.at('BC'), t.me.zone('hand')]).toEqual([G2, G1, [G0]]);
  });

  test('does neither without the crest', () => {
    attackWith({ FL: TONBOKIRI_KIWAME, damage: 1 }, { FL: G2, hand: 1 }).expect('guard');
  });
});

describe('the Kiwame forms of Taroutachi and Jiroutachi', () => {
  test('Taroutachi comes when the crest discards it, and strengthens both for a price', () => {
    const hit = scenario({ me: { ...WITH_OOTACHI, deck: [G1, G1, TAROUTACHI_KIWAME] }, opp: { V: G2 } });
    hit.battle().attack('V', 'V').until('option').choose('Call').to('FL');
    expect(hit.me.at('FL')).toBe(TAROUTACHI_KIWAME);

    const t = attackWith({ FL: TAROUTACHI_KIWAME, FR: JIROUTACHI, damage: 1 }).yes();
    expect([t.attacking, t.me.power('FR')]).toEqual([23_000, 23_000]);
  });

  test('Jiroutachi is strong in your turn with any Taroutachi, and finds one', () => {
    const me = { hand: [JIROUTACHI_KIWAME, G0], soul: 1, deck: [G3, TAROUTACHI, TAROUTACHI_KIWAME] };
    const t = scenario({ me }).call(JIROUTACHI_KIWAME, 'FL').yes();
    expect(t.ids(t.expect('cards').from)).toEqual([TAROUTACHI, TAROUTACHI_KIWAME]);
    t.pick(TAROUTACHI_KIWAME);
    expect([t.me.zone('hand'), t.me.zone('drop')]).toEqual([[TAROUTACHI_KIWAME], [G1, G0]]);
    expect(t.me.power('FL')).toBe(13_000);
    expect(t.call(TAROUTACHI_KIWAME, 'FR').me.power('FL')).toBe(23_000);
  });
});

test('Otegine Kiwame cannot attack past a unit in front of it', () => {
  const attackers = (opp: SideSetup): (Circle | null)[] => {
    const t = scenario({ me: { FL: OTEGINE_KIWAME }, opp }).battle();
    return t.expect('battle').attackers.map(({ uid }) => t.match.game.card(uid).circle);
  };
  expect(attackers({ FL: G2, BR: G1 })).toEqual(['V', 'FL']);
  expect(attackers({ FR: G2 })).toEqual(['V']);
  expect(powers(scenario({ me: { FL: OTEGINE_KIWAME } }), 'FL')).toEqual([23_000]);
  expect(powers(scenario({ active: 'opp', me: { FL: OTEGINE_KIWAME } }), 'FL')).toEqual([13_000]);
});

describe('the Kiwame forms of Tomoegata and Shizukagata Naginata', () => {
  test.each([TOMOEGATA_KIWAME, SHIZUKAGATA_KIWAME])('%s holds a unit when the crest discards it', (id) => {
    const t = scenario({
      me: { ...WITH_NAGINATA, deck: [id, ...Array<string>(20).fill(G1)] },
      opp: { FL: G2, FR: G2, BL: G1, rested: ['FL', 'FR'], deck: 30 },
    });
    // The crest holds one of them itself, and this card another.
    t.battle().pick('FL').pick('FR').endTurn().until('main');
    expect([t.active, t.opp.rested('FL'), t.opp.rested('FR')]).toEqual(['opp', true, true]);
    expect(t.expect('main').move).toEqual([]);
  });

  test('Tomoegata strengthens another unit as well if nobody stands in front', () => {
    const me = { FL: TOMOEGATA_KIWAME, FR: G2, BR: G1 };
    const t = attackWith(me, { BL: G1, hand: 1 });
    expect([t.attacking, t.me.power('FR')]).toEqual([18_000, 15_000]);
    const held = attackWith(me, { FL: G1, hand: 1 });
    expect([held.attacking, held.me.power('FR')]).toEqual([13_000, 10_000]);
    expect(attackWith(me, { V: G2, hand: 1 }).attacking).toBe(13_000);
  });

  test('Shizukagata pays for power if nobody stands in front', () => {
    const me = { FL: SHIZUKAGATA_KIWAME, damage: 1 };
    expect(attackWith(me, { BL: G1, hand: 1 }).yes().attacking).toBe(23_000);
    attackWith(me, { FL: G1, hand: 1 }).expect('guard');
    attackWith(me, { V: G2, hand: 1 }).expect('guard');
  });
});

test('Ishikirimaru Kiwame comes last, and retires a unit with the crest', () => {
  const last = (me: SideSetup, rested: Circle[] = ['V', 'FR']): Scenario =>
    attackWith({ FL: ISHIKIRIMARU_KIWAME, FR: G2, rested, ...me }, { FR: G2, BL: G1, hand: 1 });
  const t = last(WITH_OOTACHI);
  expect([t.attacking, t.opp.at('FR'), t.opp.at('BL')]).toEqual([23_000, null, G1]);
  const plain = last({});
  expect([plain.attacking, plain.opp.at('FR')]).toEqual([23_000, G2]);
  expect(last(WITH_OOTACHI, ['V']).attacking).toBe(13_000);
});

test('Nihongou Kiwame draws and goes onto the deck after the first battle of the turn', () => {
  const me = { FL: NIHONGOU_KIWAME, FR: NIHONGOU_KIWAME, damage: 2, deck: [G0] };
  const t = attackWith(me, {}).yes();
  expect([t.me.zone('hand'), t.me.zone('deck')[0], t.me.at('FL')]).toEqual([[G0], NIHONGOU_KIWAME, null]);
  expect(t.attack('FR', 'V').asking.kind).not.toBe('option');
});

describe('Oochidori Juumonji Yari', () => {
  const me = { FL: OOCHIDORI, damage: 1 };
  const opp = { V: G3, FL: G2, BL: G1, BC: G1, hand: 1 };

  test('chooses among power, no intercepting, and a unit behind the one it attacks', () => {
    expect(attackWith(me, opp).yes().choose(0).attacking).toBe(18_000);
    expect(attackWith(me, opp).no().expect('guard').intercept).toHaveLength(1);
    expect(attackWith(me, opp).yes().choose(1).expect('guard').intercept).toEqual([]);
    const behind = attackWith(me, opp).yes().choose(2);
    expect([behind.opp.at('BC'), behind.opp.at('BL')]).toEqual([null, G1]);
  });
});

test('Ningenmukotsu is strong with three damage, and attacks a vanguard well', () => {
  const power = (damage: number): number =>
    scenario({ active: 'opp', me: { FL: NINGENMUKOTSU, damage } }).me.power('FL');
  expect([power(2), power(3)]).toEqual([13_000, 18_000]);
  expect(attackWith({ FL: NINGENMUKOTSU, damage: 3 }).attacking).toBe(23_000);
  const rear = scenario({ me: { FL: NINGENMUKOTSU }, opp: { FL: G2, hand: 1 } });
  expect(rear.battle().attack('FL', 'FL').attacking).toBe(13_000);
});

describe('Ishikirimaru Ceremonial Attire', () => {
  const [MIKAZUKI_2, MIKAZUKI_3, MIKAZUKI_4] = ['D-TB04/063', 'D-TB04/001', 'DZ-TB02/001'];

  test('is of a lower grade, intercepts, and guards with Mikazuki Munechika', () => {
    const me = { FL: ISHIKIRIMARU_ATTIRE, hand: [ISHIKIRIMARU_ATTIRE, G0] };
    const callable = (V: string): string[] => {
      const t = scenario({ me: { ...me, V } });
      return t.ids(t.expect('main').call);
    };
    expect([callable(MIKAZUKI_2), callable(G2)]).toEqual([[ISHIKIRIMARU_ATTIRE, G0], [G0]]);
    const defend = (V: string): Scenario =>
      scenario({ active: 'opp', me: { ...me, V } })
        .battle()
        .attack('V', 'V');
    for (const guard of [ISHIKIRIMARU_ATTIRE, 'FL'])
      expect(defend(MIKAZUKI_2).guard(guard).me.shield).toBe(5000);
    expect(defend(G3).expect('guard').intercept).toEqual([]);
    expect(defend(G3).guard(ISHIKIRIMARU_ATTIRE).me.shield).toBe(0);
  });

  test('is stronger the higher the grade of Mikazuki Munechika is', () => {
    const attack = (V: string): number => attackWith({ V, FL: ISHIKIRIMARU_ATTIRE }).until('guard').attacking;
    expect([MIKAZUKI_2, MIKAZUKI_3, MIKAZUKI_4].map(attack)).toEqual([13_000, 18_000, 23_000]);
  });
});

test('Hotarumaru Ceremonial Attire pays for critical next to Aizen Kunitoshi and Akashi Kuniyuki', () => {
  const me = { FL: HOTARUMARU_ATTIRE, BL: 'D-TB01/060', BR: 'D-TB01/059', energy: 3 };
  const t = attackWith(me).yes();
  expect([t.attacking, t.me.critical('FL'), t.me.energy]).toEqual([18_000, 2, 0]);
  expect(attackWith({ ...me, BR: G1 }).attacking).toBe(18_000);
  expect(attackWith(me, { V: G2, hand: 1 }).attacking).toBe(13_000);
});

describe('Tomoegata and Shizukagata Naginata in Ceremonial Attire', () => {
  const crest = ['D-TB04/098'];

  test.each([TOMOEGATA_ATTIRE, SHIZUKAGATA_ATTIRE])(
    '%s prevents intercepting when it is discarded from the deck, and comes for energy',
    (id) => {
      // It discards the top card of the deck.
      const SHOOTER = 'DZ-BT10/106';
      const discard = (more: SideSetup): Scenario =>
        scenario({ me: { crest, hand: [SHOOTER], deck: [id], ...more }, opp: { FL: G2, hand: 1 } }).call(
          SHOOTER,
          'BL',
        );
      const intercepting = (t: Scenario): number =>
        t.battle().attack('V', 'V').expect('guard').intercept.length;
      expect([intercepting(discard({})), intercepting(discard({ crest: [], energy: 3 }))]).toEqual([0, 1]);
      expect(discard({ energy: 3 }).yes().choose('Call').to('FR').me.at('FR')).toBe(id);
      expect(discard({ energy: 3 }).yes().choose('hand').me.zone('hand')).toEqual([id]);
    },
  );

  test('Tomoegata strengthens two units as your vanguard attacks, and more so next to Shizukagata', () => {
    const attack = (FR: string): number[] => {
      const t = scenario({ me: { crest, FR, hand: [TOMOEGATA_ATTIRE], damage: 1 } })
        .call(TOMOEGATA_ATTIRE, 'FL')
        .yes();
      t.battle().attack('V', 'V').until('battle');
      return powers(t, 'FL', 'FR');
    };
    expect([attack(G2), attack(SHIZUKAGATA)]).toEqual([
      [18_000, 15_000],
      [23_000, 23_000],
    ]);
  });

  test('Shizukagata moves a back row unit of your opponent to the front, and two next to Tomoegata', () => {
    const call = (FR: string): Scenario => {
      const me = { crest, FR, hand: [SHIZUKAGATA_ATTIRE] };
      return scenario({ me, opp: { BL: G1, BC: G0, BR: G2 } }).call(SHIZUKAGATA_ATTIRE, 'FL');
    };
    const one = call(G2).pick(G1).to('FR');
    expect([one.opp.at('FR'), one.opp.at('BL'), one.me.power('FL')]).toEqual([G1, null, 18_000]);
    const two = call(TOMOEGATA).pick(G0, G2).to('FR');
    expect([two.opp.at('FL'), two.opp.at('FR'), two.opp.at('BL')]).toEqual([G2, G0, G1]);
  });
});

describe('the three Yari in Ceremonial Attire', () => {
  const crest = ['D-TB04/097'];

  test('Nihongou gives your vanguard Triple Drive, and every Yari Boost', () => {
    const me = {
      V: TONBOKIRI_ATTIRE,
      FL: NIHONGOU_ATTIRE,
      FR: OTEGINE,
      BL: TONBOKIRI,
      BC: G2,
      crest,
      damage: 1,
    };
    const t = scenario({ me }).act('FL');
    expect([t.me.drive(), t.me.has('BL', 'boost'), t.me.has('BC', 'boost')]).toEqual([3, true, false]);
    for (const more of [{ FR: G2 }, { crest: [] }])
      expect(scenario({ me: { ...me, ...more } }).canAct('FL')).toBe(false);
  });

  test('Tonbokiri strengthens the front row when your vanguard hits', () => {
    const attack = (more: SideSetup): number[] => {
      const me = { V: NIHONGOU_ATTIRE, FL: TONBOKIRI_ATTIRE, FR: OTEGINE, crest, ...more };
      return powers(scenario({ me }).battle().attack('V', 'V').until('battle'), 'FL', 'FR');
    };
    expect([attack({}), attack({ crest: [] })]).toEqual([
      [18_000, 18_000],
      [13_000, 13_000],
    ]);
  });

  test('Otegine shows your vanguard the top card as it attacks', () => {
    const me = { V: NIHONGOU_ATTIRE, FL: OTEGINE_ATTIRE, FR: TONBOKIRI, crest, deck: [G0, G2] };
    const attack = (more: SideSetup): Scenario =>
      scenario({ me: { ...me, ...more }, opp: { hand: 1 } })
        .battle()
        .attack('V', 'V');
    expect(attack({}).yes().pick(G0).me.zone('deck')[0]).toBe(G2);
    attack({ crest: [] }).expect('guard');
  });

  test('are stronger, intercept, and guard with three damage', () => {
    const strength = (damage: number): number[] =>
      powers(
        scenario({ active: 'opp', me: { FL: NIHONGOU_ATTIRE, FR: OTEGINE_ATTIRE, damage } }),
        'FL',
        'FR',
      );
    expect([strength(2), strength(3)]).toEqual([
      [13_000, 13_000],
      [23_000, 18_000],
    ]);
    const defend = (damage: number): Scenario =>
      scenario({
        active: 'opp',
        me: { FL: TONBOKIRI_ATTIRE, hand: [OTEGINE_ATTIRE, TONBOKIRI_ATTIRE, G0], damage },
      })
        .battle()
        .attack('V', 'V');
    expect(defend(2).expect('guard').intercept).toEqual([]);
    const shields = ['FL', OTEGINE_ATTIRE, TONBOKIRI_ATTIRE].map((id) => defend(3).guard(id).me.shield);
    expect(shields).toEqual([5000, 5000, 5000]);
  });
});
