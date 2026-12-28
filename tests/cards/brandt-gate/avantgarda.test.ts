import { describe, expect, test } from 'vitest';
import { G1, G2, G3, type SideSetup, scenario } from '../../support/scenario.ts';

const SKYRENDER = 'D-BT09/007';
const RICHTER = 'D-BT13/008';
const MASQUES = 'DZ-BT12/009';
const SORA = 'D-BT09/078';
const STELVANE = 'D-BT09/075';
const FINDANIS = 'D-BT09/076';
const KILLSHROUD = 'D-BT09/FR24';
const DUSTING = 'D-BT09/080';
const DEATH_WINDS = 'D-BT09/079';
const RAGING_STRIKE = 'DZ-BT12/055';

/** A Skyrender with everything it needs. */
const ready = (more: SideSetup = {}): SideSetup => ({
  V: SKYRENDER,
  soul: [SORA],
  order: [KILLSHROUD],
  hand: 2,
  damage: 1,
  ...more,
});

describe('"Skyrender" Avantgarda', () => {
  test('carries out a Strategy, and stands again when its attack hits', () => {
    const t = scenario({ me: ready(), opp: { FL: G1, hand: 0 } });
    t.act('V');
    expect(t.opp.at('FL')).toBeNull();
    // +5,000 of its own and +5,000 from Killshroud.
    expect(t.me.power('V')).toBe(23_000);
    expect(t.me.count('hand')).toBe(3);
    t.battle().attack('V', 'V').until('option').yes().pick(G1);
    expect(t.me.rested('V')).toBe(false);
    expect(t.me.drive()).toBe(1);
    t.attack('V', 'V').until('ride', 'main');
    expect(t.active).toBe('opp');
  });

  test('stays at rest when its attack was stopped, unless it persona rode', () => {
    const missed = scenario({ me: ready(), opp: { hand: 3 } });
    missed.act('V').battle().attack('V', 'V').guard(G1, G1, G1).noGuard();
    expect(missed.expect('main', 'opp')).toBeDefined();

    const again = scenario({ phase: 'ride', me: ready({ hand: [SKYRENDER, G1] }), opp: { hand: 5 } });
    again.ride(SKYRENDER).act('V').battle().attack('V', 'V').guard(G1, G1, G1, G1, G1).until('option').yes();
    again.pick(G1);
    expect(again.me.rested('V')).toBe(false);
  });

  test('needs Sora Period in the soul', () => {
    expect(scenario({ me: ready({ soul: 1 }) }).canAct('V')).toBe(false);
  });
});

describe('Strategies', () => {
  test('Bomber Strategy: Dusting stops intercepting', () => {
    const board = { me: ready({ order: [DUSTING] }), opp: { FL: G2, hand: 1 } };
    const before = scenario(board).battle().attack('V', 'V').expect('guard');
    expect(before.intercept).toHaveLength(1);
    const t = scenario(board).act('V').battle().attack('V', 'V');
    expect(t.expect('guard').intercept).toHaveLength(0);
    expect(t.me.power('V')).toBe(28_000);
  });

  test('Shock Strategy: Death Winds strengthens the front row with every attack of the vanguard', () => {
    const t = scenario({ me: ready({ order: [DEATH_WINDS], FL: G2, BL: G1 }), opp: { hand: 1 } });
    t.act('V').battle().attack('V', 'V').expect('guard');
    expect(t.me.power('V')).toBe(23_000);
    expect(t.me.power('FL')).toBe(15_000);
    expect(t.me.power('BL')).toBe(8000);
  });

  test('Death Winds is wasted on a vanguard below grade 3', () => {
    const t = scenario({ me: ready({ order: [DEATH_WINDS], FL: G2 }), opp: { V: G2, hand: 1 } });
    t.act('V').battle().attack('V', 'V').expect('guard');
    expect(t.me.power('FL')).toBe(10_000);
  });

  test('Raging Strike enters the order zone when it is discarded during your turn', () => {
    const t = scenario({
      me: ready({ FL: 'D-BT09/077', soul: [SORA, G1], hand: [RAGING_STRIKE], drop: [KILLSHROUD] }),
    });
    t.act('FL').pick(G1);
    expect(t.me.zone('order')).toEqual([KILLSHROUD, RAGING_STRIKE]);
    expect(t.me.zone('hand')).toEqual([KILLSHROUD]);
  });
});

