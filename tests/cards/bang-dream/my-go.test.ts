import { describe, expect, test } from 'vitest';
import { G0, G1, G2, G3, type SideSetup, scenario } from '../../support/scenario.ts';

const TOMORI = 'DZ-BT01/EX11';
const DETERMINATION = 'DZ-BT01/EX12';
const SHADOW = 'DZ-BT01/EX13';
const FOREVER = 'DZ-BT01/EX14';
const ANON = 'DZ-BT01/EX15';
const RANA = 'DZ-BT01/EX16';
const SOYO = 'DZ-BT01/EX17';
const TAKI = 'DZ-BT01/EX18';
const SAKIKO = 'DZ-BT01/EX19';
const MUTSUMI = 'DZ-BT01/EX20';
const CRITICAL = 'DZ-BT01/EX22';
const HARUHIKAGE = 'DZ-BT01/EX39';
const HEKITEN = 'DZ-BT01/EX40';
const MAYOIUTA = 'DZ-BT01/EX41';
const CRYING_HEART = 'DZ-BT09/EX01';
const HAND = 'DZ-BT09/EX02';
const RECOLLECTIONS = 'DZ-BT09/EX03';
const WORDS = 'DZ-BT09/EX04';
const MOODMAKER = 'DZ-BT09/EX05';
const BREATHING = 'DZ-BT09/EX06';
const UNADORNED = 'DZ-BT09/EX07';
const PASSIONATE = 'DZ-BT09/EX08';
const OVER = 'DZ-BT09/EX33';
const HITOSHIZUKU = 'DZ-BT09/EX42';
const TANEBI = 'DZ-BT09/EX43';
const ICHIJITSUSENSHU = 'DZ-BT09/EX44';
const PANORAMA = 'D-PR/571';

describe('Innocent Cry, Tomori Takamatsu', () => {
  const bound = { V: TOMORI, soul: 1, bind: [RANA, RANA, ANON, SAKIKO, HEKITEN, G2] };

  test('calls two different members from the bind zone if the opposing vanguard is grade 3', () => {
    const t = scenario({ me: bound });
    t.act('V').pick(RANA, ANON).to('FL').to('FR');
    expect([t.me.at('FL'), t.me.at('FR')]).toEqual([RANA, ANON]);
    const twice = scenario({ me: bound }).act('V');
    expect(twice.ids(twice.expect('cards').from)).toEqual([RANA, RANA, ANON]);
    expect(() => twice.pick(RANA, RANA)).toThrow();
  });

  test('calls only one of them before that', () => {
    const t = scenario({ me: bound, opp: { V: G2 } });
    t.act('V').pick(RANA).to('FL').until('main');
    expect(t.me.zone('bind')).toEqual([RANA, ANON, SAKIKO, HEKITEN, G2]);
  });

  test('plays a MyGO Music from the deck or drop zone', () => {
    const t = scenario({ me: { V: TOMORI, FL: RANA, damage: 1, drop: [HEKITEN, HARUHIKAGE] } });
    t.act('V').choose('drop').pick(HEKITEN);
    expect([t.me.at('BC'), t.canAct('V')]).toEqual([HEKITEN, false]);
  });
});

describe('the way up to Tomori', () => {
  test('finds Haruhikage, and a card of the band among seven', () => {
    const t = scenario({
      me: { V: FOREVER, hand: [SHADOW], deck: [MAYOIUTA, HARUHIKAGE] },
      phase: 'ride',
      turn: 4,
    });
    t.ride(SHADOW).first(SHADOW);
    expect(t.ids(t.expect('cards').from)).toEqual([HARUHIKAGE]);
    const top = [G1, SAKIKO, MAYOIUTA, RANA, G2, G3, G0, HEKITEN];
    const u = scenario({ me: { V: DETERMINATION, hand: [TOMORI], deck: top }, phase: 'ride' });
    expect(u.ride(TOMORI).ids(u.expect('cards').from)).toEqual([MAYOIUTA, RANA]);
  });
});

