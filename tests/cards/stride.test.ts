/** Stride and what goes with it: G units, hearts, crests, locked cards, dominated units, and Hollow. */
import { describe, expect, test } from 'vitest';
import { cont } from '#engine/abilities.ts';
import { card } from '../support/card.ts';
import { G0, G1, G2, G3, scenario } from '../support/scenario.ts';

const CHRONOJET = 'D-SS03/001';
const CREST = 'D-SS03/T03';
const NEXTAGE = 'D-SS03/017';
const FATERIDER = 'D-SS03/018';
const MASERGEAR = 'D-SS03/003';
const DRAN = 'D-SS03/004';
const BREATH = 'D-SS03/009';
const MESSIAH = 'D-SS04/001';
const MESSIAH_CREST = 'D-SS04/019';
const EXCELICS = 'D-SS04/017';
const ARRESTER = 'D-SS04/007';
const OBORO = 'D-SS09/001';
const OBORO_CREST = 'D-SS09/T01';
const MUKURO = 'D-SS09/017';
const LUARD = 'D-SS10/001';
const LUARD_CREST = 'D-SS10/T01';
const DRAGDRIVER = 'D-SS10/018';
const LIAFAIL = 'D-SS10/002';
const COLOMBARD = 'DZ-SS03/002';

/** A vanguard of grade 3 on either side, a crest, and G units to stride. */
const ready = { V: CHRONOJET, crest: [CREST], gzone: [NEXTAGE, FATERIDER] };

describe('the stride step', () => {
  test('comes after the ride, for a crest that allows it and two vanguards of grade 3', () => {
    const t = scenario({ phase: 'ride', me: { ...ready, hand: [CHRONOJET, G1] } }).until('stride');
    expect(t.ids(t.expect('stride').units)).toEqual([NEXTAGE, FATERIDER]);
    const without = (me: object, opp = {}) =>
      scenario({ phase: 'ride', me: { ...ready, hand: [CHRONOJET, G1], ...me }, opp }).until('main', 'stride')
        .asking.kind;
    expect(without({ crest: [] })).toBe('main');
    expect(without({ gzone: [] })).toBe('main');
    // Nextage asks for a Chronojet, and the other one for a grade 3 in all.
    expect(without({ hand: [G1, G1] })).toBe('main');
    expect(without({}, { V: G2 })).toBe('main');
  });

  test('puts the G unit on the vanguard, which gives it its name and power', () => {
    const t = scenario({ phase: 'ride', me: { ...ready, hand: [CHRONOJET, G1] } })
      .until('stride')
      .stride(NEXTAGE);
    t.until('main');
    expect([t.me.at('V'), t.me.zone('heart'), t.me.zone('drop')]).toEqual([
      NEXTAGE,
      [CHRONOJET],
      [CHRONOJET],
    ]);
    const { game } = t.match;
    expect(game.names(t.me.uid('V'))).toEqual(['Chronodragon Nextage', 'Chronojet Dragon']);
    // 15,000, the 13,000 that the crest makes of its heart, and 5,000 for one face up G unit … on the circle.
    expect([t.me.power('V'), t.me.drive('V')]).toEqual([28_000, 3]);
  });

  test('is paid with grades of three or more in all, and a card that may be a grade 3', () => {
    const t = scenario({ phase: 'ride', me: { ...ready, hand: [G1, G2, BREATH] } }).until('stride');
    t.stride(FATERIDER);
    expect(() => t.pick(G1)).toThrow('not enough');
    t.pick(BREATH).until('main');
    expect(t.me.zone('hand')).toEqual([G1, G2]);
  });

  test('ends with the turn: the G unit goes back face up, and the vanguard leads again', () => {
    const t = scenario({ phase: 'ride', me: { ...ready, hand: [CHRONOJET] } })
      .until('stride')
      .stride(NEXTAGE);
    t.until('main').endTurn().until('main');
    expect([t.active, t.me.at('V'), t.me.zone('heart')]).toEqual(['opp', CHRONOJET, []]);
    const [back] = t.match.game.s.players[0].gzone.filter((uid) => t.match.game.card(uid).up);
    expect(t.match.game.card(back!).def).toBe(NEXTAGE);
  });

  test('shows the opponent only what lies face up', () => {
    const t = scenario({ me: { ...ready, strode: [NEXTAGE] } });
    const theirs = t.match.view(1);
    expect(theirs.sides[0].gzone.map((uid) => theirs.cards[uid]!.def)).toEqual([
      undefined,
      undefined,
      NEXTAGE,
    ]);
  });
});

