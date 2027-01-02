/** The crests of the swords: what becomes of the cards with the name of the vanguard, and what they can do then. */
import { describe, expect, test } from 'vitest';
import { G0, G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

/** What a card is once the crest has come. */
const changed = (id: string): string => `${id}/changed`;
const KASHUU = 'D-TTD01/001';
const KASHUU_SENTOU = 'D-TB04/002';
const IMANOTSURUGI = changed('D-TB04/032');
const HORIKAWA = changed('D-TB04/014');
const ICHIGO = changed('D-TB04/008');
const HOTARUMARU = changed('D-TB04/017');
const TONBOKIRI = changed('D-TB04/018');
const IWATOOSHI = changed('D-TB04/016');
const CREST = {
  uchigatana: 'D-TB04/092',
  tantou: 'D-TB04/093',
  wakizashi: 'D-TB04/094',
  tachi: 'D-TB04/095',
  ootachi: 'D-TB04/096',
  yari: 'D-TB04/097',
  naginata: 'D-TB04/098',
};
/** A trigger unit without an ability. */
const CRITICAL = 'D-TTD01/012';

describe('cards with the name of the vanguard', () => {
  const EQUIPMENT = 'D-TB04/035';
  const name = 'D-TB04/032';

  test('become grade 3 units in every zone as the crest comes, and nobody else’s do', () => {
    const everywhere = { hand: [name], soul: [name], drop: [name], damage: [name], bind: [name] };
    const t = scenario({
      me: {
        ...everywhere,
        V: G2,
        FL: name,
        deck: [name, name],
        order: [EQUIPMENT],
        training: ['D-TTD01/009'],
      },
      opp: { FL: name, ...everywhere },
    });
    t.act(EQUIPMENT).choose('Your deck').pick(name);
    for (const zone of ['hand', 'soul', 'drop', 'damage', 'bind', 'deck'] as const) {
      expect(t.me.zone(zone)).toContain(IMANOTSURUGI);
      expect(t.me.zone(zone)).not.toContain(name);
      if (zone !== 'deck') expect(t.opp.zone(zone)).toEqual([name]);
    }
    for (const circle of ['V', 'FL'] as const)
      expect([t.me.at(circle), t.me.power(circle)]).toEqual([IMANOTSURUGI, 13_000]);
    expect([t.me.drive(), t.opp.at('FL')]).toEqual([2, name]);
  });

  test('can persona ride, and no card of another name can be ridden', () => {
    const t = scenario({
      phase: 'ride',
      me: { V: IMANOTSURUGI, hand: [IMANOTSURUGI, G3, HORIKAWA], crest: [CREST.tantou] },
    });
    const { hand, persona } = t.expect('ride');
    expect([t.ids(hand), t.ids(persona)]).toEqual([[IMANOTSURUGI], [IMANOTSURUGI]]);
    t.ride(IMANOTSURUGI).until('main');
    expect([t.me.power('V'), t.me.count('hand')]).toEqual([23_000, 3]);
  });

  test('are those with its printed name: a unit that is also regarded as Kashuu Kiyomitsu Kiwame is not', () => {
    const t = scenario({
      phase: 'ride',
      me: { V: changed(KASHUU), FL: KASHUU_SENTOU, hand: [KASHUU_SENTOU], crest: [CREST.uchigatana] },
    });
    expect(t.until('ride', 'main').asking.kind).toBe('main');
    expect(t.me.at('FL')).toBe(KASHUU_SENTOU);
  });
});

/** The turn of the player who has the crest. The opponent can guard. */
const mine = (V: string, crest: string, me: SideSetup = {}, opp: SideSetup = {}): Scenario =>
  scenario({ me: { V, crest: [crest], ...me }, opp: { hand: [G1], ...opp } });
/** The battle phase of the opponent. */
const theirs = (V: string, crest: string, me: SideSetup, opp: SideSetup = {}): Scenario =>
  scenario({ active: 'opp', turn: 7, phase: 'battle', me: { V, crest: [crest], hand: [G1], ...me }, opp });

describe('the crest of an Uchigatana', () => {
  const KASHUU_KIWAME = changed(KASHUU);

  test('lets a rear-guard stand, and strengthens the attack', () => {
    const t = mine(KASHUU_KIWAME, CREST.uchigatana, { FL: G2, rested: ['FL'], damage: [G1] });
    t.battle().attack('V', 'V').yes();
    expect([t.me.rested('FL'), t.attacking]).toEqual([false, 23_000]);
  });

  test('keeps rear-guards on the field that are hit, for one battle a turn', () => {
    const t = theirs(KASHUU_KIWAME, CREST.uchigatana, { FL: G1, soul: [G1, G2] }, { FL: G3, FR: G3 });
    t.attack('FL', 'FL').yes().pick(G2).noGuard();
    expect([t.me.at('FL'), t.me.zone('soul')]).toEqual([G1, [G1]]);
    t.attack('FR', 'FL').noGuard();
    expect([t.me.at('FL'), t.me.zone('soul')]).toEqual([null, [G1]]);
  });
});

test('the crest of a Tantou: only grade 0 cards guard, and rear-guards are safe in the main phase', () => {
  const t = mine(IMANOTSURUGI, CREST.tantou, { damage: [G1] }, { hand: [G0, G1, G2] });
  t.battle().attack('V', 'V').yes();
  expect(t.ids(t.expect('guard').hand)).toEqual([G0]);
  const inTheir = (phase: 'main' | 'battle'): boolean =>
    scenario({
      active: 'opp',
      turn: 7,
      phase,
      me: { V: IMANOTSURUGI, FL: G1, crest: [CREST.tantou] },
    }).me.has('FL', 'resist');
  expect([inTheir('main'), inTheir('battle')]).toEqual([true, false]);
});

describe('the crest of a Wakizashi', () => {
  test('strengthens all rear-guards at the beginning of the battle phase', () => {
    const t = mine(HORIKAWA, CREST.wakizashi, { FL: G2, BC: G1 }).battle();
    expect([t.me.power('FL'), t.me.power('BC'), t.me.power('V')]).toEqual([15_000, 13_000, 13_000]);
  });

  test('takes the top card of the deck when the vanguard is attacked, whose [Shield] is added', () => {
    const t = theirs(HORIKAWA, CREST.wakizashi, { deck: [CRITICAL], damage: [G1] }, { FL: G3 });
    t.attack('V', 'V').yes();
    expect([t.me.zone('hand'), t.defending]).toEqual([[G1, CRITICAL], 28_000]);
    t.noGuard().until('battle').attack('FL', 'V');
    expect([t.asking.kind, t.defending]).toEqual(['guard', 13_000]);
  });
});

describe('the crest of a Tachi', () => {
  test('retires a rear-guard for a trigger unit, which stays on the deck', () => {
    const t = mine(ICHIGO, CREST.tachi, { deck: [CRITICAL] }, { FL: G1, FR: G2 })
      .battle()
      .pick('FR');
    expect([t.opp.at('FL'), t.opp.at('FR')]).toEqual([G1, null]);
    expect([t.me.zone('deck')[0], t.me.count('drop')]).toEqual([CRITICAL, 0]);
  });

  test('discards any other card, and retires nothing', () => {
    const t = mine(ICHIGO, CREST.tachi, { deck: [G2] }, { FL: G1 }).battle();
    expect([t.asking.kind, t.opp.at('FL'), t.me.zone('drop')]).toEqual(['battle', G1, [G2]]);
  });

  test('lets the vanguard stand once after its attack, with one drive check less', () => {
    const t = mine(ICHIGO, CREST.tachi, { deck: [G2], damage: [G1, G1, G1, G1] }).battle();
    t.attack('V', 'V').noGuard().until('option').yes();
    expect([t.me.rested('V'), t.me.drive(), t.me.faceUpDamage]).toEqual([false, 1, 2]);
    t.attack('V', 'V').noGuard().until('battle');
    expect([t.me.rested('V'), t.me.faceUpDamage]).toEqual([true, 2]);
  });
});

describe('the crest of an Ootachi', () => {
  test('strengthens the attack for nothing, and lets a grade 3 rear-guard stand for a price', () => {
    const me = { FL: G3, FR: G2, rested: ['FL', 'FR'], damage: [G1] } satisfies SideSetup;
    const t = mine(HOTARUMARU, CREST.ootachi, me).battle().attack('V', 'V').yes();
    expect([t.me.rested('FL'), t.me.rested('FR'), t.attacking]).toEqual([false, true, 23_000]);
    const poor = mine(HOTARUMARU, CREST.ootachi, { FL: G3, rested: ['FL'] });
    expect(poor.battle().attack('V', 'V').attacking).toBe(23_000);
  });

  test('deals another damage if the card discarded after a hit is a trigger unit', () => {
    const hit = (third: string): number => {
      const t = mine(HOTARUMARU, CREST.ootachi, { deck: [G1, G1, third] });
      t.battle().attack('V', 'V').noGuard().until('battle');
      expect(t.me.zone('drop')).toContain(third);
      return t.opp.count('damage');
    };
    expect([hit(CRITICAL), hit(G1)]).toEqual([2, 1]);
  });
});

describe('the crest of a Yari', () => {
  const column = { FL: G1, BL: G1, FR: G2 };

  test('attacks a whole column', () => {
    const t = mine(TONBOKIRI, CREST.yari, { deck: [G1] }, column)
      .battle()
      .attack('V', 'FL');
    expect(t.expect('guard').targets).toHaveLength(2);
    t.noGuard().until('battle');
    expect([t.opp.at('FL'), t.opp.at('BL'), t.opp.at('FR')]).toEqual([null, null, G2]);
  });

  test('is much stronger with a trigger unit on the deck, and discards any other card', () => {
    const on = (top: string): unknown[] => {
      const t = mine(TONBOKIRI, CREST.yari, { deck: [top] })
        .battle()
        .attack('V', 'V');
      return [t.attacking, t.me.zone('drop')];
    };
    expect([on(CRITICAL), on(G1)]).toEqual([
      [39_000, []],
      [13_000, [G1]],
    ]);
  });
});

describe('the crest of a Naginata', () => {
  test('holds a rear-guard of no higher grade than the revealed card until the end of the next turn', () => {
    const t = mine(IWATOOSHI, CREST.naginata, { deck: [G1] }, { FL: G1, FR: G2, BL: G1, rested: ['FL'] });
    t.battle();
    expect(t.ids(t.expect('cards').from)).toEqual([G1, G1]);
    t.pick('FL');
    expect(t.me.zone('drop')).toEqual([G1]);
    expect(t.opp.has('FL', 'cannotMove') && t.opp.has('FL', 'cannotMoveToGuard')).toBe(true);
    t.endTurn().until('ride', 'main');
    expect([t.active, t.opp.rested('FL')]).toEqual(['opp', true]);
  });

  test('leaves a trigger unit on the deck', () => {
    const t = mine(IWATOOSHI, CREST.naginata, { deck: [CRITICAL] }, { FL: G0, FR: G1 }).battle();
    expect([t.opp.has('FL', 'doesNotStand'), t.opp.has('FR', 'doesNotStand')]).toEqual([true, false]);
    expect([t.me.zone('deck')[0], t.me.count('drop')]).toEqual([CRITICAL, 0]);
  });

  test('attacks the whole front row', () => {
    const t = mine(IWATOOSHI, CREST.naginata, { deck: [CRITICAL] }, { FR: G1, FL: G2, BL: G1 }).battle();
    t.attack('V', 'V');
    expect(t.expect('guard').targets).toHaveLength(3);
  });
});