describe('the rear-guards of MyGO', () => {
  test('Anon calls one of five cards, and leaves for a card after her attack on the right', () => {
    const t = scenario({
      me: { V: TOMORI, hand: [ANON], damage: 1, deck: [HEKITEN, G2, TAKI, SAKIKO, G1, RANA] },
    });
    t.call(ANON, 'FR').yes();
    expect(t.ids(t.expect('cards').from)).toEqual([TAKI]);
    t.pick(TAKI).to('BL').until('main').battle().attack('FR', 'V').yes();
    expect([t.me.at('FR'), t.me.zone('bind'), t.me.count('hand')]).toEqual([null, [ANON], 1]);
    const left = scenario({ me: { V: TOMORI, FL: ANON } })
      .battle()
      .attack('FL', 'V');
    expect(left.until('battle', 'option').asking.kind).toBe('battle');
  });

  test('Rana is bound at the end of the turn for her power on the left', () => {
    const t = scenario({ me: { V: TOMORI, FL: RANA }, opp: { hand: [G3] } });
    t.battle().attack('FL', 'V').yes();
    expect(t.me.power('FL')).toBe(15_000);
    t.until('battle').endTurn().until('ride');
    expect([t.me.at('FL'), t.me.zone('bind')]).toEqual([null, [RANA]]);
    const kept = scenario({ me: { V: TOMORI, FL: RANA }, opp: { hand: [G3] } });
    kept.battle().attack('FL', 'V').no();
    kept.until('battle').endTurn().until('ride');
    expect([kept.me.at('FL'), kept.me.power('FL')]).toEqual([RANA, 10_000]);
  });

  test('Soyo strengthens a unit, and leaves for a boost that is hard to guard against', () => {
    const t = scenario({
      me: { V: TOMORI, FL: ANON, hand: [SOYO], soul: 1 },
      opp: { hand: [G1, G1] },
    });
    t.call(SOYO, 'BL').pick('FL');
    expect(t.me.power('FL')).toBe(15_000);
    t.battle().attack('FL', 'V', true).yes();
    expect(t.expect('guard').atLeast).toBe(2);
    t.noGuard().until('battle').attack('V', 'V');
    expect(t.expect('guard').atLeast).toBe(1);
    t.noGuard().until('ride');
    expect([t.me.at('BL'), t.me.zone('bind')]).toEqual([null, [SOYO]]);
  });

  test('Soyo stays if she only boosts, and only helps her own band', () => {
    const t = scenario({ me: { V: TOMORI, FL: ANON, BL: SOYO, soul: 1 }, opp: { hand: [G1] } });
    t.battle().attack('FL', 'V', true).no();
    expect(t.expect('guard').atLeast).toBe(1);
    t.noGuard().until('battle').endTurn().until('ride');
    expect(t.me.at('BL')).toBe(SOYO);
    const other = scenario({ me: { V: TOMORI, FL: G2, BL: SOYO, soul: 1 }, opp: { hand: [G1] } });
    expect(other.battle().attack('FL', 'V', true).asking.kind).toBe('guard');
  });

  test('Taki finds Music among three cards', () => {
    const t = scenario({
      me: { V: TOMORI, soul: 1, hand: [TAKI], deck: [HARUHIKAGE, RANA, HEKITEN, MAYOIUTA] },
    });
    t.call(TAKI, 'BL').yes();
    expect(t.ids(t.expect('cards').from)).toEqual([HEKITEN]);
  });

  test('Taki defends Tomori from the hand as well as from the field', () => {
    const attacked = (me: SideSetup) =>
      scenario({ me: { V: TOMORI, ...me }, opp: { V: G3 }, active: 'opp', phase: 'battle', turn: 7 });
    const t = attacked({ hand: [TAKI, G1] })
      .attack('V', 'V')
      .yes();
    expect([t.defending, t.me.zone('bind')]).toEqual([23_000, [TAKI]]);
    const field = attacked({ BL: TAKI, hand: [G1] })
      .attack('V', 'V')
      .yes();
    expect([field.defending, field.me.at('BL')]).toEqual([23_000, null]);
    expect(attacked({ hand: [TAKI], FL: RANA }).attack('V', 'FL').asking.kind).toBe('guard');
  });
});