describe('Chronojet Dragon', () => {
  test('comes with a crest that lets him stride', () => {
    const t = scenario({ phase: 'ride', me: { V: DRAN, ride: [MASERGEAR], hand: [G1] }, opp: { V: G1 } });
    t.ride(MASERGEAR).until('main');
    const { crest } = t.match.game.s.players[0];
    expect(crest.map((uid) => t.match.game.def(uid).name)).toContain('Chronojet Dragon');
  });

  test('sends a rear-guard away when his G unit strides, although he is only its heart by then', () => {
    const me = { ...ready, hand: [CHRONOJET], damage: 1 };
    const t = scenario({ phase: 'ride', me, opp: { FL: G2 } })
      .until('stride')
      .stride(NEXTAGE)
      .yes()
      .until('main');
    expect([t.opp.at('FL'), t.me.zone('damage').length]).toEqual([null, 1]);
  });

  const BALIH = 'DZ-SS15/LG13';
  /** Mystery-flare has attacked, with five face up cards in the G zone, and `hand` to pay with. */
  const mysteryFlare = (hand: string[]) => {
    const MYSTERY_FLARE = 'DZ-SS15/LG12';
    const gzone = [MYSTERY_FLARE, FATERIDER];
    const strode = [NEXTAGE, NEXTAGE, NEXTAGE, FATERIDER];
    const me = { V: BALIH, crest: [CREST], FL: G2, gzone, strode, hand: [CHRONOJET, ...hand] };
    const t = scenario({ phase: 'ride', me, opp: { V: G3 } })
      .until('stride')
      .stride(MYSTERY_FLARE);
    return t.pick(CHRONOJET).until('main').act('V').battle().attack('V', 'V').noGuard();
  };

  test('has another turn after Mystery-flare for four cards with different grades', () => {
    expect(mysteryFlare([G0, G1, G2, G2]).asking.kind).not.toBe('option');
    // Steam Breath may be discarded as any grade from 0 to 3.
    const STEAM_BREATH = 'DZ-SS15/LG16';
    const t = mysteryFlare([G0, G1, G2, STEAM_BREATH]).until('option').yes();
    expect(t.expect('cards').min).toBe(4);
    t.pick(G0, G1, G2, STEAM_BREATH).until('main');
    expect([t.active, t.me.at('V')]).toEqual(['me', BALIH]);
  });

  test('keeps the power “until the end of your opponent’s next turn” through a turn of his own', () => {
    const t = mysteryFlare([G0, G1, G2, G3]).until('option').yes().until('main');
    expect([t.active, t.me.power('FL')]).toEqual(['me', 15_000]);
    t.endTurn().until('main');
    expect([t.active, t.me.power('FL')]).toEqual(['opp', 15_000]);
    t.endTurn().until('main');
    expect([t.active, t.me.power('FL')]).toEqual(['me', 10_000]);
  });

  test('calls a unit one grade above the rear-guard that Faterider puts away', () => {
    const me = { V: FATERIDER, FL: G1, gzone: [NEXTAGE], damage: 1, deck: [G1, G2, G3] };
    const t = scenario({ phase: 'battle', me, opp: { V: G3 } })
      .attack('V', 'V')
      .until('option')
      .yes();
    expect(t.ids(t.expect('cards').from)).toEqual([G2]);
    t.pick(G2).to('FL');
    expect(t.me.at('FL')).toBe(G2);
  });

  test('stands again after Nextage has attacked', () => {
    const me = { ...ready, hand: [CHRONOJET, G1, G1], damage: 1, strode: [FATERIDER] };
    const t = scenario({ phase: 'ride', me, opp: { hand: 0 } })
      .until('stride')
      .stride(NEXTAGE)
      .until('main');
    t.battle().attack('V', 'V').until('option').yes().until('battle');
    expect([t.me.at('V'), t.me.rested('V'), t.me.drive('V')]).toEqual([CHRONOJET, false, 2]);
  });
});

describe('locked cards', () => {
  const me = { V: MESSIAH, crest: [MESSIAH_CREST], gzone: [EXCELICS], hand: [MESSIAH], damage: 2, FL: G2 };
  test('are no units, and nothing can be called over them', () => {
    const t = scenario({ phase: 'ride', me, opp: { FL: G2 } })
      .until('stride')
      .stride(EXCELICS)
      .yes()
      .until('main');
    const { game } = t.match;
    expect([game.lockedOf(0).length, game.lockedOf(1).length]).toEqual([1, 1]);
    expect([game.rearsOf(0), game.rearsOf(1)]).toEqual([[], []]);
    const [card] = t.match.view(0).sides[1].circles.FL
      ? [t.match.view(0).cards[t.match.view(0).sides[1].circles.FL!]!]
      : [];
    expect(card).toMatchObject({ locked: true, up: false });
  });
  test('stand up at the end of their owner’s turn', () => {
    const t = scenario({ phase: 'ride', me: { ...me, crest: [CREST, MESSIAH_CREST] }, opp: { FL: G2 } });
    t.until('stride').stride(EXCELICS).yes().until('main').endTurn().until('main');
    // The crest frees the opponent's as well, and binds them.
    expect([t.me.at('FL'), t.match.game.lockedOf(0), t.opp.at('FL'), t.opp.count('bind')]).toEqual([
      G2,
      [],
      null,
      1,
    ]);
  });
  test('come from abilities such as Arrester Messiah’s', () => {
    const t = scenario({ me: { V: MESSIAH, FL: ARRESTER, strode: [EXCELICS] }, opp: { hand: 1 } }).battle();
    t.attack('FL', 'V');
    expect(t.attacking).toBe(15_000);
    t.noGuard().until('battle');
    expect(t.match.game.lockedOf(0)).toHaveLength(1);
  });
});

