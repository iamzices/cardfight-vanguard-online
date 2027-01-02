/** The swords of the kind Tachi, as rear-guards. */
import { describe, expect, test } from 'vitest';
import { G0, G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const MIKAZUKI = 'D-TB01/001';
const OODENTA = 'D-TB01/002';
const JUZUMARU = 'D-TB01/003';
const ONIMARU = 'D-TB01/004';
const SHOKUDAIKIRI = 'D-TB01/005';
const TSURUMARU = 'D-TB01/010';
const ICHIGO = 'D-TB01/012';
const OOKANEHIRA = 'D-TB01/013';
const UGUISUMARU = 'D-TB01/014';
const KOUSETSU = 'D-TB01/018';
const HIGEKIRI = 'D-TB01/021';
const HIZAMARU = 'D-TB01/022';
const SHISHIOU = 'D-TB01/024';
const KOGARASUMARU = 'D-TB01/025';
const KORYUU = 'D-TB01/028';
const SANCHOUMOU = 'D-TB01/045';
const KOKINDENJU = 'D-TB01/046';
const KOGITSUNEMARU = 'D-TB01/048';
const SOHAYA = 'D-TB01/049';
const AKASHI = 'D-TB01/059';
const DAIHANNYA = 'D-TB01/063';
const YAMABUSHI = 'D-TB01/072';
const AZUKI = 'D-TB01/080';
const CHIYOGANEMARU = 'D-TB01/083';
const NIKKOU = 'D-TB01/090';
/** Their Kiwame forms. */
const KOGITSUNEMARU_KIWAME = 'D-TB04/007';
const ICHIGO_KIWAME = 'D-TB04/008';
const SHOKUDAIKIRI_KIWAME = 'D-TB04/009';
const KORYUU_KIWAME = 'D-TB04/010';
const TSURUMARU_KIWAME = 'D-TB04/012';
const HIMETSURU = 'D-TB04/013';
const OOKANEHIRA_KIWAME = 'D-TB04/020';
const UGUISUMARU_KIWAME = 'D-TB04/021';
const AKASHI_KIWAME = 'D-TB04/022';
const KOUSETSU_KIWAME = 'D-TB04/023';
const YAMABUSHI_KIWAME = 'D-TB04/025';
const HIGEKIRI_KIWAME = 'D-TB04/027';
const HIZAMARU_KIWAME = 'D-TB04/028';
const SHISHIOU_KIWAME = 'D-TB04/031';
const DAIHANNYA_KIWAME = 'D-TB04/043';
const FUKUSHIMA = 'D-TB04/045';
const NUKEMARU = 'D-TB04/056';
const SASANUKI = 'D-TB04/058';
const AZUKI_KIWAME = 'D-TB04/066';
const CHIYOGANEMARU_KIWAME = 'D-TB04/068';
const NORIMUNE = 'D-TB04/069';
/** In Ceremonial Attire. */
const SHOKUDAIKIRI_ATTIRE = 'DZ-TB02/003';
const KOKINDENJU_ATTIRE = 'DZ-TB02/014';
const NORIMUNE_ATTIRE = 'DZ-TB02/015';
const HIMETSURU_ATTIRE = 'DZ-TB02/016';
const JIKKYUU_ATTIRE = 'DZ-TB02/017';
const NIKKOU_ATTIRE = 'DZ-TB02/035';
const SASANUKI_ATTIRE = 'DZ-TB02/039';
const OOKANEHIRA_ATTIRE = 'DZ-TB02/043';
const HIZAMARU_ATTIRE = 'DZ-TB02/049';
const KOGITSUNEMARU_ATTIRE = 'DZ-TB02/069';
const ICHIGO_ATTIRE = 'DZ-TB02/075';
const SHISHIOU_ATTIRE = 'DZ-TB02/099';
const NUKEMARU_ATTIRE = 'DZ-TB02/101';
const CHIYOGANEMARU_ATTIRE = 'DZ-TB02/111';
const UNSHO_ATTIRE = 'DZ-TB02/124';
const JIKKYUU = 'DZ-TB02/148';
const FORGE = 'D-TB04/091';
const REGIMENT_BATTLE = 'DZ-TB02/172';
/** A grade 3 unit that can persona ride. */
const ISHIKIRIMARU = 'D-TTD01/005';

/** The crest discards the top card of the deck at the beginning of the battle phase, unless it is a trigger unit. */
const crested: SideSetup = { V: `${ICHIGO_KIWAME}/changed`, crest: ['D-TB04/095'] };

/** Your main phase after a persona ride, which leaves the front row with 10000 more power. */
const personaRode = (me: SideSetup, opp: SideSetup = {}): Scenario =>
  scenario({ phase: 'ride', me: { V: ISHIKIRIMARU, hand: [ISHIKIRIMARU], ...me }, opp }).ride(ISHIKIRIMARU);

describe('Mikazuki Munechika', () => {
  const attackWith = (damage: number, more: SideSetup = {}): Scenario =>
    scenario({ me: { FL: MIKAZUKI, damage, soul: 1, deck: [G0], ...more }, opp: { hand: 1 } })
      .battle()
      .attack('FL', 'V');

  test('does what the number of cards in your damage zone allows', () => {
    expect(attackWith(2).attacking).toBe(10_000);
    expect(attackWith(3).yes().attacking).toBe(15_000);
    const four = attackWith(4).yes().pick(G0);
    expect(four.attacking).toBe(15_000);
    expect(four.me.zone('deck').at(-1)).toBe(G0);
    const five = attackWith(5).yes().pick().yes();
    expect([five.me.rested('FL'), five.me.faceUpDamage, five.me.count('soul')]).toEqual([false, 4, 0]);
  });

  test('does so once a turn', () => {
    const t = attackWith(5, { soul: [G1, G2] })
      .yes()
      .pick()
      .yes()
      .pick(G1)
      .noGuard()
      .attack('FL', 'V');
    expect(t.attacking).toBe(15_000);
  });
});

test('Oodenta Mitsuyo heals a card after a persona ride when its attack hits', () => {
  const me = { FL: OODENTA, damage: [G2], spent: 1 };
  const t = personaRode(me).battle().attack('FL', 'V').yes().pick(G1);
  expect([t.me.zone('damage'), t.me.faceUpDamage, t.me.zone('drop')]).toEqual([[G2], 0, [G1]]);
  scenario({ me }).battle().attack('FL', 'V').expect('battle');
});

test('Juzumaru Tsunetsugu rests along with another unit, and a persona ride stands them again', () => {
  const me = { FL: JUZUMARU, BL: G1, BC: G1, rested: ['BC' as const], damage: 1 };
  const resting = (t: Scenario): boolean[] => (['FL', 'BL', 'BC'] as const).map((c) => t.me.rested(c));
  const t = scenario({ me, opp: { FL: G2 } })
    .act('FL')
    .pick('V');
  expect([t.opp.power('V'), t.opp.power('FL')]).toEqual([8000, 10_000]);
  expect(resting(t)).toEqual([true, true, true]);
  const persona = personaRode(me, { FL: G2 }).act('FL').pick('FL');
  expect(persona.opp.power('FL')).toBe(5000);
  expect(resting(persona)).toEqual([false, false, false]);
  expect(scenario({ me: { ...me, rested: ['BL', 'BC'] } }).canAct('FL')).toBe(false);
});

test('Onimaru Kunitsuna hits harder, and goes under the deck after the battle', () => {
  const me = { FL: ONIMARU, damage: 1, soul: 1 };
  const t = scenario({ me, opp: { hand: 1 } })
    .battle()
    .attack('FL', 'V')
    .yes();
  expect([t.attacking, t.me.critical('FL')]).toEqual([15_000, 2]);
  t.noGuard();
  expect(t.opp.count('damage')).toBe(2);
  expect([t.me.at('FL'), t.me.zone('deck').at(-1)]).toEqual([null, ONIMARU]);
  const without = scenario({ me }).battle().attack('FL', 'V').no();
  expect(without.me.at('FL')).toBe(ONIMARU);
  scenario({ me, opp: { V: G2, hand: 1 } })
    .battle()
    .attack('FL', 'V')
    .expect('guard');
});

test('Shokudaikiri Mitsutada strengthens the front row, and retires a unit from that of your opponent', () => {
  const me = { FR: G2, BR: G1, hand: [SHOKUDAIKIRI], damage: 1, soul: 1 };
  const t = scenario({ me, opp: { FR: G2, BL: G1 } });
  t.call(SHOKUDAIKIRI, 'FL').yes();
  const powers = (['V', 'FL', 'FR', 'BR'] as const).map((circle) => t.me.power(circle));
  expect(powers).toEqual([18_000, 15_000, 15_000, 8000]);
  t.battle().attack('FL', 'V').noGuard().yes();
  expect([t.opp.at('FR'), t.opp.at('BL')]).toEqual([null, G1]);
  scenario({ me, opp: { V: G2 } })
    .call(SHOKUDAIKIRI, 'FL')
    .expect('main');
});

describe('Tsurumaru Kuninaga', () => {
  const me = { FL: TSURUMARU, BL: G3, BC: G2, damage: 1, soul: 1 };

  test('swaps with the unit behind it after its attack', () => {
    const t = scenario({ me }).battle().attack('FL', 'V').yes();
    expect([t.me.at('FL'), t.me.at('BL'), t.me.at('BC')]).toEqual([G3, TSURUMARU, G2]);
    expect([t.me.rested('FL'), t.me.rested('BL')]).toEqual([false, true]);
    expect(t.attack('FL', 'V').opp.count('damage')).toBe(1);
  });

  test('has nobody to swap with in another column, and a weaker opponent is not worth it', () => {
    const attackWith = (V: string, BL?: string): Scenario =>
      scenario({ me: { ...me, BL }, opp: { V } })
        .battle()
        .attack('FL', 'V');
    expect(attackWith(G3).expect('option').idle).toBe(true);
    attackWith(G2, G3).expect('battle');
  });
});

test('Ichigo Hitofuri is strong along with three Toushirou, and then pays for critical', () => {
  const [HIRANO, GOTOU, MAEDA] = ['D-TB01/052', 'D-TB01/053', 'D-TB01/055'];
  const me = { FL: ICHIGO, BL: HIRANO, BC: GOTOU, BR: MAEDA, damage: 2 };
  expect(scenario({ me: { ...me, BR: G0 } }).me.power('FL')).toBe(10_000);
  expect(scenario({ me, active: 'opp' }).me.power('FL')).toBe(10_000);
  const t = scenario({ me, opp: { hand: 1 } });
  expect(t.me.power('FL')).toBe(20_000);
  // 25000 with the boost is not enough.
  t.battle().attack('FL', 'V', true).expect('guard');
  const persona = personaRode(me, { hand: 1 }).battle().attack('FL', 'V').yes();
  expect([persona.attacking, persona.me.critical('FL'), persona.me.faceUpDamage]).toEqual([30_000, 2, 0]);
});

describe('Ookanehira', () => {
  const me = { FL: OOKANEHIRA, BL: G1, V: G3, hand: 2 };
  const attackWith = (boost: boolean): Scenario =>
    scenario({ me, opp: { hand: 1 } })
      .battle()
      .attack('FL', 'V', boost);

  test('discards two cards to be 5000 stronger than a stronger unit', () => {
    const t = attackWith(false).yes();
    expect([t.attacking, t.me.count('hand'), t.me.count('drop')]).toEqual([18_000, 0, 2]);
    t.noGuard();
    expect(t.me.power('FL')).toBe(10_000);
  });

  test('does nothing while boosted', () => {
    attackWith(true).expect('guard');
  });
});

test('Uguisumaru finds Ookanehira among seven cards, or turns damage up', () => {
  const callWith = (deck: string[]): Scenario =>
    scenario({ me: { hand: [UGUISUMARU], deck, damage: 1 } })
      .call(UGUISUMARU, 'FL')
      .yes();
  const found = callWith([...Array(6).fill(G1), OOKANEHIRA]).pick(OOKANEHIRA);
  expect([found.me.zone('hand'), found.me.faceUpDamage]).toEqual([[OOKANEHIRA], 0]);
  const none = callWith([...Array(7).fill(G1), OOKANEHIRA]).until('main');
  expect([none.me.count('hand'), none.me.faceUpDamage]).toEqual([0, 1]);
  const declined = callWith([OOKANEHIRA]).pick();
  expect([declined.me.count('hand'), declined.me.faceUpDamage]).toEqual([0, 1]);
});

test('Kousetsu Samonji discards a card for shield', () => {
  const t = scenario({ active: 'opp', me: { hand: [KOUSETSU, G1, G1] } });
  t.battle().attack('V', 'V').guard(KOUSETSU).yes();
  t.pick(G1);
  expect([t.me.shield, t.defending, t.me.count('hand')]).toEqual([15_000, 28_000, 1]);
});

test('Higekiri and Hizamaru help each other in the front row and on (GC)', () => {
  const powers = (me: SideSetup): number[] => {
    const t = scenario({ me, active: 'opp' });
    return [t.me.power('FL'), t.me.power('BR')];
  };
  // Who stands behind is helped, but does not help.
  expect(powers({ FL: HIGEKIRI, BR: HIZAMARU })).toEqual([10_000, 15_000]);
  expect(powers({ FL: HIZAMARU, BR: HIGEKIRI })).toEqual([10_000, 15_000]);
  const t = scenario({ active: 'opp', me: { FL: HIZAMARU, hand: [HIGEKIRI, G1] } });
  t.battle().attack('V', 'V').guard(HIGEKIRI);
  expect([t.me.shield, t.me.power('FL')]).toEqual([10_000, 15_000]);
  t.guard('FL');
  expect([t.me.shield, t.defending]).toEqual([10_000, 33_000]);
});

test('Shishiou cannot be chosen by your opponent, and draws when your vanguard hits', () => {
  const t = scenario({ me: { FL: SHISHIOU, damage: 1, soul: 1, deck: 30 } });
  t.battle().attack('V', 'V').yes();
  expect([t.me.power('FL'), t.me.count('soul'), t.me.faceUpDamage]).toEqual([13_000, 0, 0]);
  // Two cards of the drive check, and one that it draws.
  expect(t.me.count('hand')).toBe(3);

  const retiring = scenario({
    me: { hand: [SHOKUDAIKIRI], FL: SHOKUDAIKIRI, soul: 1 },
    opp: { V: G2, FL: SHISHIOU },
  });
  expect(retiring.battle().attack('FL', 'V').noGuard().expect('option').idle).toBe(true);
});

describe('Kogarasumaru', () => {
  const OVER = 'D-TB04/036';
  const deck = [OVER, G1, G1, G1];

  test('puts your [Over] trigger into your hand from drive and damage check', () => {
    const t = scenario({ me: { FL: KOGARASUMARU, deck }, opp: { hand: 0 } });
    t.battle().attack('V', 'V').yes();
    expect(t.me.zone('hand')).toContain(OVER);
    t.until('battle');
    expect(t.me.count('removed')).toBe(0);

    const hit = scenario({ active: 'opp', me: { FL: KOGARASUMARU, deck } });
    hit.battle().attack('V', 'V').noGuard().yes().until('battle');
    expect([hit.me.count('removed'), hit.me.count('damage')]).toEqual([0, 0]);
    expect(hit.me.zone('hand')).toContain(OVER);
  });

  test('leaves it removed if you say so, or if it is behind', () => {
    const t = scenario({ me: { FL: KOGARASUMARU, deck } })
      .battle()
      .attack('V', 'V')
      .no()
      .until('battle');
    expect(t.me.zone('removed')).toEqual([OVER]);
    const behind = scenario({ me: { BL: KOGARASUMARU, deck } })
      .battle()
      .attack('V', 'V')
      .until('battle');
    expect(behind.me.zone('removed')).toEqual([OVER]);
  });
});

test('Koryuu Kagemitsu swaps a card in your hand for another', () => {
  const t = scenario({ me: { hand: [KORYUU, G2], deck: [G0] } });
  t.call(KORYUU, 'FL').yes();
  expect([t.me.zone('hand'), t.me.zone('drop')]).toEqual([[G0], [G2]]);
});

test('Sanchoumou and Nikkou Ichimonji are worth something after a persona ride', () => {
  const me = { damage: 2, spent: 1 };
  const call = (t: Scenario, id: string): Scenario => t.call(id, 'FL');
  const charged = call(personaRode({ ...me, hand: [ISHIKIRIMARU, SANCHOUMOU] }), SANCHOUMOU);
  expect(charged.me.faceUpDamage).toBe(3);
  const drawn = call(personaRode({ ...me, hand: [ISHIKIRIMARU, NIKKOU] }), NIKKOU).yes();
  // The persona ride has drawn a card, too.
  expect([drawn.me.count('hand'), drawn.me.faceUpDamage]).toEqual([2, 1]);
  for (const id of [SANCHOUMOU, NIKKOU]) {
    const without = call(scenario({ me: { ...me, hand: [id] } }), id);
    expect([without.asking.kind, without.me.faceUpDamage]).toEqual(['main', 2]);
  }
});

test('Kokindenjunotachi stands a rear-guard once a turn, be it itself', () => {
  const t = scenario({ me: { FL: KOKINDENJU, FR: G2, rested: ['FL', 'FR'], damage: 2 } });
  t.act('FL').pick('FL');
  expect([t.me.rested('FL'), t.me.power('FL'), t.me.rested('FR')]).toEqual([false, 15_000, true]);
  expect(t.canAct('FL')).toBe(false);
});

test('Kogitsunemaru cannot attack without more power than it was born with', () => {
  const attackers = (more: SideSetup): unknown[] => {
    const t = scenario({ me: { FL: KOGITSUNEMARU, ...more } }).battle();
    return t.expect('battle').attackers.map(({ uid }) => t.match.game.card(uid).circle);
  };
  expect(attackers({ BL: G1 })).toEqual(['V']);
  // The persona ride gives the front row 10000 more.
  const t = personaRode({ FL: KOGITSUNEMARU }).battle().attack('FL', 'V');
  expect(t.me.power('FL')).toBe(23_000);
  // With nobody to attack, the turn goes to your opponent.
  scenario({ me: { V: KOGITSUNEMARU } })
    .battle()
    .expect('main', 'opp');
});

test('Sohayanotsurugi finds another copy of your vanguard when it hits', () => {
  const me = { V: ISHIKIRIMARU, FL: SOHAYA, hand: [G0], damage: 1, deck: [G3, ISHIKIRIMARU] };
  const t = scenario({ me, opp: { V: G2 } })
    .battle()
    .attack('FL', 'V')
    .yes();
  expect(t.ids(t.expect('cards').from)).toEqual([ISHIKIRIMARU]);
  t.pick(ISHIKIRIMARU);
  expect([t.me.zone('hand'), t.me.zone('drop'), t.me.faceUpDamage]).toEqual([[ISHIKIRIMARU], [G0], 0]);
});

test('Akashi Kuniyuki is stronger next to Aizen Kunitoshi, and guards better with Hotarumaru', () => {
  const [AIZEN, HOTARUMARU] = ['D-TB01/060', 'D-TB01/015'];
  const me = { FL: AKASHI, BL: AIZEN };
  expect(scenario({ me }).me.power('FL')).toBe(15_000);
  expect(scenario({ me, active: 'opp' }).me.power('FL')).toBe(10_000);
  const guardWith = (BL: string): number =>
    scenario({ active: 'opp', me: { BL, hand: [AKASHI, G1] } })
      .battle()
      .attack('V', 'V')
      .guard(AKASHI).me.shield;
  expect([guardWith(HOTARUMARU), guardWith(AIZEN)]).toEqual([10_000, 5000]);
});

describe('Daihannya Nagamitsu', () => {
  test('is stronger if it comes with the first call of the turn', () => {
    const t = scenario({ me: { hand: [DAIHANNYA, DAIHANNYA] } });
    t.call(DAIHANNYA, 'FL').call(DAIHANNYA, 'FR');
    expect([t.me.power('FL'), t.me.power('FR')]).toEqual([15_000, 10_000]);
  });

  test('comes first as well if it is called along with others', () => {
    const KIWAME = 'D-TB04/004';
    const me = { V: KIWAME, hand: [KIWAME], soul: [G3, 'D-TB01/007', KIWAME], deck: [DAIHANNYA, G1] };
    const t = scenario({ me, opp: { hand: 1 } })
      .battle()
      .attack('V', 'V')
      .yes();
    t.pick(DAIHANNYA, G1).to('FL').to('FR').expect('guard');
    expect([t.me.at('FL'), t.me.power('FL')]).toEqual([DAIHANNYA, 15_000]);
  });

  test('lets you see only the top card of your deck', () => {
    const me = { BC: DAIHANNYA, hand: [UGUISUMARU], damage: 1, deck: [OOKANEHIRA, OOKANEHIRA] };
    const looking = scenario({ me }).call(UGUISUMARU, 'FL').yes();
    expect(looking.expect('cards').from).toHaveLength(1);
    const searching = { V: ISHIKIRIMARU, FL: SOHAYA, hand: 1, damage: 1, deck: [G3, ISHIKIRIMARU] };
    const t = scenario({ me: { ...searching, BC: DAIHANNYA }, opp: { V: G2 } });
    t.battle().attack('FL', 'V').yes().until('battle');
    expect(t.me.count('hand')).toBe(0);
  });
});

test('Yamabushi Kunihiro guards well, and returns to the deck when it is retired', () => {
  const t = scenario({ active: 'opp', me: { hand: [YAMABUSHI, G1], soul: 1 } });
  t.battle().attack('V', 'V').guard(YAMABUSHI);
  expect(t.me.shield).toBe(10_000);
  t.noGuard().yes();
  expect([t.me.zone('deck').at(-1), t.me.count('soul')]).toEqual([YAMABUSHI, 0]);
  const low = scenario({ active: 'opp', me: { V: G2, hand: [YAMABUSHI, G1] } });
  expect(low.battle().attack('V', 'V').guard(YAMABUSHI).me.shield).toBe(5000);
  const hit = scenario({ active: 'opp', me: { FL: YAMABUSHI, soul: 1 } });
  hit.battle().attack('V', 'FL').yes();
  expect(hit.me.zone('deck').at(-1)).toBe(YAMABUSHI);
});

test('Azuki Nagamitsu keeps your opponent from intercepting', () => {
  const t = scenario({ me: { FL: AZUKI, damage: 1 }, opp: { V: G2, FL: G2 } });
  t.act('FL');
  expect(t.me.power('FL')).toBe(15_000);
  // Nobody is left who could guard.
  t.battle().attack('FL', 'V').expect('battle');
  expect(t.opp.count('damage')).toBe(1);
});

test('Chiyoganemaru calls its brother from drop', () => {
  const CHIGANEMARU = 'D-TB01/089';
  const t = scenario({ me: { hand: [CHIYOGANEMARU], drop: [G1, CHIGANEMARU], damage: 2 } });
  t.call(CHIYOGANEMARU, 'FL').yes().to('BL');
  expect([t.me.at('BL'), t.me.zone('drop'), t.me.faceUpDamage]).toEqual([CHIGANEMARU, [G1], 1]);
  // It does not come from hand.
  t.expect('main');
});

describe('Kogitsunemaru Kiwame', () => {
  /** It discards two cards to stand two rear-guards. */
  const MIKAZUKI_KIWAME = 'D-TB04/001';

  test('has one card count as two that are discarded for your vanguard', () => {
    const me = { V: MIKAZUKI_KIWAME, FR: G2, rested: ['FL' as const, 'FR' as const], hand: [G0] };
    const attackWith = (FL: string): Scenario =>
      scenario({ me: { ...me, FL } })
        .battle()
        .attack('V', 'V');
    const t = attackWith(KOGITSUNEMARU_KIWAME).yes();
    expect(t.me.zone('drop')).toEqual([G0]);
    expect([t.me.rested('FL'), t.me.rested('FR')]).toEqual([false, false]);
    attackWith(G2).expect('main', 'opp');
    // Ookanehira is no vanguard.
    const rear = scenario({ me: { FL: KOGITSUNEMARU_KIWAME, FR: OOKANEHIRA, hand: [G0] } });
    rear.battle().attack('FR', 'V').expect('battle');
  });

  test('cannot be chosen in the front row, and is strong with three damage', () => {
    const resist = (me: SideSetup, circle: 'FL' | 'BL'): boolean => scenario({ me }).me.has(circle, 'resist');
    expect(resist({ FL: KOGITSUNEMARU_KIWAME }, 'FL')).toBe(true);
    expect(resist({ BL: KOGITSUNEMARU_KIWAME }, 'BL')).toBe(false);
    const power = (damage: number): number =>
      scenario({ active: 'opp', me: { BL: KOGITSUNEMARU_KIWAME, damage } }).me.power('BL');
    expect([power(2), power(3)]).toEqual([10_000, 20_000]);
  });
});

describe('Ichigo Hitofuri Kiwame', () => {
  const brothers = ['D-TB01/050', 'D-TB01/051', 'D-TB01/052', 'D-TB01/053'];
  const GOKOTAI = 'D-TTD01/015';

  test('calls one of its brothers, and draws if it does', () => {
    const t = scenario({ me: { hand: [ICHIGO_KIWAME, GOKOTAI, G1], deck: [G0], damage: 2 } });
    t.call(ICHIGO_KIWAME, 'FL').yes();
    expect(t.ids(t.expect('cards').from)).toEqual([GOKOTAI]);
    t.pick(GOKOTAI).to('BL');
    expect([t.me.at('BL'), t.me.zone('hand'), t.me.faceUpDamage]).toEqual([GOKOTAI, [G1, G0], 1]);
    const alone = scenario({ me: { hand: [ICHIGO_KIWAME, GOKOTAI], damage: 1 } });
    alone.call(ICHIGO_KIWAME, 'FL').yes().pick().expect('main');
    expect(alone.me.zone('hand')).toEqual([GOKOTAI]);
  });

  test('counts different names among rear-guards and drop', () => {
    const attackWith = (drop: string[], BL?: string): Scenario =>
      scenario({ me: { FL: ICHIGO_KIWAME, BL, drop, hand: 1 }, opp: { hand: 1 } })
        .battle()
        .attack('FL', 'V');
    expect(attackWith(brothers).attacking).toBe(10_000);
    expect(attackWith([...brothers, brothers[0]!]).attacking).toBe(10_000);
    expect(attackWith(brothers, GOKOTAI).attacking).toBe(20_000);
  });

  test('pays for critical with fourteen of them', () => {
    const more = ['D-TB01/054', 'D-TB01/055', 'D-TB01/056', 'D-TB01/057', 'D-TB01/058', 'D-TB01/078'];
    const three = ['D-TTD01/012', 'D-TTD01/013', 'D-TTD01/014'];
    const attackWith = (drop: string[]): Scenario =>
      scenario({ me: { FL: ICHIGO_KIWAME, drop, hand: 1 }, opp: { hand: 1 } })
        .battle()
        .attack('FL', 'V');
    const all = [...brothers, ...more, ...three, GOKOTAI];
    const t = attackWith(all).yes();
    expect([t.attacking, t.me.critical('FL'), t.me.count('hand')]).toEqual([20_000, 2, 0]);
    attackWith(all.slice(1)).expect('guard');
  });
});

describe('Shokudaikiri Mitsutada Kiwame', () => {
  const KASEN = 'D-TB01/006';

  test('is stronger next to a strong vanguard', () => {
    const attackWith = (me: SideSetup): number =>
      personaRode({ FL: SHOKUDAIKIRI_KIWAME, ...me }, { hand: 1 })
        .battle()
        .attack('FL', 'V').attacking;
    expect(attackWith({})).toBe(25_000);
    const t = scenario({ me: { FL: SHOKUDAIKIRI_KIWAME }, opp: { hand: 1 } });
    expect(t.battle().attack('FL', 'V').attacking).toBe(10_000);
  });

  test('stands up when Kasen Kanesada attacks with 33000 or more', () => {
    const rears = { FL: SHOKUDAIKIRI_KIWAME, FR: G2, BL: G1, BR: G1 };
    const t = scenario({ me: { V: KASEN, ...rears, soul: [G0, G1] }, opp: { hand: 1 } });
    t.act('V').pick(G0).pick('FL', 'FR', 'BL', 'BR');
    expect(t.me.power('V')).toBe(33_000);
    t.battle().attack('V', 'V').yes();
    expect([t.me.rested('FL'), t.me.rested('FR')]).toEqual([false, true]);
  });
});

describe('Koryuu Kagemitsu Kiwame', () => {
  const HACHISUKA = 'D-TB01/009';

  test('calls a unit of another name, no higher than your vanguard', () => {
    const order = 'D-TTD01/016';
    const deck = [KORYUU_KIWAME, G3, G2, order, G1, G0];
    const me = { V: HACHISUKA, hand: [KORYUU_KIWAME], soul: 1, deck };
    const t = scenario({ me }).call(KORYUU_KIWAME, 'FL').yes();
    expect(t.ids(t.expect('cards').from)).toEqual([G3, G2, G1]);
    t.pick(G3).to('FR');
    expect(t.me.at('FR')).toBe(G3);
    scenario({ me: { ...me, V: G3 } })
      .call(KORYUU_KIWAME, 'FL')
      .expect('main');
    const low = scenario({ me: { ...me, V: 'D-TB01/032' } })
      .call(KORYUU_KIWAME, 'FL')
      .yes();
    expect(low.ids(low.expect('cards').from)).toEqual([G2, G1]);
  });

  test('is stronger whenever it attacks or boosts with three damage', () => {
    const attackWith = (damage: number): number =>
      scenario({ me: { FL: KORYUU_KIWAME, damage }, opp: { hand: 1 } })
        .battle()
        .attack('FL', 'V').attacking;
    expect([attackWith(2), attackWith(3)]).toEqual([10_000, 15_000]);
  });
});

describe('Tsurumaru Kuninaga Kiwame', () => {
  const attackWith = (me: SideSetup): Scenario =>
    scenario({ me: { FL: TSURUMARU_KIWAME, soul: 1, ...me }, opp: { hand: 1 } })
      .battle()
      .attack('FL', 'V');

  test('turns a damage card up, unless one has been turned up this turn', () => {
    const t = attackWith({ damage: 2, spent: 1 }).yes();
    expect([t.attacking, t.me.faceUpDamage, t.me.count('soul')]).toEqual([15_000, 3, 0]);
    attackWith({ damage: 1, spent: 1 }).expect('guard');

    const charged = personaRode(
      { FL: TSURUMARU_KIWAME, hand: [ISHIKIRIMARU, SANCHOUMOU], damage: 1, spent: 3, soul: 1 },
      { hand: 1 },
    ).call(SANCHOUMOU, 'BL');
    expect(charged.me.faceUpDamage).toBe(2);
    expect(charged.battle().attack('FL', 'V').attacking).toBe(25_000);
  });

  test('draws on (GC)', () => {
    const t = scenario({ active: 'opp', me: { hand: [TSURUMARU_KIWAME, G1], deck: [G0], damage: 1 } });
    t.battle().attack('V', 'V').guard(TSURUMARU_KIWAME).yes();
    expect([t.me.zone('hand'), t.me.faceUpDamage]).toEqual([[G1, G0], 0]);
  });
});

test('Himetsuru Ichimonji looks at the top card, and pays for its strength with its life', () => {
  const me = { hand: [HIMETSURU], deck: [G0, G2], soul: 1 };
  const t = scenario({ me, opp: { hand: 1 } })
    .call(HIMETSURU, 'FL')
    .pick(G0);
  t.battle().attack('FL', 'V').yes();
  expect(t.attacking).toBe(20_000);
  t.noGuard();
  expect([t.me.at('FL'), t.me.zone('drop'), t.me.zone('hand')]).toEqual([null, [G1, HIMETSURU], [G2]]);
  const without = scenario({ me: { FL: HIMETSURU, soul: 1 } })
    .battle()
    .attack('FL', 'V')
    .no();
  expect([without.me.at('FL'), without.me.count('hand')]).toEqual([HIMETSURU, 0]);
});

describe('the Kiwame forms of Ookanehira and Uguisumaru', () => {
  test('Ookanehira is stronger next to Uguisumaru, and more so with two of itself in drop', () => {
    const attackWith = (me: SideSetup): number =>
      scenario({ me: { FL: OOKANEHIRA_KIWAME, ...me }, opp: { hand: 1 } })
        .battle()
        .attack('FL', 'V').attacking;
    const drop = [OOKANEHIRA, OOKANEHIRA_KIWAME];
    expect(attackWith({ drop })).toBe(10_000);
    expect(attackWith({ BC: UGUISUMARU, drop: [OOKANEHIRA, UGUISUMARU] })).toBe(15_000);
    expect(attackWith({ BC: UGUISUMARU_KIWAME, drop })).toBe(20_000);
  });

  test('Ookanehira guards better against a grade 3 vanguard', () => {
    const guardWith = (V: string): number =>
      scenario({ active: 'opp', me: { V: G2, hand: [OOKANEHIRA_KIWAME, G1] }, opp: { V } })
        .battle()
        .attack('V', 'V')
        .guard(OOKANEHIRA_KIWAME).me.shield;
    expect([guardWith(G3), guardWith(G2)]).toEqual([10_000, 5000]);
  });

  test('Uguisumaru finds Ookanehira, and both are stronger as it attacks', () => {
    const me = { hand: [UGUISUMARU_KIWAME], FR: OOKANEHIRA, damage: 1, deck: [G1, OOKANEHIRA_KIWAME, G1] };
    const t = scenario({ me, opp: { hand: 1 } })
      .call(UGUISUMARU_KIWAME, 'FL')
      .yes()
      .pick(OOKANEHIRA_KIWAME);
    expect([t.me.zone('hand'), t.me.faceUpDamage]).toEqual([[OOKANEHIRA_KIWAME], 0]);
    expect(t.battle().attack('FL', 'V').attacking).toBe(15_000);
    t.noGuard();
    expect([t.me.power('FL'), t.me.power('FR')]).toEqual([15_000, 15_000]);
    // What can be done of it is done (1.3.2).
    const alone = scenario({ me: { FL: UGUISUMARU_KIWAME }, opp: { hand: 1 } });
    expect(alone.battle().attack('FL', 'V').attacking).toBe(15_000);
  });
});

describe('Akashi Kuniyuki Kiwame', () => {
  test('draws and is stronger once a turn as it stands in the left column', () => {
    const t = scenario({ me: { FL: AKASHI_KIWAME, BR: KOKINDENJU, BL: KOKINDENJU, damage: 2, soul: 2 } });
    t.act('BR').pick('FL').expect('main');
    t.battle().attack('FL', 'V');
    expect(t.me.count('hand')).toBe(0);
    const rested = { FL: AKASHI_KIWAME, rested: ['FL' as const], BR: KOKINDENJU, damage: 1, soul: 1 };
    const standing = scenario({ me: rested }).act('BR').pick('FL').yes();
    expect([standing.me.power('FL'), standing.me.count('hand')]).toEqual([25_000, 1]);
  });

  test('does nothing in the right column or in the stand phase', () => {
    const me = { FR: AKASHI_KIWAME, rested: ['FR' as const], BL: KOKINDENJU, damage: 1, soul: 1 };
    scenario({ me }).act('BL').pick('FR').expect('main');
    const t = scenario({ active: 'opp', me: { FL: AKASHI_KIWAME, rested: ['FL'], soul: 1 } }).endTurn();
    t.until('ride');
    expect([t.active, t.me.rested('FL'), t.me.count('soul')]).toEqual(['me', false, 1]);
  });
});

test('Kousetsu Samonji Kiwame calls another Samonji from drop', () => {
  const [SOUZA, SAYO] = ['D-TB01/064', 'D-TB01/065'];
  const me = { FL: KOUSETSU_KIWAME, soul: 2, drop: [KOUSETSU_KIWAME, SOUZA, SAYO, G1] };
  const t = scenario({ me }).act('FL');
  expect(t.ids(t.expect('cards').from)).toEqual([SOUZA, SAYO]);
  t.pick(SAYO).to('BL');
  expect([t.me.at('BL'), t.me.power('FL'), t.me.count('soul')]).toEqual([SAYO, 15_000, 0]);
  expect(t.canAct('FL')).toBe(false);
});

test('Yamabushi Kunihiro Kiwame calls itself from drop', () => {
  const me = { drop: [YAMABUSHI_KIWAME], hand: [YAMABUSHI_KIWAME], damage: 1 };
  const t = scenario({ me }).act(YAMABUSHI_KIWAME).to('FL').call(YAMABUSHI_KIWAME, 'FR');
  expect([t.me.power('FL'), t.me.power('FR'), t.me.faceUpDamage]).toEqual([15_000, 10_000, 0]);
  expect(scenario({ me, opp: { V: G2 } }).canAct(YAMABUSHI_KIWAME)).toBe(false);
});

describe('the Kiwame forms of Higekiri and Hizamaru', () => {
  test.each([HIGEKIRI_KIWAME, HIZAMARU_KIWAME])('%s is called or taken when the crest discards it', (id) => {
    const discarding = (): Scenario => scenario({ me: { ...crested, deck: [id] } }).battle();
    const called = discarding().choose('Call').to('FL');
    expect([called.me.at('FL'), called.me.count('drop')]).toEqual([id, 0]);
    const taken = discarding().choose('hand');
    expect([taken.me.zone('hand'), taken.me.count('drop')]).toEqual([[id], 0]);
  });

  test('stay in drop if another crest discards them', () => {
    const YARI: SideSetup = { V: 'D-TB04/018/changed', crest: ['D-TB04/097'] };
    const t = scenario({ me: { ...YARI, deck: [HIZAMARU_KIWAME] } });
    t.battle().attack('V', 'V').until('battle');
    expect(t.me.zone('drop')).toEqual([HIZAMARU_KIWAME]);
  });

  test('Higekiri stands Hizamaru up if your vanguard has not attacked', () => {
    const me = { FL: HIGEKIRI_KIWAME, FR: HIZAMARU, rested: ['FR' as const], hand: 1 };
    const t = scenario({ me }).battle().attack('FL', 'V').yes();
    expect([t.me.rested('FR'), t.me.count('hand')]).toEqual([false, 0]);
    const late = scenario({ me }).battle().attack('V', 'V').until('battle').attack('FL', 'V');
    late.expect('main', 'opp');
    scenario({ me, opp: { V: G2 } })
      .battle()
      .attack('FL', 'V')
      .expect('battle');
  });

  test('Hizamaru is stronger with any Higekiri', () => {
    const t = scenario({
      active: 'opp',
      me: { FL: HIZAMARU_KIWAME, BC: HIGEKIRI, hand: [HIZAMARU_KIWAME, G1] },
    });
    expect(t.me.power('FL')).toBe(20_000);
    expect(t.battle().attack('V', 'V').guard(HIZAMARU_KIWAME).me.shield).toBe(10_000);
  });
});

test('Shishiou Kiwame finds a set order after a persona ride', () => {
  const EQUIPMENT = 'D-TB04/035';
  const me = { damage: 1, deck: [G0, FORGE, 'D-TTD01/016', EQUIPMENT] };
  const t = personaRode({ ...me, hand: [ISHIKIRIMARU, SHISHIOU_KIWAME] })
    .call(SHISHIOU_KIWAME, 'BL')
    .yes();
  expect(t.ids(t.expect('cards').from)).toEqual([FORGE, EQUIPMENT]);
  t.pick(FORGE);
  expect([t.me.zone('hand'), t.me.power('BL')]).toEqual([[G0, FORGE], 13_000]);
  const without = scenario({ me: { ...me, hand: [SHISHIOU_KIWAME] } }).call(SHISHIOU_KIWAME, 'FL');
  expect([without.asking.kind, without.me.power('FL')]).toEqual(['main', 13_000]);
  // The second sentence has a condition of its own.
  const low = personaRode({ ...me, hand: [ISHIKIRIMARU, SHISHIOU_KIWAME] }, { V: G2 });
  low.call(SHISHIOU_KIWAME, 'BL').yes().pick(FORGE);
  expect([low.me.zone('hand'), low.me.power('BL')]).toEqual([[G0, FORGE], 8000]);
});

test('Daihannya Nagamitsu Kiwame retires the column in front of it', () => {
  const me = { hand: [DAIHANNYA_KIWAME], damage: 1, soul: 2 };
  const t = scenario({ me, opp: { FL: G1, FR: G2, BR: G1, BC: G0 } });
  t.call(DAIHANNYA_KIWAME, 'FL').yes();
  const left = (['FL', 'FR', 'BR', 'BC'] as const).map((circle) => t.opp.at(circle));
  expect(left).toEqual([G1, null, null, G0]);
});

test('Fukushima Mitsutada calls Shokudaikiri, or draws', () => {
  const callWith = (deck: string[]): Scenario =>
    scenario({ me: { hand: [FUKUSHIMA, G1], deck } })
      .call(FUKUSHIMA, 'FL')
      .yes();
  const found = callWith([G1, G1, G1, G1, SHOKUDAIKIRI_KIWAME]).pick(SHOKUDAIKIRI_KIWAME).to('FR');
  expect([found.me.at('FR'), found.me.count('hand')]).toEqual([SHOKUDAIKIRI_KIWAME, 0]);
  const none = callWith([G1, G1, G1, G1, G1, SHOKUDAIKIRI]).until('main');
  expect(none.me.count('hand')).toBe(1);
});

test('Nukemaru guards better against a grade 3 vanguard', () => {
  const guardWith = (V: string): number =>
    scenario({ active: 'opp', me: { V: G2, hand: [NUKEMARU, G1] }, opp: { V } })
      .battle()
      .attack('V', 'V')
      .guard(NUKEMARU).me.shield;
  expect([guardWith(G3), guardWith(G2)]).toEqual([10_000, 5000]);
});

test('Sasanuki goes into soul for a unit to get 2000 more', () => {
  const t = scenario({ me: { FL: G2, BL: SASANUKI, FR: G2 } })
    .battle()
    .attack('FL', 'V', true)
    .yes()
    .pick('FR');
  expect([t.me.zone('soul'), t.me.power('FR'), t.me.at('BL')]).toEqual([[SASANUKI], 12_000, null]);
});

describe('Azuki Nagamitsu Kiwame', () => {
  test('keeps the units of its column from intercepting', () => {
    const t = scenario({ me: { FL: AZUKI_KIWAME }, opp: { V: G2, FL: G2, FR: G2 } });
    const guarding = t.battle().attack('FL', 'V').expect('guard').intercept;
    expect(guarding.map((uid) => t.match.game.card(uid).circle)).toEqual(['FL']);
  });

  test('has to be guarded with two cards at once if it has 2 critical', () => {
    const CRITICAL = 'D-TB01/053';
    const attackWith = (top: string): Scenario =>
      scenario({ me: { FL: AZUKI_KIWAME, deck: [top, G1] }, opp: { V: G3, hand: 2 } })
        .battle()
        .attack('V', 'V')
        .noGuard();
    const t = attackWith(CRITICAL).trigger('FL').until('battle').attack('FL', 'V');
    expect([t.me.critical('FL'), t.expect('guard').atLeast]).toEqual([2, 2]);
    expect(attackWith(G0).until('battle').attack('FL', 'V').expect('guard').atLeast).toBe(1);
  });
});

test('Chiyoganemaru Kiwame counts its family', () => {
  const [CHATAN, CHIGANE] = ['D-TB01/086', 'D-TB01/089'];
  const me = { FL: CHIYOGANEMARU_KIWAME, BL: CHATAN, BC: CHIGANE, BR: G1, damage: 1 };
  const t = scenario({ me, opp: { hand: 1 } }).act('FL');
  const powers = (['FL', 'BL', 'BC', 'BR'] as const).map((circle) => t.me.power(circle));
  expect(powers).toEqual([10_000, 10_000, 13_000, 8000]);
  expect(t.battle().attack('FL', 'V').attacking).toBe(20_000);
  t.noGuard();
  expect(t.me.power('FL')).toBe(10_000);
});

test('Ichimonji Norimune boosts from the back row with four units', () => {
  const me = { FL: G2, BL: NORIMUNE, FR: G2 };
  const t = scenario({ me, opp: { hand: 1 } });
  expect(t.me.power('BL')).toBe(15_000);
  expect(t.battle().attack('FL', 'V', true).attacking).toBe(25_000);
  expect(scenario({ me: { ...me, FR: undefined } }).me.power('BL')).toBe(10_000);
  expect(scenario({ me: { ...me, BL: G1, FR: NORIMUNE } }).me.power('FR')).toBe(10_000);
});

describe('Shokudaikiri Mitsutada Ceremonial Attire', () => {
  /** A grade 3 unit with persona ride, which can return a rear-guard and call it again. */
  const BUZENGOU = 'DZ-TB02/011';
  const TICKET = 'TOKEN/persona-shield';
  const me = { V: BUZENGOU, hand: [SHOKUDAIKIRI_ATTIRE], soul: 1 };

  test('brings a Persona Shield ticket when it is called, and when it is discarded for a ride', () => {
    const t = scenario({ me }).call(SHOKUDAIKIRI_ATTIRE, 'FL').yes();
    expect([t.me.zone('hand'), t.me.count('soul')]).toEqual([[TICKET], 0]);
    const forge = { V: BUZENGOU, soul: 1, order: [FORGE], drop: [G0], deck: [SHOKUDAIKIRI_ATTIRE] };
    expect(scenario({ me: forge }).act(FORGE).to('FL').yes().me.zone('hand')).toEqual([TICKET]);
    const ride = { V: G2, ride: [BUZENGOU], hand: [SHOKUDAIKIRI_ATTIRE] };
    expect(scenario({ phase: 'ride', me: ride }).ride(BUZENGOU).yes().me.zone('hand')).toEqual([TICKET]);
  });

  test('asks for a persona ride on the field or in the ride deck', () => {
    const begin = (more: SideSetup): Scenario =>
      scenario({ me: { ...me, ...more } }).call(SHOKUDAIKIRI_ATTIRE, 'FL');
    expect(
      begin({ V: G2, ride: [BUZENGOU] })
        .yes()
        .me.zone('hand'),
    ).toEqual([TICKET]);
    begin({ V: G2, ride: [G3] }).expect('main');
  });

  test('brings none if a unit calls it from hand', () => {
    const t = scenario({ me: { ...me, FL: SHOKUDAIKIRI_ATTIRE, hand: 0, damage: 1 }, opp: { hand: 1 } });
    t.battle().attack('V', 'V').yes().pick('FL').to('FR').expect('guard');
    expect([t.me.at('FR'), t.me.count('hand')]).toEqual([SHOKUDAIKIRI_ATTIRE, 0]);
  });
});

describe('Kokindenjunotachi Ceremonial Attire', () => {
  const [KASEN, KUMAMOTO] = ['DZ-TB02/005', 'DZ-TB02/167'];

  test('comes from drop for the others as Kasen Kanesada attacks, stronger with each Keichou Kumamoto', () => {
    const attackWith = (more: SideSetup): Scenario => {
      const me = { V: KASEN, drop: [KOKINDENJU_ATTIRE], damage: 1, order: [KUMAMOTO, KUMAMOTO], ...more };
      return scenario({ me, opp: { hand: 1 } })
        .battle()
        .until('battle')
        .attack('V', 'V');
    };
    const t = attackWith({ FL: KOKINDENJU, BL: KOKINDENJU_ATTIRE }).yes().to('FR');
    expect([t.me.at('FL'), t.me.at('BL'), t.me.at('FR')]).toEqual([null, null, KOKINDENJU_ATTIRE]);
    expect([t.me.zone('soul'), t.me.power('FR')]).toEqual([[KOKINDENJU, KOKINDENJU_ATTIRE], 20_000]);
    attackWith({ FL: G2 }).expect('guard');
    attackWith({ V: G3, FL: KOKINDENJU }).expect('guard');
  });

  test('draws and is stronger along with your vanguard if Keichou Kumamoto stands it', () => {
    const me = { V: KASEN, FL: KOKINDENJU_ATTIRE, FR: G2, order: [KUMAMOTO], energy: 3 };
    const t = scenario({ me: { ...me, rested: ['FL', 'FR'] } })
      .battle()
      .yes()
      .pick('FL')
      .yes();
    expect([t.me.power('FL'), t.me.power('V'), t.me.count('hand')]).toEqual([15_000, 18_000, 1]);
    scenario({ me: { ...me, rested: ['FL', 'FR'] } })
      .battle()
      .yes()
      .pick('FR')
      .expect('battle');
  });
});

test('Ichimonji Norimune Ceremonial Attire may pay with energy, and counts the attacks of your vanguard', () => {
  const KASHUU = 'DZ-TB02/004';
  const call = (V: string): Scenario =>
    scenario({ me: { V, hand: [NORIMUNE_ATTIRE], damage: 1, energy: 3 } })
      .call(NORIMUNE_ATTIRE, 'FL')
      .yes();
  const t = call(KASHUU).choose('Energy');
  expect([t.me.count('hand'), t.me.faceUpDamage, t.me.energy]).toEqual([1, 1, 0]);
  // A grade 2 vanguard leaves no choice.
  expect(call('D-TTD01/002').me.faceUpDamage).toBe(0);
  const begin = (): Scenario =>
    scenario({ me: { V: KASHUU, FL: NORIMUNE_ATTIRE, damage: 1 }, opp: { hand: 1, deck: 30 } }).battle();
  expect(begin().attack('FL', 'V').attacking).toBe(10_000);
  // Kashuu Kiyomitsu stands after his attack.
  const many = begin().attack('V', 'V').until('battle').attack('V', 'V').until('battle');
  expect(many.attack('FL', 'V').yes().attacking).toBe(20_000);
});

describe('Himetsuru Ichimonji Ceremonial Attire', () => {
  test('draws as it guards from hand, and when it is discarded for a ride', () => {
    const me = { V: G2, FL: HIMETSURU_ATTIRE, hand: [HIMETSURU_ATTIRE, G0], damage: 1, deck: [G1] };
    const t = scenario({ active: 'opp', phase: 'battle', me }).attack('V', 'V').guard(HIMETSURU_ATTIRE).yes();
    expect([t.me.zone('hand'), t.me.faceUpDamage]).toEqual([[G0, G1], 0]);
    // It does not do so as it intercepts.
    t.guard('FL').expect('guard');
    const ride = scenario({ phase: 'ride', me: { ...me, FL: undefined, ride: [G3] } });
    expect(ride.ride(G3, HIMETSURU_ATTIRE).yes().me.zone('hand')).toEqual([G0, G1]);
  });

  test('goes into soul for the next normal unit after a persona ride', () => {
    const TRIGGER = 'DZ-TB02/160';
    const me = { hand: [ISHIKIRIMARU, HIMETSURU_ATTIRE], damage: 1, deck: [G1, TRIGGER, FORGE, G2, G1] };
    const t = personaRode(me).call(HIMETSURU_ATTIRE, 'FL').yes().to('FR');
    expect([t.me.at('FL'), t.me.at('FR'), t.me.zone('soul')]).toEqual([
      null,
      G2,
      [ISHIKIRIMARU, HIMETSURU_ATTIRE],
    ]);
    scenario({ me: { hand: [HIMETSURU_ATTIRE], damage: 1 } })
      .call(HIMETSURU_ATTIRE, 'FL')
      .expect('main');
  });
});

describe('Jikkyuu Mitsutada Ceremonial Attire', () => {
  test('finds Regiment Battle, or another copy of your vanguard with the crest', () => {
    const find = (more: SideSetup): string[] => {
      const me = { hand: [JIKKYUU_ATTIRE], energy: 3, deck: [G0, REGIMENT_BATTLE, ICHIGO_KIWAME], ...more };
      const t = scenario({ me }).call(JIKKYUU_ATTIRE, 'FL').yes();
      return t.ids(t.expect('cards').from);
    };
    expect([find({ V: ICHIGO_KIWAME }), find(crested)]).toEqual([
      [REGIMENT_BATTLE],
      [REGIMENT_BATTLE, ICHIGO_KIWAME],
    ]);
  });

  test('is stronger as it attacks with the crest, and goes into soul at the end of the turn', () => {
    const attackWith = (more: SideSetup): Scenario =>
      scenario({ me: { FL: JIKKYUU_ATTIRE, ...more }, opp: { hand: 1 } })
        .battle()
        .attack('FL', 'V');
    const t = attackWith(crested).yes();
    expect(t.attacking).toBe(15_000);
    t.until('battle').endTurn();
    expect([t.me.at('FL'), t.me.zone('soul')]).toEqual([null, [JIKKYUU_ATTIRE]]);
    const kept = attackWith(crested).no().until('battle').endTurn();
    expect(kept.me.at('FL')).toBe(JIKKYUU_ATTIRE);
    attackWith({}).expect('guard');
  });
});

test('Nikkou Ichimonji Ceremonial Attire stays whatever your opponent does, and helps Yamanbagiri', () => {
  const [YAMANBAGIRI, CHOUGI, RETIRES_COLUMN] = ['DZ-TB02/007', 'DZ-TB02/010', 'D-BT10/040'];
  const me = { V: YAMANBAGIRI, FL: NIKKOU_ATTIRE, FR: CHOUGI, BL: G1 };
  const t = scenario({ me }).battle().attack('FR', 'V').until('battle').attack('V', 'V').until('battle');
  expect(t.me.power('FL')).toBe(20_000);
  const opp = { hand: [RETIRES_COLUMN], damage: 3, soul: 3, energy: 5 };
  const other = scenario({ active: 'opp', me, opp }).play(RETIRES_COLUMN).until('main');
  expect([other.me.at('FL'), other.me.at('BL')]).toEqual([NIKKOU_ATTIRE, null]);
});

describe('Sasanuki Ceremonial Attire', () => {
  test('comes from drop as your grade 3 vanguard is placed, with Regiment Battle', () => {
    const rideTo = (next: string, more: SideSetup = {}): Scenario => {
      const me = { V: G2, hand: [next], drop: [SASANUKI_ATTIRE], order: [REGIMENT_BATTLE], ...more };
      return scenario({ phase: 'ride', me }).ride(next);
    };
    expect(rideTo(G3).yes().to('FL').me.at('FL')).toBe(SASANUKI_ATTIRE);
    rideTo(G2).expect('main');
    rideTo(G3, { order: [FORGE] }).expect('main');
    rideTo(G3, { BL: SASANUKI_ATTIRE }).expect('main');
  });

  test('is stronger if two set orders with one name are chosen', () => {
    const attackWith = (order: string[]): Scenario =>
      scenario({ me: { FL: SASANUKI_ATTIRE, order }, opp: { hand: 1 } })
        .battle()
        .attack('FL', 'V');
    expect(attackWith([REGIMENT_BATTLE, FORGE, REGIMENT_BATTLE]).until('guard').attacking).toBe(15_000);
    expect(attackWith([REGIMENT_BATTLE, FORGE]).until('guard').attacking).toBe(10_000);
  });
});

describe('Ookanehira Ceremonial Attire', () => {
  test('is stronger if an ability calls it', () => {
    const me = { V: G2, order: [FORGE], drop: [G0], deck: [OOKANEHIRA_ATTIRE], hand: [OOKANEHIRA_ATTIRE] };
    const t = scenario({ me }).act(FORGE).to('FL').call(OOKANEHIRA_ATTIRE, 'FR');
    expect([t.me.power('FL'), t.me.power('FR')]).toEqual([15_000, 10_000]);
  });

  test('pays for a card and power as it attacks a grade 3 unit or a Tachi', () => {
    const attack = (target: 'V' | 'FL' | 'FR'): Scenario =>
      scenario({ me: { FL: OOKANEHIRA_ATTIRE, energy: 3 }, opp: { V: G2, FL: TSURUMARU, FR: G3, hand: 1 } })
        .battle()
        .attack('FL', target);
    for (const target of ['FL', 'FR'] as const) {
      const t = attack(target).yes();
      expect([t.attacking, t.me.count('hand'), t.me.energy], target).toEqual([15_000, 1, 0]);
    }
    attack('V').expect('guard');
  });
});

describe('Hizamaru Ceremonial Attire', () => {
  const MIKAZUKI_ATTIRE = 'DZ-TB02/001';

  test('rests to strengthen Higekiri in its column, more so with a grade 4 Mikazuki Munechika', () => {
    const power = (V: string): number =>
      scenario({ me: { V, FL: HIGEKIRI_KIWAME, BL: HIZAMARU_ATTIRE, FR: HIGEKIRI_KIWAME } })
        .act('BL')
        .pick(HIGEKIRI_KIWAME)
        .me.power('FL');
    expect([power(G3), power(MIKAZUKI_ATTIRE)]).toEqual([15_000, 20_000]);
  });

  test('moves to (GC) after Higekiri has intercepted in its column', () => {
    const intercept = (circle: 'FL' | 'FR'): Scenario => {
      const me = { FL: HIGEKIRI, FR: HIGEKIRI, BL: HIZAMARU_ATTIRE, soul: 1, hand: 1 };
      return scenario({ active: 'opp', phase: 'battle', me }).attack('V', 'V').guard(circle);
    };
    const t = intercept('FL').yes();
    expect([t.me.zone('gc'), t.me.at('BL'), t.me.count('soul')]).toEqual([
      [HIGEKIRI, HIZAMARU_ATTIRE],
      null,
      0,
    ]);
    intercept('FR').expect('guard');
  });
});

test('Kogitsunemaru Ceremonial Attire is stronger for every two grades of Mikazuki Munechika', () => {
  const [UBU, TOKU, KIWAME, ATTIRE] = ['D-TB04/084', 'D-TB04/063', 'D-TB04/001', 'DZ-TB02/001'];
  const worth = (V: string): number[] => {
    const me = { V, FL: KOGITSUNEMARU_ATTIRE, hand: [G0] };
    const t = scenario({ active: 'opp', phase: 'battle', me, opp: { BC: G1 } });
    const power = t.me.power('FL');
    return [power, t.attack('V', 'V', true).guard('FL').me.shield];
  };
  expect([UBU, TOKU, KIWAME, ATTIRE, G3].map(worth)).toEqual([
    [10_000, 5000],
    [15_000, 10_000],
    [15_000, 10_000],
    [20_000, 15_000],
    [10_000, 5000],
  ]);
});

describe('Ichigo Hitofuri Ceremonial Attire', () => {
  const [HONEBAMI, GOKOTAI, CHEST] = ['D-TB01/050', 'D-TTD01/015', 'DZ-TB02/165'];

  test('finds a Toushirou or Gokotai among the top cards, one more for each Treasure Chest', () => {
    const find = (order: string[]): string[] => {
      const me = { hand: [ICHIGO_ATTIRE], order, deck: [G0, G1, G2, HONEBAMI, GOKOTAI] };
      const t = scenario({ me }).call(ICHIGO_ATTIRE, 'FL');
      return t.ids(t.expect('cards').from);
    };
    expect([find([]), find([CHEST]), find([CHEST, CHEST])]).toEqual([[], [HONEBAMI], [HONEBAMI, GOKOTAI]]);
  });

  test('is stronger with two of them against a grade 3 vanguard', () => {
    const power = (me: SideSetup, V = G3): number =>
      scenario({ active: 'opp', me: { FL: ICHIGO_ATTIRE, ...me }, opp: { V } }).me.power('FL');
    const two = { BL: HONEBAMI, BR: GOKOTAI };
    expect([power(two), power(two, G2), power({ BL: HONEBAMI })]).toEqual([15_000, 10_000, 10_000]);
  });
});

describe('Shishiou Ceremonial Attire', () => {
  const ways: [string, SideSetup][] = [
    ['a card conducting Training', { V: G2, training: [ICHIGO] }],
    ['a Kiwame crest', crested],
  ];

  test.each(ways)('finds a set order, boosts, and intercepts from the back row with %s', (_, me) => {
    const t = scenario({ me: { ...me, hand: [SHISHIOU_ATTIRE, G0], deck: [G1, FORGE] } });
    t.call(SHISHIOU_ATTIRE, 'BL').yes().pick(FORGE);
    expect([t.me.zone('hand'), t.me.zone('soul'), t.me.has('BL', 'boost')]).toEqual([[FORGE], [G0], true]);
    const waiting = scenario({ active: 'opp', phase: 'battle', me: { ...me, BL: SHISHIOU_ATTIRE, hand: 1 } });
    expect(waiting.attack('V', 'V').guard('BL').me.zone('gc')).toEqual([SHISHIOU_ATTIRE]);
  });

  test('does none of that otherwise', () => {
    const t = scenario({ me: { hand: [SHISHIOU_ATTIRE, G0] } }).call(SHISHIOU_ATTIRE, 'BL');
    t.expect('main');
    expect(t.me.has('BL', 'boost')).toBe(false);
  });
});

test('Nukemaru Ceremonial Attire retires a low unit when its attack hits, with three damage', () => {
  const attack = (damage: number): Scenario =>
    scenario({ me: { FL: NUKEMARU_ATTIRE, soul: 1, damage }, opp: { FL: G2, BL: G1 } })
      .battle()
      .attack('FL', 'V')
      .noGuard();
  const t = attack(3).yes();
  expect([t.opp.at('FL'), t.opp.at('BL'), t.me.count('soul')]).toEqual([G2, null, 0]);
  attack(2).expect('battle');
});

describe('Unsho Ceremonial Attire', () => {
  const UNSHO = 'DZ-TB02/158';

  test('takes the place of another Unsho at the beginning of the battle phase', () => {
    const begin = (more: SideSetup): Scenario =>
      scenario({ me: { FL: UNSHO, hand: [UNSHO_ATTIRE], ...more } }).battle();
    const t = begin({}).yes().to('FL');
    expect([t.me.at('FL'), t.me.power('FL'), t.me.zone('hand')]).toEqual([UNSHO_ATTIRE, 20_000, [UNSHO]]);
    begin({ V: G2 }).expect('battle');
    begin({ FL: UNSHO_ATTIRE }).expect('battle');
  });

  test('allows only trigger units against its attack after a persona ride', () => {
    const TRIGGER = 'DZ-TB02/160';
    const opp = { hand: [G0, TRIGGER] };
    const t = personaRode({ FL: UNSHO_ATTIRE, hand: [ISHIKIRIMARU, UNSHO] }, opp)
      .battle()
      .attack('FL', 'V')
      .yes();
    expect([t.ids(t.expect('guard').hand), t.me.zone('soul')]).toEqual([[TRIGGER], [ISHIKIRIMARU, UNSHO]]);
    const without = scenario({ me: { FL: UNSHO_ATTIRE, hand: [UNSHO] }, opp })
      .battle()
      .attack('FL', 'V');
    expect(without.ids(without.expect('guard').hand)).toEqual([G0, TRIGGER]);
  });
});

test('Chiyoganemaru Ceremonial Attire calls Chiganemaru and Chatannakiri from drop', () => {
  const [CHIGANEMARU, CHATANNAKIRI] = ['DZ-TB02/113', 'DZ-TB02/056'];
  const me = {
    FL: CHIYOGANEMARU_ATTIRE,
    hand: 2,
    damage: 2,
    drop: [CHIYOGANEMARU, CHIGANEMARU, CHATANNAKIRI],
  };
  const t = scenario({ me });
  expect(t.me.power('FL')).toBe(15_000);
  t.act('FL').to('BL').to('BC');
  expect([t.me.at('BL'), t.me.at('BC')]).toEqual([CHIGANEMARU, CHATANNAKIRI]);
  expect([t.me.faceUpDamage, t.me.count('hand'), t.me.zone('drop')]).toEqual([0, 0, [CHIYOGANEMARU, G1, G1]]);
  const weak = scenario({ me, opp: { V: G2 } });
  expect([weak.me.power('FL'), weak.canAct('FL')]).toEqual([10_000, false]);
});

test('Jikkyuu Mitsutada has 18000 next to another Mitsutada with the crest, and then pays for critical', () => {
  const me: SideSetup = { ...crested, FL: JIKKYUU, FR: SHOKUDAIKIRI, damage: 1 };
  const power = (more: SideSetup): number =>
    scenario({ active: 'opp', me: { ...me, ...more } }).me.power('FL');
  expect([power({}), power({ FR: FUKUSHIMA }), power({ FR: G2 })]).toEqual([18_000, 18_000, 10_000]);
  const attackWith = (more: SideSetup): Scenario =>
    scenario({ me: { ...me, ...more }, opp: { hand: 1 } })
      .battle()
      .attack('FL', 'V');
  expect(attackWith({}).yes().me.critical('FL')).toBe(2);
  attackWith({ FR: G2 }).expect('guard');
});