describe('the members of CRYCHIC', () => {
  test('come only by the ability of CRYCHIC, and go to the drop zone otherwise', () => {
    const t = scenario({
      me: { V: TOMORI, FL: RANA, soul: 1, hand: [SAKIKO, MUTSUMI, HARUHIKAGE], deck: [RANA] },
    });
    t.call(SAKIKO, 'FL');
    expect([t.me.at('FL'), t.me.zone('drop')]).toEqual([RANA, [SAKIKO]]);
    t.play(HARUHIKAGE).choose('hand');
    expect(t.ids(t.expect('cards').from)).toEqual([MUTSUMI]);
    t.pick(MUTSUMI).to('BL');
    expect([t.me.at('BL'), t.me.zone('drop')]).toEqual([MUTSUMI, [SAKIKO]]);
  });

  test('give way to everybody else for a card', () => {
    const t = scenario({ me: { V: TOMORI, BL: MUTSUMI, BR: SAKIKO, hand: [SAKIKO, RANA, HARUHIKAGE] } });
    t.play(HARUHIKAGE).choose('hand').pick(SAKIKO).to('FR').until('main');
    expect([t.me.at('BL'), t.me.at('BR'), t.me.at('FR')]).toEqual([MUTSUMI, SAKIKO, SAKIKO]);
    t.call(RANA, 'FL').until('main');
    expect([t.me.at('BL'), t.me.at('BR'), t.me.at('FR')]).toEqual([null, null, null]);
    expect([t.me.count('soul'), t.me.count('hand')]).toEqual([3, 3]);
  });

  test('Haruhikage only finds grades up to that of the vanguard', () => {
    const t = scenario({ me: { V: SHADOW, hand: [HARUHIKAGE], deck: [MUTSUMI, SAKIKO] }, turn: 4 });
    t.play(HARUHIKAGE);
    expect(t.ids(t.expect('cards').from)).toEqual([SAKIKO]);
  });
});

describe('the Music of MyGO', () => {
  test('HekitenBansou stands a column up, where Rana then performs drive checks', () => {
    const t = scenario({
      me: { V: TOMORI, FL: RANA, BL: SOYO, FR: G2, hand: [HEKITEN], deck: [CRITICAL, G2] },
      opp: { hand: [G1] },
    });
    t.play(HEKITEN).battle().attack('FL', 'V', true).until('battle');
    t.attack('V', 'V').until('guard');
    expect([t.me.rested('FL'), t.me.rested('BL')]).toEqual([false, false]);
    t.noGuard().until('battle').attack('FL', 'V').no().noGuard();
    expect(t.me.count('hand')).toBe(3);
  });

  test('HekitenBansou stands only the first unit before the opposing vanguard is grade 3', () => {
    const t = scenario({
      me: { V: TOMORI, FL: RANA, BL: SOYO, hand: [HEKITEN] },
      opp: { V: G2, hand: [G1] },
    });
    t.play(HEKITEN).battle().attack('FL', 'V', true).until('battle');
    t.attack('V', 'V').until('guard');
    expect([t.me.rested('FL'), t.me.rested('BL')]).toEqual([false, true]);
    t.noGuard().until('battle').attack('FL', 'V').no().noGuard();
    expect(t.me.count('hand')).toBe(2);
  });

  test('Mayoiuta stands the whole band up if all of it is there', () => {
    const band = { V: TOMORI, FL: RANA, FR: ANON, BL: SOYO, BR: TAKI, hand: [MAYOIUTA, G1] };
    const t = scenario({ me: band });
    t.play(MAYOIUTA).battle().attack('FR', 'V', true).until('battle', 'option');
    if (t.asking.kind === 'option') t.no();
    t.attack('V', 'V').until('option').yes().pick(G1);
    const circles = ['FL', 'FR', 'BL', 'BR'] as const;
    expect(circles.map((circle) => t.me.rested(circle))).toEqual([false, false, false, false]);
    expect(circles.map((circle) => t.me.power(circle))).toEqual([15_000, 15_000, 13_000, 13_000]);
    const three = scenario({ me: { ...band, BR: SOYO } });
    three.play(MAYOIUTA).battle().attack('V', 'V');
    expect(three.until('battle', 'option').asking.kind).toBe('battle');
  });

  test('Panorama finds one of the band among five cards', () => {
    const deck = [HEKITEN, G2, ANON, G1, RANA, TAKI];
    const t = scenario({ me: { V: TOMORI, hand: [PANORAMA], energy: 3, deck } });
    t.play(PANORAMA).yes();
    expect(t.ids(t.expect('cards').from)).toEqual([ANON, RANA]);
    t.pick(RANA);
    expect([t.me.at('BC'), t.me.zone('hand'), t.me.energy]).toEqual([PANORAMA, [RANA], 0]);
  });
});

