import { describe, expect, test } from 'vitest';
import { act } from '#engine/abilities.ts';
import { card } from '../../support/card.ts';
import { G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const GAUGE_ZONE = 'D-PR/1241';
const TETSUYA = 'DZ-TB01/009';
const BODY_DUPLICATION = 'DZ-TB01/010';
const NICE_ONE = 'DZ-TB01/011';
const YAMIGEDO = 'DZ-TB01/018';
const THUNDER_MINE_STANCE = 'DZ-TB01/027';
const SECOND_OMNI = 'DZ-TB01/030';
const DANCE = 'DZ-TB01/031';
const DUNSTAN = 'DZ-TB01/032';
const DEMON_LORD = 'DZ-TB01/034';
const DANCEROOM = 'DZ-TB01/035';
const LETS_PLAY = 'DZ-TB01/057';
const ELIGOS = 'DZ-TB01/058';
const DEVIL_ADVANTAGE = 'DZ-TB01/059';
const SOLOMONS_SHIELD = 'DZ-TB01/060';
const HARDCORE = 'DZ-TB01/061';
const BUER = 'DZ-TB01/103';
const GAMIGIN = 'DZ-TB01/104';
const MIND_OF_HARDCORE = 'DZ-TB01/107';

const paid: SideSetup = { gauges: { gauge: 1 }, crest: [GAUGE_ZONE] };
/** Retires every rear-guard of the opponent. */
const SWEEPER = card([act('RC', {}, (c) => void c.retire(c.oppRears()))]);

describe('Give the Whole World a Spark, Tetsuya Kurodake', () => {
  test('takes back an order when he is placed', () => {
    const t = scenario({
      me: { V: G2, hand: [TETSUYA], drop: [NICE_ONE, DANCEROOM, G1] },
      phase: 'ride',
      fresh: true,
    });
    t.ride(TETSUYA);
    expect(t.ids(t.expect('cards').from)).toEqual([NICE_ONE, DANCEROOM]);
    t.pick(DANCEROOM);
    expect(t.me.zone('hand')).toContain(DANCEROOM);
  });

  const attacked = (me: SideSetup, opponent = G3): Scenario =>
    scenario({ me: { V: TETSUYA, damage: 2, ...me }, opp: { V: opponent } })
      .battle()
      .attack('V', 'V');

  test('calls one of the 72 Pillars when he attacks', () => {
    const t = attacked({ drop: [DEMON_LORD, DANCE, G1] }, G2).yes();
    expect(t.ids(t.expect('cards').from)).toEqual([DEMON_LORD]);
  });

  test('calls two of them against a vanguard of grade 3 if two more go to the bottom of the deck', () => {
    const t = attacked({ drop: [DEMON_LORD, BODY_DUPLICATION, DANCE, DANCE] });
    t.yes().yes().pick(DANCE, DANCE).to('FL').to('FR');
    expect([t.me.at('FL'), t.me.at('FR'), t.me.zone('drop')]).toEqual([DEMON_LORD, BODY_DUPLICATION, []]);
  });

  test('can still call only one then', () => {
    const t = attacked({ drop: [DEMON_LORD, DANCE, DANCE] });
    t.yes().no().pick(DEMON_LORD).to('BL');
    expect([t.me.at('BL'), t.me.count('drop')]).toEqual([DEMON_LORD, 2]);
  });
});

test('Art of Body Duplication! Asmodai gives way to another Asmodai that the vanguard allows', () => {
  const t = scenario({ me: { V: G2, FL: BODY_DUPLICATION, drop: [DEMON_LORD, SECOND_OMNI] } });
  t.act('FL').to('FR');
  expect([t.me.at('FL'), t.me.at('FR'), t.me.zone('drop').length]).toEqual([null, DEMON_LORD, 2]);
});

test('Nice one! draws two cards for a gauge', () => {
  const t = scenario({ me: { ...paid, V: G3, hand: [NICE_ONE] } }).play(NICE_ONE);
  expect([t.me.count('hand'), t.me.count('gauge')]).toEqual([2, 0]);
});

describe('Second Omni Demon Lord, Asmodai', () => {
  test('is alone, and strong next to Tetsuya Kurodake', () => {
    const t = scenario({
      me: { ...paid, V: TETSUYA, FL: SECOND_OMNI, hand: [SECOND_OMNI], gauges: { gauge: 2 } },
    });
    expect([t.expect('main').call, t.me.power('FL')]).toEqual([[], 23_000]);
    expect(scenario({ me: { V: G3, FL: SECOND_OMNI }, active: 'opp' }).me.power('FL')).toBe(13_000);
  });

  test('costs its player damage when it leaves, or a card from hand if it is to stay in the turn of the opponent', () => {
    const swept = (answer: 'yes' | 'no'): Scenario => {
      const t = scenario({
        active: 'opp',
        me: { V: G3, FL: SECOND_OMNI, hand: [G1, G1] },
        opp: { FL: SWEEPER },
      });
      return t.act('FL')[answer]();
    };
    const stays = swept('yes').pick(G1);
    expect([stays.me.at('FL'), stays.me.count('hand'), stays.me.count('damage')]).toEqual([
      SECOND_OMNI,
      1,
      0,
    ]);
    const leaves = swept('no');
    expect([leaves.me.at('FL'), leaves.me.count('hand'), leaves.me.count('damage')]).toEqual([null, 2, 1]);
  });

  test('stands for a second attack, and retires a rear-guard that has attacked it', () => {
    const t = scenario({ me: { V: G3, FL: SECOND_OMNI, damage: 1 } })
      .battle()
      .attack('FL', 'V')
      .yes();
    expect(t.me.rested('FL')).toBe(false);
    const struck = scenario({ active: 'opp', me: { V: G3, FL: SECOND_OMNI }, opp: { FL: G2, V: G2 } });
    struck.battle().attack('FL', 'FL').noGuard();
    expect([struck.me.at('FL'), struck.opp.at('FL')]).toEqual([SECOND_OMNI, null]);
    struck.attack('V', 'FL').noGuard();
    expect(struck.opp.at('V')).toBe(G2);
  });
});

test('Dance! Asmodai draws a card for the gauge that it costs', () => {
  const t = scenario({ me: { ...paid, V: G3, hand: [DANCE] } }).call(DANCE, 'FL');
  expect([t.me.count('hand'), t.me.count('gauge')]).toEqual([1, 0]);
});

test('User of Darkness, Dunstan finds a set order, for which damage takes the place of damage', () => {
  const t = scenario({
    me: { ...paid, V: G3, hand: [DUNSTAN], damage: [THUNDER_MINE_STANCE, G1], deck: [G2, G3] },
  });
  t.call(DUNSTAN, 'FL').choose('damage').pick(THUNDER_MINE_STANCE);
  expect([t.me.zone('order'), t.me.count('damage')]).toEqual([[THUNDER_MINE_STANCE], 2]);
  const dropped = scenario({ me: { ...paid, V: G3, hand: [DUNSTAN], drop: [THUNDER_MINE_STANCE] } });
  dropped.call(DUNSTAN, 'FL').choose('drop').pick(THUNDER_MINE_STANCE);
  expect([dropped.me.zone('order'), dropped.me.count('damage')]).toEqual([[THUNDER_MINE_STANCE], 0]);
});

describe('Demon Lord, Asmodai', () => {
  test('clears a circle, or finds an order of the 72 Pillars', () => {
    const called = (): Scenario =>
      scenario({
        me: { V: G3, hand: [DEMON_LORD], damage: 1, deck: [NICE_ONE, DANCEROOM] },
        opp: { FL: G2 },
      })
        .call(DEMON_LORD, 'FL')
        .yes();
    const clears = called().choose(0);
    expect(clears.opp.at('FL')).toBe(null);
    const finds = called().choose(1);
    expect(finds.ids(finds.expect('cards').from)).toEqual([DANCEROOM]);
    expect(finds.pick(DANCEROOM).me.zone('hand')).toEqual([DANCEROOM]);
  });

  test('attacks a unit of grade 3 with more [Power] under Tetsuya, and with more still next to the Second Omni', () => {
    const power = (me: SideSetup, target: 'V' | 'FL' = 'V'): number =>
      scenario({ me: { FL: DEMON_LORD, ...me }, opp: { V: G3, FL: G2 } })
        .battle()
        .attack('FL', target)
        .me.power('FL');
    expect([
      power({ V: TETSUYA }),
      power({ V: TETSUYA, BL: SECOND_OMNI }),
      power({ V: TETSUYA }, 'FL'),
      power({ V: G3, BL: SECOND_OMNI }),
    ]).toEqual([13_000, 18_000, 8000, 8000]);
  });
});

test('Noisy Danceroom makes the 72 Pillars intercept, and takes one back for a gauge', () => {
  const me: SideSetup = {
    ...paid,
    V: TETSUYA,
    order: [DANCEROOM],
    FL: DEMON_LORD,
    BL: DEMON_LORD,
    FR: YAMIGEDO,
  };
  const t = scenario({ me, active: 'opp' });
  expect((['FL', 'BL', 'FR'] as const).map((circle) => t.me.power(circle))).toEqual([13_000, 8000, 13_000]);
  expect([t.me.has('FL', 'intercept'), t.me.has('BL', 'intercept')]).toEqual([true, false]);
  const mine = scenario({ me }).act(DANCEROOM).pick('BL');
  expect([mine.me.at('BL'), mine.me.zone('hand'), mine.canAct(DANCEROOM)]).toEqual([
    null,
    [DEMON_LORD],
    false,
  ]);
});

test('Let’s Play! Asmodai turns an Asmodai into gauge, and intercepts with more under Tetsuya', () => {
  const t = scenario({ me: { ...paid, V: G3, hand: [LETS_PLAY], drop: [DANCE, ELIGOS] } });
  t.call(LETS_PLAY, 'FL').pick(DANCE);
  expect(t.me.zone('gauge')).toContain(DANCE);
  const guarded = (vanguard: string): number =>
    scenario({
      active: 'opp',
      me: { V: vanguard, FL: LETS_PLAY, order: [DANCEROOM], hand: [G1] },
      opp: { V: G3 },
    })
      .battle()
      .attack('V', 'V')
      .guard('FL').defending;
  expect(guarded(TETSUYA)).toBe(13_000 + 10_000);
});

test('Devil Advantage takes back two of the 72 Pillars with the same name, or none', () => {
  const played = (drop: string[]): Scenario =>
    scenario({ me: { ...paid, V: G3, hand: [DEVIL_ADVANTAGE], drop } }).play(DEVIL_ADVANTAGE);
  const t = played([DANCE, DEMON_LORD, DANCE, ELIGOS, ELIGOS]);
  if (t.asking.kind === 'cards') t.pick(DANCE, DANCE);
  expect(t.me.zone('hand')).toEqual([DANCE, DANCE]);
  expect(played([DANCE, DEMON_LORD, ELIGOS, ELIGOS]).me.zone('hand')).toEqual([]);
});

test('Solomon’s Shield protects a unit and takes back a normal order', () => {
  const t = scenario({
    active: 'opp',
    me: { V: G3, hand: [SOLOMONS_SHIELD, G1], drop: [NICE_ONE, DANCEROOM] },
    opp: { V: G3 },
  });
  t.battle().attack('V', 'V').blitz(SOLOMONS_SHIELD);
  expect([t.me.zone('hand'), t.me.zone('removed'), t.me.has('V', 'cannotBeHit')]).toEqual([
    [NICE_ONE],
    [SOLOMONS_SHIELD],
    true,
  ]);
});

describe('Diabolical Hardcore!', () => {
  const ended = (damage: number, pillars: number): Scenario => {
    const me: SideSetup = {
      ...paid,
      V: G3,
      gauges: { gauge: 3 },
      hand: [HARDCORE],
      FL: DANCE,
      FR: DANCE,
      ...(pillars > 2 && { BL: DEMON_LORD }),
    };
    return scenario({ me, opp: { V: G3, damage } }).endTurn();
  };

  test('deals one damage at the end of the turn', () => {
    const t = ended(4, 3).yes();
    expect([t.until('ride').opp.count('damage'), t.me.zone('drop').includes(HARDCORE)]).toEqual([5, true]);
  });

  test('asks for little damage and many of the 72 Pillars', () => {
    expect([ended(5, 3).active, ended(4, 2).active]).toEqual(['opp', 'opp']);
  });
});

test('Demon Doctor, Buer brings a gauge, and goes to the drop zone at the end of the turn for it', () => {
  const called = (answer: 'yes' | 'no'): Scenario =>
    scenario({ me: { ...paid, V: G3, hand: [BUER] }, opp: { V: G3 } })
      .call(BUER, 'BL')
      [answer]();
  const t = called('yes');
  expect([t.me.count('gauge'), t.me.at('BL')]).toEqual([2, BUER]);
  expect(t.endTurn().until('ride').me.at('BL')).toBe(null);
  expect(called('no').endTurn().until('ride').me.at('BL')).toBe(BUER);
});

test('Demon Realm Architect, Gamigin finds a set order for a gauge', () => {
  const t = scenario({
    me: { ...paid, V: G3, hand: [GAMIGIN], deck: [NICE_ONE, DANCEROOM, THUNDER_MINE_STANCE] },
  });
  t.call(GAMIGIN, 'BL').yes();
  expect(t.ids(t.expect('cards').from)).toEqual([DANCEROOM, THUNDER_MINE_STANCE]);
});

test('Mind of Hardcore turns three of the 72 Pillars into gauge', () => {
  const me: SideSetup = { ...paid, V: G3, FL: DANCE, hand: [MIND_OF_HARDCORE], drop: [DANCE, ELIGOS, G1] };
  expect(scenario({ me }).expect('main').order).toEqual([]);
  const t = scenario({ me: { ...me, FR: DEMON_LORD } })
    .play(MIND_OF_HARDCORE)
    .pick(DANCE, ELIGOS);
  expect(t.me.count('gauge')).toBe(3);
});

test.each([ELIGOS, 'DZ-TB01/050', 'DZ-TB01/051', 'DZ-TB01/064'])('the sentinel %s protects a unit', (id) => {
  const guarded = (hand: string[]): Scenario =>
    scenario({ active: 'opp', me: { V: G3, hand: [id, ...hand] }, opp: { V: G3 } })
      .battle()
      .attack('V', 'V')
      .guard(id);
  const t = guarded([G1, G2]).until('cards').pick(G1);
  expect([t.me.has('V', 'cannotBeHit'), t.me.zone('hand')]).toEqual([true, [G2]]);
  // With a single card left, nothing is discarded.
  expect(guarded([G1]).until('guard').me.zone('hand')).toEqual([G1]);
});