describe('"Skyrenspecter" Avantgarda Masques', () => {
  test('carries out two different Strategies and stands a rear-guard along with itself', () => {
    const t = scenario({
      me: {
        V: MASQUES,
        FL: G2,
        soul: [SORA, SKYRENDER],
        order: [RAGING_STRIKE, RAGING_STRIKE, DUSTING],
        hand: 1,
        damage: 2,
      },
      opp: { hand: 0 },
    });
    t.act('V').pick(RAGING_STRIKE).battle().yes();
    // Only Dusting is left: a second Raging Strike would have the same name.
    expect(t.me.zone('order')).toEqual([RAGING_STRIKE]);
    expect(t.me.zone('removed')).toEqual([SKYRENDER]);
    expect(t.me.power('V')).toBe(28_000);
    t.attack('FL', 'V').attack('V', 'V').until('option').yes().pick(G1).yes();
    expect([t.me.rested('V'), t.me.rested('FL')]).toEqual([false, false]);
    expect(t.me.faceUpDamage).toBe(0);
  });
});

test('"Skyrendriver" Avantgarda Richter takes over with the abilities of Skyrender, and hands back after attacking', () => {
  const t = scenario({ me: ready({ hand: [RICHTER, G1, G2, G1] }), opp: { hand: 0 } });
  t.act(RICHTER);
  expect(t.me.at('V')).toBe(RICHTER);
  expect(t.me.zone('bind')).toEqual([SKYRENDER]);
  expect(t.me.zone('soul')).toEqual([SORA]);
  t.act('V');
  expect(t.me.power('V')).toBe(23_000);
  t.battle().attack('V', 'V').until('stack').first(RICHTER).yes().pick(G1, G2);
  // Having handed over, Richter has nothing to stand up any more, so that ability is not offered.
  t.expect('battle');
  expect(t.me.at('V')).toBe(SKYRENDER);
  expect(t.me.rested('V')).toBe(false);
  expect(t.me.power('V')).toBe(23_000);
  expect(t.me.drive()).toBe(1);
});

test('the ride line finds Strategies on the way up, or calls itself when it finds none', () => {
  const setup = {
    phase: 'ride' as const,
    me: { V: STELVANE, soul: [SORA, FINDANIS], ride: [SKYRENDER], hand: 1, deck: [KILLSHROUD, DUSTING] },
  };
  const found = scenario(setup);
  found.ride(SKYRENDER);
  expect(found.expect('cards').from).toHaveLength(1);
  found.pick(DUSTING);
  expect(found.me.zone('hand')).toEqual([DUSTING]);
  const missed = scenario(setup);
  missed.ride(SKYRENDER).pick().yes().to('BL');
  expect(missed.me.at('BL')).toBe(STELVANE);
});

test('Blue Deathster, Sabine Merkmal recovers a Strategy when Avantgarda discards it', () => {
  const sabine = 'DZ-BT04/030';
  const t = scenario({ me: ready({ hand: [sabine], drop: [DUSTING], energy: 3 }), opp: { hand: 0 } });
  t.act('V').battle().attack('V', 'V').until('option').yes().pick(sabine).yes();
  expect(t.me.zone('hand')).toContain(DUSTING);
  expect(t.me.energy).toBe(0);
});

test('Klar Zielen and Nochim Occasion set Strategies, but only one of them each turn', () => {
  const [klar, nochim] = ['DZ-BT12/031', 'DZ-BT10/053'];
  const first = scenario({
    me: ready({ hand: [klar, DUSTING], drop: [nochim, RAGING_STRIKE], energy: 3 }),
  });
  expect(first.canAct(nochim)).toBe(true);
  first.call(klar, 'FL').yes().choose(0).pick(RAGING_STRIKE);
  expect(first.me.zone('order')).toEqual([KILLSHROUD, RAGING_STRIKE]);
  expect(first.me.power('FL')).toBe(15_000);
  expect(first.canAct(nochim)).toBe(false);

  const second = scenario({ me: ready({ hand: [DUSTING], drop: [nochim], deck: [G2] }) });
  second.act(nochim).pick(DUSTING);
  expect(second.me.zone('order')).toEqual([KILLSHROUD, DUSTING]);
  expect(second.me.zone('bind')).toEqual([nochim]);
  expect(second.me.zone('hand')).toEqual([G2]);
});