describe('Crying Heart, Tomori Takamatsu', () => {
  const band = [TOMORI, ANON, RANA, SOYO, TAKI];

  test('binds a member that the bind zone does not have yet, be it from the damage zone', () => {
    const t = scenario({
      me: { V: HAND, hand: [CRYING_HEART], bind: [RANA], damage: [RANA, ANON], deck: [G1, TAKI, RANA] },
      phase: 'ride',
    });
    t.ride(CRYING_HEART).choose('damage');
    expect(t.ids(t.expect('cards').from)).toEqual([ANON]);
    t.pick(ANON);
    expect([t.me.zone('bind'), t.me.zone('damage')]).toEqual([
      [RANA, ANON],
      [RANA, G1],
    ]);
  });

  test('searches the deck for one, or the drop zone, without a card for the damage zone', () => {
    const ridden = (me: SideSetup) =>
      scenario({ me: { V: HAND, hand: [CRYING_HEART], damage: 1, ...me }, phase: 'ride' }).ride(CRYING_HEART);
    const t = ridden({ drop: [SAKIKO, HEKITEN], deck: [G1, TAKI, HEKITEN, CRITICAL] });
    expect(t.ids(t.expect('cards').from)).toEqual([TAKI]);
    t.pick(TAKI);
    expect([t.me.zone('bind'), t.me.count('damage')]).toEqual([[TAKI], 1]);
    const u = ridden({ drop: [SOYO] })
      .choose('drop')
      .pick(SOYO);
    expect([u.me.zone('bind'), u.me.count('damage')]).toEqual([[SOYO], 1]);
  });

  test('has the [ACT] abilities of Innocent Cry while that is in the bind zone', () => {
    const t = scenario({ me: { V: CRYING_HEART, bind: band, soul: 1, damage: 1 } });
    expect(t.acts('V')).toHaveLength(2);
    expect(scenario({ me: { V: CRYING_HEART, bind: band.slice(1), soul: 1, damage: 1 } }).canAct('V')).toBe(
      false,
    );
  });

  test('gets [Power] for the battle phase once all four others are in the bind zone', () => {
    const power = (bind: string[], V = G3): number => {
      const t = scenario({ me: { V: CRYING_HEART, bind }, opp: { V } });
      return t.battle().me.power('V');
    };
    expect([power(band), power(band, G2)]).toEqual([18_000, 13_000]);
    expect([power(band.slice(0, 4)), power(band.slice(1))]).toEqual([13_000, 13_000]);
  });
});