describe('Shiranui', () => {
  const me = { V: OBORO, crest: [OBORO_CREST], gzone: [MUKURO], hand: [OBORO], strode: [MUKURO], soul: 2 };
  test('has a unit of the opponent attack another one', () => {
    const t = scenario({ phase: 'ride', me, opp: { FL: G2, FR: G1, hand: 0, drop: 0 } })
      .until('stride')
      .stride(MUKURO);
    t.until('cards').pick(...t.ids([t.opp.uid('FL')]));
    // Its victim: the vanguard or the other rear-guard.
    t.pick(G1).until('main');
    expect([t.opp.at('FL'), t.opp.at('FR'), t.opp.rested('FL')]).toEqual([G2, null, true]);
  });
  test('turns their vanguard on their own rear-guard, with his own drive checks', () => {
    const t = scenario({ me: { ...me, V: OBORO }, phase: 'ride', opp: { FL: G2, hand: 0 } }).until('stride');
    t.stride(MUKURO).pick().until('main');
    const hand = t.me.count('hand');
    t.act(MUKURO).until('main');
    expect([t.opp.count('damage'), t.opp.at('FL'), t.me.count('hand')]).toEqual([1, null, hand + 2]);
  });
});

test('Luard strides for free once per ritual, and his units come with grade 1 cards in the drop', () => {
  const ones = [G1, G1, G1];
  const me = { V: LUARD, crest: [LUARD_CREST], gzone: [DRAGDRIVER], hand: 0, drop: ones };
  const t = scenario({ phase: 'ride', fresh: true, me })
    .yes()
    .until('stride')
    .stride(DRAGDRIVER)
    .until('main');
  expect([t.me.at('V'), t.me.count('drop')]).toEqual([DRAGDRIVER, 1]);
  const few = { ...me, drop: ones.slice(1) };
  expect(scenario({ phase: 'ride', fresh: true, me: few }).until('main', 'stride').asking.kind).toBe('main');
});

test('Draganger, Ogma makes the opponent retire as many units, and stands one with a ritual as he attacks', () => {
  const OGMA = 'DZ-BT12/011';
  const steady = card([cont('RC', (c) => c.flag(c.self, 'cannotBeRetired'))]);
  const t = scenario({
    phase: 'ride',
    me: {
      V: LUARD,
      crest: [LUARD_CREST],
      gzone: [OGMA],
      strode: [OGMA, OGMA, DRAGDRIVER],
      hand: [G3],
      drop: Array<string>(5).fill(G1),
      soul: 1,
      damage: 1,
      FL: G1,
      FR: G2,
      BL: G3,
      BR: LIAFAIL,
      rested: ['BR'],
    },
    opp: { FL: steady, FR: G1, BC: G2, BL: G1, hand: 1 },
  });
  // Luard himself has an offer first, which would cost the same Counter-Blast.
  t.until('stride').stride(OGMA).no().act('V').pick('FL', 'FR', 'BL').pick('FL', 'FR', 'BC');
  expect([t.opp.at('FL'), t.opp.at('FR'), t.opp.at('BC'), t.opp.at('BL')]).toEqual([steady, null, null, G1]);
  expect(t.me.count('hand')).toBe(1);
  const power = t.me.power('V');
  t.battle().attack('V', 'V').yes().expect('guard');
  // 5,000 for each of the two that lie face up.
  expect([t.me.rested('BR'), t.me.power('BR'), t.me.power('V')]).toEqual([false, 20_000, power + 10_000]);
});

test('a troupe that nobody was called for does not take the vanguard along', () => {
  // "At the end of that turn, put that called unit into the soul": there is none.
  const me = {
    V: 'DZ-SS02/001',
    crest: ['DZ-SS02/T01'],
    gzone: ['DZ-SS02/018'],
    hand: ['DZ-SS02/001'],
    damage: 1,
  };
  const t = scenario({ phase: 'ride', me: { ...me, soul: 0 } })
    .until('stride')
    .stride('DZ-SS02/018')
    .yes();
  t.until('cards').pick().until('main').endTurn().until('main');
  expect([t.active, t.me.at('V')]).toEqual(['opp', 'DZ-SS02/001']);
});

test('a hollowed unit is stronger, and leaves at the end of the turn', () => {
  const t = scenario({ me: { hand: [COLOMBARD] }, opp: { hand: 1 } })
    .call(COLOMBARD, 'FL')
    .yes()
    .battle();
  t.attack('FL', 'V');
  expect(t.attacking).toBe(15_000);
  t.noGuard().endTurn().until('main');
  expect([t.me.at('FL'), t.me.zone('drop')]).toEqual([null, [COLOMBARD]]);
  const kept = scenario({ me: { hand: [COLOMBARD] } })
    .call(COLOMBARD, 'FL')
    .no()
    .endTurn()
    .until('main');
  expect(kept.me.at('FL')).toBe(COLOMBARD);
});
