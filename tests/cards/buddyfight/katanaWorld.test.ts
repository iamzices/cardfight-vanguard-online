import { describe, expect, test } from 'vitest';
import { viewFor } from '#engine/view.ts';
import { G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const GAUGE_ZONE = 'D-PR/1241';
const ZANYA = 'DZ-TB01/012';
const TSUKIKAGE = 'DZ-TB01/013';
const AKISHOKI = 'DZ-TB01/014';
const FUUTON = 'DZ-TB01/015';
const GLASYA_LABOLAS = 'DZ-TB01/033';
const GOJINMARU = 'DZ-TB01/036';
const ZEON = 'DZ-TB01/037';
const BYAKUYA = 'DZ-TB01/038';
const SHIDEN = 'DZ-TB01/039';
const HADES_FALL = 'DZ-TB01/040';
const TSUKIKAGE_SD = 'DZ-TB01/062';
const BYAKUYA_SD = 'DZ-TB01/063';
const BODY_REPLACEMENT = 'DZ-TB01/065';
const BARE_HAND_INTERCEPT = 'DZ-TB01/066';
const SNAKE_GAZE = 'DZ-TB01/067';
const ONIMARU = 'DZ-TB01/068';
const LETHAL_FORMATION = 'DZ-TB01/069';
const SHINOBI_SCROLLS = 'DZ-TB01/T01';
/** Triggers with the icons that Secret Sword, Lethal Formation answers, and one with [Heal]. */
const CRITICAL = 'DZ-TB01/078';
const DRAW = 'DZ-TB01/076';
const FRONT = 'DZ-TB01/077';

const gauge = (n: number): SideSetup => ({ gauges: { gauge: n }, crest: [GAUGE_ZONE] });

describe('Aspiring "Ninja-user of Justice", Zanya Kisaragi', () => {
  test('lets his player play two orders in the turn of the opponent', () => {
    const orders = (vanguard: string): number => {
      const t = scenario({
        active: 'opp',
        me: { V: vanguard, hand: [BARE_HAND_INTERCEPT, BARE_HAND_INTERCEPT, BARE_HAND_INTERCEPT] },
        opp: { V: G2, FL: G2 },
      });
      t.battle().attack('FL', 'V').blitz(BARE_HAND_INTERCEPT);
      return t.expect('guard').blitz.length;
    };
    expect([orders(ZANYA), orders(G3)]).toEqual([2, 0]);
  });

  test('takes back a Ninja and one of their Arts, and turns three cards into gauge', () => {
    const t = scenario({
      me: { ...gauge(0), V: ZANYA, damage: 1, soul: [G1], drop: [BYAKUYA, FUUTON, BODY_REPLACEMENT, G1, G1] },
    });
    const [first, second] = t.acts('V');
    t.act('V', first!.key).pick(FUUTON).pick(BYAKUYA);
    expect(t.me.zone('hand').sort()).toEqual([FUUTON, BYAKUYA].sort());
    // What paid for that lies in the drop zone as well.
    t.act('V', second!.key).pick(G1, G1, BODY_REPLACEMENT);
    expect([t.me.count('gauge'), t.me.count('drop')]).toEqual([3, 1]);
  });
});

describe('Nanomachine Ninja, Tsukikage', () => {
  const called = (me: SideSetup): Scenario =>
    scenario({ me: { ...gauge(1), V: G3, hand: [TSUKIKAGE], ...me } }).call(TSUKIKAGE, 'FL');

  test('gives way to two other Ninjas', () => {
    const t = called({ drop: [BYAKUYA, TSUKIKAGE, SHIDEN, GOJINMARU] });
    t.yes().choose('drop');
    expect(t.ids(t.expect('cards').from).sort()).toEqual([BYAKUYA, SHIDEN, GOJINMARU].sort());
    t.pick(SHIDEN, GOJINMARU);
    expect([t.me.at('FL'), t.me.zone('hand').sort()]).toEqual([null, [GOJINMARU, SHIDEN].sort()]);
  });

  test('does so for the first one in a turn only', () => {
    const t = scenario({ me: { ...gauge(2), V: G3, hand: [TSUKIKAGE, TSUKIKAGE], drop: [SHIDEN] } });
    t.call(TSUKIKAGE, 'FL').no().call(TSUKIKAGE, 'FR');
    expect([t.asking.kind, t.me.at('FR')]).toEqual(['main', TSUKIKAGE]);
  });

  test('stays in the turn of the opponent for a card from hand', () => {
    const t = scenario({
      active: 'opp',
      me: { V: G3, FL: TSUKIKAGE, hand: [G1, G1] },
      opp: { V: G3 },
    });
    t.battle().attack('V', 'FL').noGuard().until('option').yes().pick(G1);
    expect([t.me.at('FL'), t.me.zone('drop')]).toEqual([TSUKIKAGE, [G1]]);
  });
});

test('Demonic Way of Hundred Demons, Akishoki is played from the drop zone and finds a Thunder Mine', () => {
  const played = (damage: number): Scenario => {
    const t = scenario({
      me: { ...gauge(1), V: G3, drop: [AKISHOKI], deck: [G1, G2, GLASYA_LABOLAS, BYAKUYA], damage },
    });
    t.play(AKISHOKI);
    expect(t.ids(t.expect('cards').from)).toEqual([GLASYA_LABOLAS]);
    return t.pick(GLASYA_LABOLAS);
  };
  const t = played(2);
  expect([t.me.zone('bind'), t.me.zone('hand'), t.me.zone('drop')]).toEqual([
    [AKISHOKI],
    [G1],
    [G1, GLASYA_LABOLAS],
  ]);
  expect(played(3).me.count('hand')).toBe(2);
});

test('Fuuton, Sweeping Whirlwind takes back a Ninja, and is worth a gauge and a card when it is discarded', () => {
  const t = scenario({ me: { V: G3, hand: [FUUTON], drop: [BYAKUYA, TSUKIKAGE, G1] } }).play(FUUTON);
  expect(t.ids(t.expect('cards').from)).toEqual([BYAKUYA, TSUKIKAGE]);
  const paid = scenario({ me: { ...gauge(1), V: G3, hand: [SHIDEN, FUUTON], deck: [G1, G1, G2, G3] } });
  paid.call(SHIDEN, 'BL').yes();
  // Electron Ninja, Shiden draws two cards for it first.
  expect([paid.me.zone('hand'), paid.me.count('gauge')]).toEqual([[G1, G1, G3], 1]);
});

describe('Ghoul Deity, Gojinmaru', () => {
  test('is called for a Tsukikage and a Byakuya, which go beneath it', () => {
    const t = scenario({ me: { ...gauge(1), V: G3, hand: [GOJINMARU], FL: TSUKIKAGE, BL: BYAKUYA_SD } });
    t.call(GOJINMARU, 'FR');
    expect([t.me.at('FL'), t.me.at('BL'), t.me.zone('gauge').sort()]).toEqual([
      null,
      null,
      [TSUKIKAGE, BYAKUYA_SD].sort(),
    ]);
    const without = scenario({ me: { ...gauge(1), V: G3, hand: [GOJINMARU], FL: TSUKIKAGE } });
    expect(without.expect('main').call).toEqual([]);
  });

  test('keeps the opponent from intercepting, and is stronger with a Ninja beneath it', () => {
    const attacked = (attacker: string, below: string): [number, number] => {
      const t = scenario({
        me: { V: G3, FL: attacker, buddySoul: { FL: [below] } },
        opp: { V: G3, FR: G2, hand: [G1] },
      });
      t.battle().attack('FL', 'V');
      return [t.expect('guard').intercept.length, t.attacking];
    };
    expect(attacked(GOJINMARU, TSUKIKAGE)).toEqual([0, 15_000]);
    expect(attacked(GOJINMARU, G1)).toEqual([0, 10_000]);
    expect(attacked(G2, TSUKIKAGE)).toEqual([1, 10_000]);
  });
});

test('Demonic Descend Ninja, Zeon calls a Thunder Mine of grade 1 or less', () => {
  const t = scenario({ me: { ...gauge(1), V: G3, hand: [ZEON], drop: [GLASYA_LABOLAS, BYAKUYA] } });
  t.call(ZEON, 'FL').to('BL');
  expect([t.me.at('BL'), t.me.zone('drop').includes(BYAKUYA)]).toEqual([GLASYA_LABOLAS, true]);
});

describe('Nanomachine Ninja, Byakuya', () => {
  test('stands for a card from hand when Zanya attacks', () => {
    const t = scenario({
      me: { V: ZANYA, FL: BYAKUYA, FR: TSUKIKAGE, hand: [G1] },
      opp: { V: G3, hand: [G1] },
    });
    t.battle().attack('FL', 'V').noGuard();
    expect(t.me.power('FL')).toBe(15_000);
    t.attack('V', 'V').yes();
    expect([t.me.rested('FL'), t.me.count('hand')]).toEqual([false, 0]);
  });

  test('"SD" also gives its [Power] when it boosts', () => {
    const t = scenario({ me: { V: G3, FL: G2, BL: BYAKUYA_SD, FR: GOJINMARU }, opp: { V: G3, hand: [G1] } });
    t.battle().attack('FL', 'V', true);
    expect(t.me.power('BL')).toBe(13_000);
  });
});

test('Nanomachine Ninja, Tsukikage "SD" calls its partner for a gauge, and goes beneath another Ninja once', () => {
  const t = scenario({ me: { ...gauge(1), V: G3, hand: [TSUKIKAGE_SD], drop: [BYAKUYA_SD], FR: BYAKUYA } });
  t.call(TSUKIKAGE_SD, 'FL').yes().pick(BYAKUYA_SD).to('BL');
  expect(t.me.at('BL')).toBe(BYAKUYA_SD);
  t.act('FL').pick('FR');
  expect([t.me.at('FL'), t.me.zone('gauge')]).toEqual([null, [TSUKIKAGE_SD]]);
});

describe('Art of Explosive Hades Fall', () => {
  /** It is played with this card of the deck beneath it, and the opponent goes on with its turn. */
  const waiting = (secret: string): Scenario => {
    const t = scenario({
      me: { ...gauge(1), V: G3, hand: [HADES_FALL], deck: [secret] },
      opp: { V: G3, hand: [G2, G1] },
    });
    return t.play(HADES_FALL).pick(secret).endTurn().until('main');
  };

  test('takes a card from the deck beneath it, which only its player can look at', () => {
    const { game } = waiting(G2).match;
    const [secret] = game.s.players[0].gauge;
    const seen = ([0, 1] as const).map((side) => viewFor(game, side).cards[secret!]?.def);
    expect(seen).toEqual([G2, undefined]);
  });

  test('retires a unit of that grade that the opponent calls, if its player gives the card away', () => {
    const t = waiting(G2).call(G2, 'FL').yes();
    expect([t.opp.at('FL'), t.me.zone('gauge'), t.me.zone('order')]).toEqual([null, [], [HADES_FALL]]);
    const other = waiting(G2).call(G1, 'FL');
    expect(other.expect('option', 'me').idle).toBe(true);
    other.yes();
    expect([other.opp.at('FL'), other.me.zone('gauge')]).toEqual([G1, []]);
  });
});

test('Art of Body Replacement protects a unit, takes back a Ninja, and is removed', () => {
  const t = scenario({
    active: 'opp',
    me: { V: G3, hand: [BODY_REPLACEMENT, G1], drop: [BYAKUYA] },
    opp: { V: G3 },
  });
  t.battle().attack('V', 'V').blitz(BODY_REPLACEMENT);
  expect([t.me.zone('hand'), t.me.zone('removed'), t.me.has('V', 'cannotBeHit')]).toEqual([
    [BYAKUYA],
    [BODY_REPLACEMENT],
    true,
  ]);
});

describe('an order for a unit that is attacked', () => {
  const struck = (order: string, attacker: 'V' | 'FL', hand: string[] = []): Scenario =>
    scenario({ active: 'opp', me: { V: G3, hand: [order, ...hand] }, opp: { V: G3, FL: G2 } })
      .battle()
      .attack(attacker, 'V')
      .blitz(order);

  test('strengthens it, and draws a card against a vanguard', () => {
    const t = struck(BARE_HAND_INTERCEPT, 'V').yes();
    expect([t.me.power('V'), t.me.count('hand')]).toEqual([28_000, 1]);
    expect(struck(BARE_HAND_INTERCEPT, 'FL').me.count('hand')).toBe(0);
  });

  test('keeps an attacking rear-guard at [Rest] for a card from hand, whatever should let it stand', () => {
    const t = struck(SNAKE_GAZE, 'FL', [G1, G1]).yes().pick(G1);
    expect([t.me.power('V'), t.opp.has('FL', 'doesNotStand')]).toEqual([28_000, true]);
    expect(t.opp.has('FL', 'notStoodByCards')).toBe(true);
    expect(struck(SNAKE_GAZE, 'V', [G1]).me.count('hand')).toBe(1);
  });
});

test('Five Heavenly Swords, Onimaru gives [Critical] for a card of the soul, and is used up by that', () => {
  const attacked = (answer: 'yes' | 'no'): Scenario => {
    const t = scenario({ me: { V: G3, arms: [ONIMARU], soul: [G1] }, opp: { V: G3, hand: [G1] } });
    t.battle().attack('V', 'V')[answer]();
    expect(t.attacking).toBe(18_000);
    return t;
  };
  const t = attacked('yes');
  expect(t.me.critical('V')).toBe(2);
  expect(t.noGuard().until('battle').me.zone('beside')).toEqual([]);
  expect(attacked('no').noGuard().until('battle').me.zone('beside')).toEqual([ONIMARU]);
});

describe('Secret Sword, Lethal Formation', () => {
  /** It is put into the order zone with this card beneath it, and the opponent attacks and reveals the other one. */
  const checked = (secret: string, revealed: string): Scenario => {
    const t = scenario({
      me: { ...gauge(3), V: ZANYA, hand: [LETHAL_FORMATION, G1], deck: [secret] },
      opp: { V: G3, FL: G2, hand: [G1, G1], deck: [G2, revealed, G2, G2] },
    });
    expect(t.expect('main').order).toEqual([]);
    t.endTurn().yes().choose('deck').pick(secret);
    expect([t.me.zone('order'), t.me.count('gauge')]).toEqual([[LETHAL_FORMATION], 1]);
    return t.until('main').battle().attack('V', 'V').noGuard();
  };

  test('takes the [Power] of a [Critical] trigger, and its [Critical] as well', () => {
    const t = checked(CRITICAL, CRITICAL).yes().trigger('FL', 'V');
    expect([t.opp.power('FL'), t.me.count('damage')]).toEqual([10_000, 1]);
    const { game } = t.match;
    expect(game.card(game.s.players[0].gauge[0]!).up).toBe(true);
  });

  test('takes a card from the hand of the opponent for a [Draw] trigger', () => {
    const t = checked(DRAW, DRAW).yes();
    const hand = t.opp.count('hand');
    t.pick(G1);
    expect(t.opp.zone('drop')).toEqual([G1]);
    // The trigger still lets its player draw.
    expect(t.opp.count('hand')).toBe(hand + 2);
    expect(t.opp.power('V')).toBe(13_000);
  });

  test('weakens the whole front row for a [Front] trigger', () => {
    const t = checked(FRONT, FRONT).yes();
    expect([t.opp.power('V'), t.opp.power('FL')]).toEqual([3000, 0]);
  });

  test('has nothing against a trigger of another kind', () => {
    const t = checked(CRITICAL, FRONT);
    expect(t.opp.power('FL')).toBe(20_000);
  });
});

describe('Shinobi Scrolls', () => {
  /** A card from hand has gone beneath it for a gauge. */
  const kept = (secret: string, me: SideSetup = {}): Scenario => {
    const t = scenario({
      me: { ...gauge(1), V: ZANYA, order: [SHINOBI_SCROLLS], hand: [secret], deck: [G1, G2], ...me },
      opp: { V: G3, hand: [G1] },
    });
    const [puts] = t.acts(SHINOBI_SCROLLS);
    t.act(SHINOBI_SCROLLS, puts!.key);
    // Several gauges or cards to choose from
    while (t.asking.kind === 'cards') t.pick(t.expect('cards').verb === 'Pay' ? G1 : secret);
    expect([t.me.zone('hand').at(-1), t.me.zone('gauge').includes(secret)]).toEqual([G1, true]);
    return t;
  };

  test('keeps an order, which is played from there as one of the orders of the turn', () => {
    const t = kept(FUUTON, { drop: [BYAKUYA], hand: [FUUTON, FUUTON] });
    t.act(SHINOBI_SCROLLS);
    expect([t.me.zone('gauge'), t.me.zone('drop')]).toEqual([[], [G1, FUUTON]]);
    expect([t.me.zone('hand').includes(BYAKUYA), t.expect('main').order]).toEqual([true, []]);
    // A blitz order has to wait for an attack.
    expect(
      kept(SNAKE_GAZE)
        .acts(SHINOBI_SCROLLS)
        .map(({ idle }) => idle),
    ).toEqual([true]);
  });

  test('plays a blitz order when the vanguard is attacked', () => {
    const t = kept(BARE_HAND_INTERCEPT).endTurn().until('main').battle().attack('V', 'V');
    t.yes();
    if (t.asking.kind === 'option') t.no();
    expect(t.me.power('V')).toBe(28_000);
  });

  test('lets the Secret Sword go to the order zone at the end of the turn', () => {
    const t = kept(LETHAL_FORMATION, gauge(4)).endTurn().yes().until('cards').pick();
    expect(t.me.zone('order')).toEqual([SHINOBI_SCROLLS, LETHAL_FORMATION]);
  });
});