describe('the way up to Crying Heart', () => {
  const ridden = (me: SideSetup) =>
    scenario({ me: { V: WORDS, ...me }, phase: 'ride', turn: 4 })
      .ride(RECOLLECTIONS)
      .first(RECOLLECTIONS);

  test('binds Innocent Cry from the deck, and takes Music for that', () => {
    const t = ridden({ hand: [RECOLLECTIONS], deck: [HEKITEN, HARUHIKAGE, TOMORI, MAYOIUTA] });
    expect(t.ids(t.expect('cards').from)).toEqual([TOMORI]);
    t.pick(TOMORI);
    expect(t.ids(t.expect('cards').from)).toEqual([HEKITEN, MAYOIUTA]);
    t.pick(MAYOIUTA).until('main');
    // The card for having gone second comes on top of that.
    expect([t.me.zone('bind'), t.me.zone('hand')[0], t.me.count('hand')]).toEqual([[TOMORI], MAYOIUTA, 2]);
  });

  test('draws a card for an Innocent Cry from hand', () => {
    const t = ridden({ hand: [RECOLLECTIONS, TOMORI], deck: [HEKITEN] });
    t.pick(TOMORI).pick(HEKITEN).until('main');
    expect([t.me.zone('bind'), t.me.count('hand')]).toEqual([[TOMORI], 3]);
    expect(t.me.zone('hand')).toContain(HEKITEN);
  });

  test('leaves the Music in the deck if nothing is bound', () => {
    const t = ridden({ hand: [RECOLLECTIONS, TOMORI], deck: [HEKITEN] });
    t.pick().pick(HEKITEN).until('main');
    expect([t.me.zone('bind'), t.me.zone('deck')]).toEqual([[], expect.arrayContaining([HEKITEN])]);
  });

  test('finds a Music of the band on grade 2', () => {
    const t = scenario({
      me: { V: RECOLLECTIONS, hand: [HAND], deck: [HARUHIKAGE, TANEBI, RANA] },
      phase: 'ride',
      turn: 4,
    });
    t.ride(HAND);
    expect(t.ids(t.expect('cards').from)).toEqual([TANEBI]);
  });
});

