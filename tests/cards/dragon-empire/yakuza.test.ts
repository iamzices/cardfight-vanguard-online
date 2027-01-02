import { describe, expect, test } from 'vitest';
import { auto, when } from '#engine/abilities.ts';
import { card } from '../../support/card.ts';
import { G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const KIRYU = 'DZ-BT16/EX01'; // "Kazuma Kiryu"
const DRAGON = 'DZ-BT16/EX37'; // "The Dragon of Dojima, Kazuma Kiryu", grade 0
const NISHIKIYAMA = 'DZ-BT16/EX02';
const RYUJI_GODA = 'DZ-BT16/EX06';
const [CRITICAL, FOOTWORK, UTSUNOMIYA, COUNTER, GOURMET] = [39, 40, 41, 42, 43].map(
  (n) => `DZ-BT16/EX${n}`,
) as [string, string, string, string, string];
const OVER = 'DZ-BT16/EX38';

describe('Jo Amon', () => {
  const AMON = 'DZ-BT16/EX11';

  test('clears a circle of the opponent with his Unique Skill, and hits harder for it', () => {
    const t = scenario({
      me: { V: KIRYU, hand: [AMON, AMON], energy: 6, noCrest: true },
      opp: { FL: G2, FR: G3, hand: 1 },
    });
    t.call(AMON, 'FR').yes();
    expect(t.me.power('FR')).toBe(15_000);
    t.yes();
    expect(t.expect('circle', 'me')).toMatchObject({ of: 1, circles: ['FL', 'FR'] });
    t.to('FR');
    expect([t.opp.at('FL'), t.opp.at('FR'), t.opp.zone('drop')]).toEqual([G2, null, [G3]]);
    expect([t.me.count('hand'), t.me.energy]).toEqual([2, 3]);
    // Another Unique Skill has to wait for another fight.
    expect(t.call(AMON, 'FL').asking.kind).toBe('main');
    expect(t.battle().attack('FR', 'V').attacking).toBe(25_000);
  });

  test('attacks with more power against grade 3, and with more still if there are no rear-guards', () => {
    const attack = (opp: SideSetup): number =>
      scenario({ me: { V: KIRYU, FR: AMON }, opp: { hand: 1, ...opp }, phase: 'battle' }).attack('FR', 'V')
        .attacking;
    expect([attack({ FL: G2 }), attack({}), attack({ V: G2 })]).toEqual([15_000, 20_000, 10_000]);
  });

  test('has no abilities without a <Yakuza> vanguard', () => {
    const t = scenario({ me: { hand: [AMON], energy: 3 }, opp: { FL: G2 } }).call(AMON, 'FR');
    expect([t.asking.kind, t.me.power('FR')]).toEqual(['main', 10_000]);
  });
});

describe('cards that stand alone with their name in the soul, drop, and bind zone', () => {
  /** Kazuma Kiryu puts a card from hand into the soul, and takes nothing for it. */
  const given = (id: string, me: SideSetup = {}): Scenario =>
    scenario({ me: { V: KIRYU, hand: [id], noCrest: true, ...me } })
      .act('V')
      .pick();

  test('only do something as long as they do', () => {
    const KAZUKI = 'DZ-BT16/EX13';
    expect(given(KAZUKI).me.count('hand')).toBe(1);
    expect(given(KAZUKI, { soul: [G1], drop: [G2], bind: [G3], damage: [KAZUKI] }).me.count('hand')).toBe(1);
    for (const me of [{ soul: [KAZUKI] }, { drop: [KAZUKI] }, { bind: [KAZUKI] }])
      expect(given(KAZUKI, me).me.count('hand')).toBe(0);
    // The rear-guard circles count as well as the hand.
    const fromField = scenario({ me: { V: KIRYU, FL: KAZUKI }, opp: {} })
      .act('V')
      .pick();
    expect([fromField.me.count('hand'), fromField.me.zone('soul')]).toEqual([1, [KAZUKI]]);
  });

  test('Shintaro Kazama calls Akira Nishikiyama from the deck, but not during the battle phase', () => {
    const KAZAMA = 'DZ-BT16/EX09';
    const t = given(KAZAMA, { deck: [G1, NISHIKIYAMA] })
      .pick(NISHIKIYAMA)
      .to('FL');
    expect([t.me.at('FL'), t.me.zone('soul')]).toEqual([NISHIKIYAMA, [KAZAMA]]);
    const taker = card([auto(when.attacks('RC'), (c) => c.toSoul(c.rears({ other: true })))]);
    const me = { V: KIRYU, FL: taker, FR: KAZAMA, deck: [NISHIKIYAMA] };
    const other = scenario({ me, phase: 'battle' }).attack('FL', 'V');
    expect([other.me.zone('soul'), other.asking.kind]).toEqual([[KAZAMA], 'battle']);
  });

  test('Sotaro Komaki charges Energy, and makes the vanguard stronger', () => {
    const t = given('DZ-BT16/EX18');
    expect([t.me.energy, t.me.power('V')]).toEqual([3, 19_000]);
    expect(t.endTurn().me.power('V')).toBe(13_000);
  });

  test('The Florist of Sai sorts the top two cards of the deck', () => {
    const FLORIST = 'DZ-BT16/EX19';
    const two = (): Scenario => given(FLORIST, { deck: [G1, G2, G3] });
    const [first, second] = two().me.zone('deck') as [string, string];
    const into = (t: Scenario): string[][] => [t.me.zone('deck').slice(0, 1), t.me.zone('soul').slice(1)];
    expect(into(two().pick(first).pick(second))).toEqual([[first], [second]]);
    const below = two().pick(second).pick();
    expect([into(below), below.me.zone('deck').at(-1)]).toEqual([[[second], []], first]);
    expect(into(two().pick().pick(first, second))[1]).toEqual([first, second]);
  });

  test('the Pocket Circuit Fighter races against the deck of the opponent', () => {
    const [FIGHTER, MINE, MORNING_GLORY] = ['DZ-BT16/EX22', 'DZ-BT16/EX07', 'DZ-BT16/EX35'];
    /** Yoshitaka Mine puts the fighter into the soul, and draws before the race. */
    const drawn = (mine: string[], theirs: string[]): number[] => {
      const t = scenario({
        me: { V: KIRYU, hand: [MINE, FIGHTER], soul: [MORNING_GLORY], deck: [G1, ...mine], noCrest: true },
        opp: { deck: theirs },
      });
      t.call(MINE, 'FL').yes();
      while (t.asking.kind === 'arrange') t.answer({ kind: 'arrange', cards: t.asking.cards });
      expect(t.me.zone('deck').slice(-3).sort()).toEqual(mine.toSorted());
      return [t.me.count('hand') - 1, t.opp.count('hand')];
    };
    expect(drawn([G3, G1, G1], [G1, G1, G2])).toEqual([1, 0]);
    expect(drawn([G2, G1, G1], [G1, G1, G2])).toEqual([1, 1]);
    expect(drawn([G1, G1, G1], [G1, G1, G2])).toEqual([0, 1]);
  });

  test('Matsushige counter-charges beside Nishikiyama, and is bound for Energy', () => {
    const MATSUSHIGE = 'DZ-BT16/EX23';
    const me = { V: KIRYU, hand: [MATSUSHIGE], damage: 1, spent: 1, noCrest: true };
    const t = scenario({ me: { ...me, FL: NISHIKIYAMA } })
      .act('V')
      .pick(MATSUSHIGE)
      .pick();
    expect(t.me.faceUpDamage).toBe(2);
    t.act(MATSUSHIGE);
    expect([t.me.zone('bind'), t.me.energy]).toEqual([[MATSUSHIGE], 3]);
    expect(scenario({ me }).act('V').pick().me.faceUpDamage).toBe(1);
  });

  test('Miya-san takes up to three triggers of different names along', () => {
    const MIYA_SAN = 'DZ-BT16/EX34';
    const drop = [CRITICAL, CRITICAL, FOOTWORK, UTSUNOMIYA, COUNTER, OVER, G1];
    const t = given(MIYA_SAN, { drop });
    expect(t.ids(t.expect('cards').from)).toEqual([CRITICAL, CRITICAL, FOOTWORK, UTSUNOMIYA, COUNTER]);
    expect(() => t.pick(CRITICAL, CRITICAL)).toThrow();
    t.pick(CRITICAL, UTSUNOMIYA, COUNTER);
    expect(t.me.zone('soul')).toEqual([MIYA_SAN, CRITICAL, UTSUNOMIYA, COUNTER]);
  });

  test('Gary Buster Holmes comes back from the drop zone, stronger if ten cards are left there', () => {
    const HOLMES = 'DZ-BT16/EX17';
    const back = (others: number, me: SideSetup = {}): Scenario =>
      scenario({ me: { V: KIRYU, drop: [HOLMES, ...Array<string>(others).fill(G1)], damage: 1, ...me } });
    expect(back(10).act(HOLMES).to('FR').me.power('FR')).toBe(13_000);
    expect(back(9).act(HOLMES).to('FR').me.power('FR')).toBe(8000);
    expect(back(0, { soul: [HOLMES] }).canAct(HOLMES)).toBe(false);
    expect(back(0, { V: DRAGON }).canAct(HOLMES)).toBe(false);
  });
});

describe('the other units', () => {
  test('Kazuto Arase retires a rear-guard for a Counter-Blast, and gets stronger', () => {
    const ARASE = 'DZ-BT16/EX12';
    const t = scenario({ me: { V: KIRYU, hand: [ARASE], damage: 1 }, opp: { FL: G2, BL: G1 } });
    t.call(ARASE, 'FR').yes().pick('BL');
    expect([t.opp.at('BL'), t.opp.at('FL'), t.me.power('FR')]).toEqual([null, G2, 15_000]);
  });

  test('Lau Ka Long boosts behind Ryuji Goda', () => {
    const LAU = 'DZ-BT16/EX14';
    const boosted = (FR: string, opp: SideSetup = {}): number => {
      const setup = { me: { V: KIRYU, FR, BR: LAU }, opp: { hand: 1, ...opp }, phase: 'battle' } as const;
      return scenario(setup).attack('FR', 'V', true).attacking;
    };
    expect([boosted(RYUJI_GODA), boosted(RYUJI_GODA, { V: G2 })]).toEqual([25_000, 20_000]);
    expect(() => boosted(G2)).toThrow('boost');
  });

  test('Junichi Sudo calls an officer into his column, and boosts officers better', () => {
    const [SUDO, KAORU_SAYAMA] = ['DZ-BT16/EX20', 'DZ-BT16/EX05'];
    const t = scenario({
      me: { V: KIRYU, BR: SUDO, drop: [KAORU_SAYAMA, NISHIKIYAMA], damage: 1 },
      opp: { hand: 1 },
    }).act('BR');
    expect(t.expect('circle').circles).toEqual(['FR', 'BR']);
    expect(t.to('FR').battle().attack('FR', 'V', true).attacking).toBe(23_000);
  });

  test('Susumu Gondawara comes out of the soul, and gets stronger with a heal trigger', () => {
    const GONDAWARA = 'DZ-BT16/EX26';
    const t = scenario({ me: { V: KIRYU, soul: [GONDAWARA], deck: [GOURMET], damage: 1 } });
    t.act(GONDAWARA).to('FL');
    expect(t.me.power('FL')).toBe(18_000);
    t.battle().attack('V', 'V').trigger('V').until('battle');
    expect(t.me.power('FL')).toBe(28_000);
  });

  test('Yukio Terada boosts from behind Kiryu and Ryuji Goda', () => {
    const TERADA = 'DZ-BT16/EX28';
    const t = scenario({ me: { V: KIRYU, soul: [TERADA, G1], FL: RYUJI_GODA }, opp: { hand: 1 } });
    t.act(TERADA);
    expect([t.me.at('BL'), t.me.zone('drop')]).toEqual([TERADA, [G1]]);
    expect(t.battle().attack('FL', 'V', true).attacking).toBe(20_000);
    const centre = scenario({ me: { V: KIRYU, BC: TERADA }, opp: { hand: 1 }, phase: 'battle' });
    expect(centre.attack('V', 'V', true).attacking).toBe(23_000);
    const other = scenario({ me: { V: KIRYU, FR: G2, BR: TERADA }, opp: { hand: 1 }, phase: 'battle' });
    expect(() => other.attack('FR', 'V', true)).toThrow('boost');
  });
});