test('Blue Deathster, Stabil Helfen forces guards in pairs and leaves after the battle', () => {
  const helfen = 'DZ-BT04/091';
  const t = scenario({ me: { V: SKYRENDER, BC: helfen }, opp: { hand: 3 } });
  t.battle().attack('V', 'V', true).yes();
  expect(t.expect('guard').atLeast).toBe(2);
  t.noGuard().until('ride', 'main');
  expect(t.me.at('BC')).toBeNull();
});

test('Blue Deathster, Macy Distance brings back a Battleroid for one turn, into her own column', () => {
  const [macy, req] = ['DZ-BT10/030', 'D-BT10/046'];
  const t = scenario({ me: ready({ BL: macy, soul: [SORA, G1], drop: [req, 'D-BT09/077'] }) });
  // The Soul-Blast is paid with the blank; Ruri Turning is a <Human>.
  t.act('BL').pick(G1);
  expect(t.expect('circle').circles).toEqual(['FL', 'BL']);
  t.to('FL');
  expect(t.me.power('FL')).toBe(15_000);
  t.act('V');
  expect(t.me.power('FL')).toBe(20_000);
  t.endTurn().until('ride', 'main');
  expect(t.me.at('FL')).toBeNull();
  expect(t.me.at('BL')).toBe(macy);
});

test('Blue Deathster, Hanada Halfway recovers damage behind the vanguard once a Strategy was set', () => {
  const hanada = 'D-BT10/009';
  const t = scenario({ me: ready({ BC: hanada, order: [], hand: [KILLSHROUD], damage: 0, spent: 1 }) });
  t.play(KILLSHROUD).battle().attack('V', 'V', true);
  expect(t.me.faceUpDamage).toBe(1);
});

test('Ala Dargente looks for a Strategy with another name than the one just used', () => {
  const ala = 'D-SS12/063';
  const t = scenario({
    me: ready({ hand: [ala], soul: [SORA, G1], drop: [KILLSHROUD], deck: [G2, DUSTING] }),
  });
  t.act('V').call(ala, 'FL').yes().pick(G1);
  expect(t.expect('cards').from).toHaveLength(1);
  t.pick(DUSTING);
  expect(t.me.zone('hand')).toContain(DUSTING);
});

test('Blue Deathster, Sachsen Ausfuhl recovers a Strategy that he blasted out of the soul himself', () => {
  const sachsen = 'D-BT09/074';
  const t = scenario({ me: ready({ hand: [sachsen], soul: [SORA, DUSTING, G1] }) });
  t.call(sachsen, 'FL').yes().pick(DUSTING, G1);
  expect(t.me.zone('hand')).toEqual([DUSTING]);
  expect(t.me.zone('soul')).toEqual([SORA]);
});

test('a discard that is useful by itself is no waste, even without a Strategy to recover', () => {
  const ruri = 'D-BT09/077';
  const t = scenario({ me: ready({ FL: ruri, soul: [SORA, G1], hand: [RAGING_STRIKE] }) });
  expect(t.acts('FL')[0]!.idle).toBeUndefined();
  t.act('FL').pick(G1);
  expect(t.me.zone('order')).toEqual([KILLSHROUD, RAGING_STRIKE]);
  const pointless = scenario({ me: ready({ FL: ruri, soul: [SORA, G1], hand: [G1] }) });
  expect(pointless.acts('FL')[0]!.idle).toBe(true);

  // Sachsen only takes grade 2, but the other Strategy he blasts out is there for Sabine or Nochim Occasion.
  const sachsen = 'D-BT09/074';
  const blast = scenario({ me: ready({ soul: [SORA, DEATH_WINDS, G1], hand: [sachsen] }) });
  expect(blast.call(sachsen, 'FL').expect('option').idle).toBeUndefined();
  blast.yes().pick(DEATH_WINDS, G1).expect('main');
  expect(blast.me.zone('drop')).toEqual([DEATH_WINDS, G1]);
});

test('Blue Deathster, Asagi Milestone brings back an Avantgarda and grows with a Strategy', () => {
  const asagi = 'D-BT13/047';
  const t = scenario({ me: ready({ hand: [asagi], drop: [MASQUES, G3] }) });
  t.call(asagi, 'BL').yes();
  expect(t.me.zone('hand')).toEqual([MASQUES]);
  expect(t.me.power('BL')).toBe(8000);
  t.act('V');
  expect(t.me.power('BL')).toBe(13_000);
});