describe('the rear-guards of MyGO in the bind zone of others of their name', () => {
  test('Anon takes one of her band up to the grade of the vanguard, be it Music', () => {
    const t = scenario({
      me: {
        V: HAND,
        hand: [MOODMAKER],
        damage: 1,
        deck: [TOMORI, TANEBI, SAKIKO, RANA, ICHIJITSUSENSHU, TAKI],
      },
    });
    t.call(MOODMAKER, 'FL').yes();
    expect(t.ids(t.expect('cards').from)).toEqual([TANEBI, RANA]);
  });

  test('Anon draws on the right, for herself or for the other Anon in the bind zone', () => {
    const attacked = (bind: string[]) =>
      scenario({ me: { V: CRYING_HEART, FR: MOODMAKER, bind } })
        .battle()
        .attack('FR', 'V')
        .yes();
    const t = attacked([ANON, MOODMAKER]);
    t.choose(1);
    expect([t.me.at('FR'), t.me.zone('bind'), t.me.zone('drop')]).toEqual([MOODMAKER, [MOODMAKER], [ANON]]);
    expect(t.me.count('hand')).toBe(1);
    const alone = attacked([MOODMAKER, RANA]);
    expect([alone.me.at('FR'), alone.me.count('bind'), alone.me.count('hand')]).toEqual([null, 3, 1]);
  });

  test('Rana only gets her power with the other Rana in the bind zone', () => {
    const attacked = (bind: string[]) =>
      scenario({ me: { V: CRYING_HEART, FL: BREATHING, bind }, opp: { hand: [G3] } })
        .battle()
        .attack('FL', 'V');
    const t = attacked([RANA]).yes();
    expect(t.attacking).toBe(15_000);
    t.noGuard().until('battle').endTurn().until('ride');
    expect([t.me.at('FL'), t.me.zone('bind')]).toEqual([null, [RANA, BREATHING]]);
    expect(attacked([BREATHING]).asking.kind).toBe('guard');
  });

  test('Rana drives after Music has stood her up, and twice for cards after a persona ride', () => {
    const sung = (me: SideSetup) => {
      const t = scenario({
        me: { V: CRYING_HEART, FL: BREATHING, hand: [HEKITEN, CRYING_HEART, G1], bind: [RANA], ...me },
        opp: { hand: [G1, G1] },
        phase: 'ride',
      });
      return me.V ? t.answer({ kind: 'ride', uid: null }) : t.ride(CRYING_HEART).until('main');
    };
    const attack = (t: ReturnType<typeof sung>) =>
      t.play(HEKITEN).battle().attack('FL', 'V').until('guard').noGuard().until('battle').attack('V', 'V');
    const t = attack(sung({}));
    t.yes().pick(G1);
    expect([t.me.drive('FL'), t.me.zone('bind')]).toEqual([2, []]);
    expect(t.me.zone('drop')).toEqual(expect.arrayContaining([G1, RANA]));
    const usual = attack(sung({ V: TOMORI }));
    expect([usual.asking.kind, usual.me.drive('FL')]).toEqual(['guard', 1]);
  });

  test('Soyo gives power for a card of her band from hand', () => {
    const t = scenario({ me: { V: CRYING_HEART, FL: RANA, hand: [UNADORNED, G1, HEKITEN] } });
    t.call(UNADORNED, 'BL').yes();
    expect([t.me.zone('bind'), t.me.count('hand')]).toEqual([[HEKITEN], 2]);
    t.pick('FL');
    expect(t.me.power('FL')).toBe(15_000);
  });

  test('Soyo makes guarding hard on the right, and leaves unless another Soyo goes instead', () => {
    const boosted = (bind: string[]) =>
      scenario({
        me: { V: CRYING_HEART, FR: RANA, BR: UNADORNED, soul: 1, bind },
        opp: { hand: [G1, G1, G3] },
      })
        .battle()
        .attack('FR', 'V', true)
        .yes();
    const t = boosted([SOYO]);
    expect(t.expect('guard').atLeast).toBe(2);
    t.noGuard().until('battle').endTurn().pick(SOYO).until('ride');
    expect([t.me.at('BR'), t.me.zone('bind')]).toEqual([UNADORNED, []]);
    const alone = boosted([UNADORNED]).noGuard().until('battle').endTurn().until('ride');
    expect([alone.me.at('BR'), alone.me.zone('bind')]).toEqual([null, [UNADORNED, UNADORNED]]);
  });

  test('Taki puts Music into the soul, and a new card into the damage zone for one from there', () => {
    const t = scenario({
      me: { V: CRYING_HEART, hand: [PASSIONATE], drop: [HEKITEN], damage: [TANEBI, G2], deck: [G1] },
    });
    t.call(PASSIONATE, 'BL');
    expect(t.ids(t.expect('cards').from)).toEqual([HEKITEN, TANEBI]);
    t.pick(TANEBI);
    expect([t.me.zone('soul'), t.me.zone('damage')]).toEqual([[TANEBI], [G2, G1]]);
  });

  test('Taki defends Tomori even better if another Taki leaves the bind zone', () => {
    const attacked = (bind: string[]) =>
      scenario({
        me: { V: CRYING_HEART, hand: [PASSIONATE, G1], bind },
        opp: { V: G3 },
        active: 'opp',
        phase: 'battle',
        turn: 7,
      })
        .attack('V', 'V')
        .yes();
    const t = attacked([TAKI]).yes();
    expect([t.defending, t.me.zone('bind'), t.me.zone('drop')]).toEqual([28_000, [PASSIONATE], [TAKI]]);
    expect(attacked([PASSIONATE]).defending).toBe(23_000);
  });
});

test('the over trigger of the band takes five different members back from the drop zone', () => {
  const drop = [RANA, RANA, ANON, SOYO, TAKI, MOODMAKER, SAKIKO, HEKITEN, CRITICAL];
  const t = scenario({ me: { V: CRYING_HEART, FL: BREATHING, drop, deck: [OVER] } });
  t.battle().attack('V', 'V').until('cards');
  const { from, min, max } = t.expect('cards');
  expect([t.ids(from), min, max]).toEqual([[RANA, RANA, ANON, SOYO, TAKI, MOODMAKER], 5, 5]);
  expect(() => t.pick(RANA, RANA, ANON, SOYO, TAKI)).toThrow();
  t.pick(RANA, ANON, SOYO, TAKI, MOODMAKER);
  expect(t.me.zone('hand')).toEqual(expect.arrayContaining([RANA, ANON, SOYO, TAKI, MOODMAKER]));
  expect(t.me.zone('removed')).toEqual([OVER]);
});

describe('the Music of Crying Heart', () => {
  test('Hitoshizuku goes to the order zone, and binds members of the band from there', () => {
    const t = scenario({
      me: {
        V: CRYING_HEART,
        hand: [HITOSHIZUKU],
        energy: 3,
        bind: [RANA],
        deck: [RANA, TOMORI, ANON, SAKIKO],
      },
    });
    t.play(HITOSHIZUKU);
    expect([t.me.at('BC'), t.me.zone('order')]).toEqual([null, [HITOSHIZUKU]]);
    t.act(HITOSHIZUKU);
    expect(t.ids(t.expect('cards').from)).toEqual([ANON]);
    t.pick(ANON);
    expect([t.me.zone('bind'), t.me.energy, t.canAct(HITOSHIZUKU)]).toEqual([[RANA, ANON], 0, false]);
    const other = scenario({ me: { V: G3, hand: [HITOSHIZUKU] } }).play(HITOSHIZUKU);
    expect([other.me.at('BC'), other.me.zone('order')]).toEqual([HITOSHIZUKU, []]);
  });

  test('Tanebi calls a member, and nobody can choose from the bind zone in the turn after that', () => {
    /** The turn of an opponent whose Jakumetsu Arcs puts a bound card on the bottom of the deck. */
    const afterwards = (hand: string[]) => {
      const t = scenario({
        me: {
          V: CRYING_HEART,
          hand,
          bind: [RANA, ANON],
          deck: [TOMORI, G1, TAKI, TANEBI, SAKIKO, G0, G2, SOYO],
        },
        opp: { V: G3, FL: 'D-BT08/017', soul: 1, hand: [G3] },
      });
      if (hand.length) {
        t.play(TANEBI);
        expect(t.ids(t.expect('cards').from)).toEqual([TAKI]);
        t.pick(TAKI).to('BL').until('main');
        expect(t.me.at('BL')).toBe(TAKI);
      }
      t.endTurn().until('ride').answer({ kind: 'ride', uid: null }).battle().attack('FL', 'V');
      return t;
    };
    const t = afterwards([TANEBI]);
    expect(t.expect('option', 'opp').idle).toBe(true);
    expect(t.yes().me.zone('bind')).toEqual([RANA, ANON]);
    expect(afterwards([]).yes().expect('cards', 'opp').from).toHaveLength(2);
  });

  test('Ichijitsusenshu stands the members whose name is in the bind zone', () => {
    const attacked = (bind: string[]) => {
      const t = scenario({
        me: { V: CRYING_HEART, FL: BREATHING, BL: UNADORNED, FR: MOODMAKER, hand: [ICHIJITSUSENSHU], bind },
      });
      t.play(ICHIJITSUSENSHU)
        .battle()
        .attack('FL', 'V', true)
        .until('battle')
        .attack('V', 'V')
        .until('battle');
      return (['FL', 'BL'] as const).map((circle) => t.me.rested(circle));
    };
    expect(attacked([TOMORI, RANA, TAKI])).toEqual([false, true]);
    expect(attacked([TOMORI, SOYO, HEKITEN])).toEqual([true, false]);
    expect(attacked([RANA, SOYO])).toEqual([true, true]);
  });
});
