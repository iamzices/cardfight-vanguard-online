import { describe, expect, test } from 'vitest';
import { G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';

const SOLITARY_HERO = 'DZ-BT11/EX25'; // "Solitary Hero, Isami Ao", grade 0
const PILOT = 'DZ-BT11/EX19'; // "Exceptional Pilot, Isami Ao", grade 1
const HUMANOID = 'DZ-BT11/EX16'; // "Unidentified Humanoid Robot, Bravern", grade 2
const WORLD_SAVIOR = 'DZ-BT11/EX02';
const BROTHER = 'DZ-BT11/EX04'; // "Brother-in-Arms, Superbia (Deathdrives)"
const BIG_BRAVERN = 'DZ-BT11/EX01';
const BANG_DRAGON = 'DZ-BT11/EX23';
const BANG_BRAVERN = 'DZ-BT11/EX09';
const DAIKAISER = 'DZ-BT09/008';
const CRITICAL = 'DZ-BT11/EX27';
const KNIGHTS_ASSEMBLE = 'DZ-BT11/EX32';

describe('World Savior, Bravern', () => {
  test('goes into a legion with either of the two cards that it names', () => {
    const t = scenario({
      me: {
        V: WORLD_SAVIOR,
        drop: [CRITICAL, CRITICAL, CRITICAL, G1, G2, G3],
        deck: [DAIKAISER, BROTHER, G1],
      },
      opp: { hand: 1 },
    });
    t.act('V').pick(CRITICAL, CRITICAL).pick(G1, G2);
    expect(t.ids(t.expect('cards').from).sort()).toEqual([DAIKAISER, BROTHER].sort());
    expect(t.pick(BROTHER).me.zone('beside')).toEqual([BROTHER]);
    expect(t.battle().attack('V', 'V').attacking).toBe(23_000);
  });

  test('stands again after its attack in a legion, with Isami Ao in the soul', () => {
    const attacked = (setup: SideSetup): Scenario => {
      const me = { V: WORLD_SAVIOR, soul: [PILOT], damage: 2, hand: 1, ...setup };
      const t = scenario({ me, opp: { V: G3, hand: 0 }, phase: 'battle' });
      return t.attack('V', 'V').until('option', 'battle', 'main');
    };
    const t = attacked({ mate: DAIKAISER });
    t.yes().pick(G1).until('battle');
    expect([t.me.rested('V'), t.me.power('V'), t.me.drive()]).toEqual([false, 23_000, 1]);
    expect([t.me.faceUpDamage, t.active]).toEqual([1, 'me']);
    // On its own, or without him, it does not.
    expect(attacked({}).active).toBe('opp');
    expect(attacked({ mate: DAIKAISER, soul: [G1] }).active).toBe('opp');
  });
});

describe('Beyond Bang Brave!! Bang Brave Big Bravern', () => {
  /** The legion of the turn before rides it at the beginning of the ride phase. */
  const combined = (setup: SideSetup = {}): Scenario =>
    scenario({
      me: {
        V: WORLD_SAVIOR,
        mate: BROTHER,
        FL: G2,
        BL: G1,
        soul: [PILOT],
        deck: [BIG_BRAVERN],
        energy: 3,
        noCrest: true,
        damage: 1,
        hand: 1,
        ...setup,
      },
      opp: { V: G3, hand: 0 },
      phase: 'ride',
      fresh: true,
    });

  test('is ridden by the Superbia of a legion, attacks twice, and turns back at the end', () => {
    const t = combined().yes().pick(BIG_BRAVERN).until('main');
    expect([t.me.at('V'), t.me.rested('V'), t.me.energy]).toEqual([BIG_BRAVERN, false, 0]);
    expect(t.me.zone('soul').sort()).toEqual([PILOT, WORLD_SAVIOR, BROTHER].sort());
    expect((['V', 'FL', 'BL'] as const).map((at) => t.me.power(at))).toEqual([23_000, 20_000, 8000]);
    t.battle().attack('V', 'V').until('option');
    expect(t.me.count('hand')).toBe(4); // three drive checks
    // It stands for a Counter-Blast, and then gets stronger for a card from hand.
    t.yes().yes().pick(G1);
    expect([t.me.rested('V'), t.me.drive(), t.me.power('V')]).toEqual([false, 1, 33_000]);
    expect(t.me.faceUpDamage).toBe(0);
    t.attack('V', 'V').until('battle').endTurn();
    expect([t.me.at('V'), t.me.rested('V'), t.active]).toEqual([WORLD_SAVIOR, true, 'opp']);
    expect([t.me.zone('soul').includes(BIG_BRAVERN), t.me.power('FL')]).toEqual([true, 10_000]);
  });

  test('comes from the drop zone as well, and not without Energy or a legion', () => {
    const fromDrop = combined({ deck: [G1], drop: [BIG_BRAVERN] })
      .yes()
      .choose('Your drop');
    expect(fromDrop.pick(BIG_BRAVERN).me.at('V')).toBe(BIG_BRAVERN);
    for (const setup of [{ energy: 2 }, { V: BROTHER, mate: undefined }, { V: G3, mate: undefined }])
      expect(combined(setup).asking.kind).toBe('main');
  });

  test('is ridden by nobody and nothing else', () => {
    const t = scenario({ me: { V: WORLD_SAVIOR, hand: [BIG_BRAVERN, G3] }, phase: 'ride' });
    expect(t.ids(t.expect('ride').hand)).toEqual([G3]);
  });
});

describe('Bang Dragon and Bang Bravern', () => {
  test('combine until the end of the turn', () => {
    const t = scenario({ me: { V: WORLD_SAVIOR, BC: BANG_DRAGON, deck: [BANG_BRAVERN] }, opp: { hand: 0 } });
    t.act('BC').pick(BANG_BRAVERN);
    expect([t.me.at('V'), t.me.at('BC'), t.me.rested('V')]).toEqual([BANG_BRAVERN, null, false]);
    expect([t.me.power('V'), t.me.drive()]).toEqual([18_000, 3]);
    t.endTurn();
    expect([t.me.at('V'), t.me.rested('V')]).toEqual([WORLD_SAVIOR, true]);
    expect([t.me.at('BC'), t.me.rested('BC')]).toEqual([BANG_DRAGON, true]);
    expect([t.me.zone('soul').includes(BANG_BRAVERN), t.active]).toEqual([true, 'opp']);
  });

  test('find each other in the damage zone, which the top card of the deck fills up again', () => {
    const damage = [BANG_BRAVERN, G1];
    const t = scenario({ me: { V: WORLD_SAVIOR, BC: BANG_DRAGON, damage, deck: [G2, G1] } });
    t.act('BC').choose('damage zone').pick(BANG_BRAVERN);
    expect([t.me.at('V'), t.me.zone('damage'), t.me.faceUpDamage]).toEqual([BANG_BRAVERN, [G1, G2], 2]);
  });

  test('need World Savior to be the only vanguard', () => {
    const canCombine = (me: SideSetup): boolean =>
      scenario({ me: { BC: BANG_DRAGON, deck: [BANG_BRAVERN], ...me } }).canAct('BC');
    expect(canCombine({ V: WORLD_SAVIOR })).toBe(true);
    expect(canCombine({ V: WORLD_SAVIOR, mate: BROTHER })).toBe(false);
    expect(canCombine({ V: BANG_BRAVERN })).toBe(false);
  });

  test('do without the bonus after a normal ride, but still turn back', () => {
    const t = scenario({
      me: { V: WORLD_SAVIOR, hand: [BANG_BRAVERN], drop: [BANG_DRAGON] },
      phase: 'ride',
    });
    t.ride(BANG_BRAVERN).until('main');
    expect([t.me.power('V'), t.me.drive()]).toEqual([13_000, 2]);
    t.endTurn();
    expect([t.me.at('V'), t.me.at('BC'), t.me.rested('BC')]).toEqual([WORLD_SAVIOR, BANG_DRAGON, true]);
  });
});

describe('the ride deck of Bravern', () => {
  const climb = (V: string, ride: string[], setup: SideSetup = {}): Scenario =>
    scenario({ me: { V, ride, deck: [BANG_DRAGON], hand: 2, ...setup }, phase: 'ride' }).ride(ride[0]!);

  test('assembles the Brave Knights on the way to grade 2, if Bravern waits at the end of it', () => {
    const t = climb(PILOT, [HUMANOID, WORLD_SAVIOR]).yes();
    expect([t.me.at('V'), t.me.zone('order')]).toEqual([HUMANOID, [KNIGHTS_ASSEMBLE]]);
    expect(climb(PILOT, [HUMANOID, G3]).me.zone('order')).toEqual([]);
    expect(climb(PILOT, [G2, WORLD_SAVIOR]).me.zone('order')).toEqual([]);
  });

  test('calls Bang Dragon from the deck or the drop zone behind World Savior', () => {
    const t = climb(HUMANOID, [WORLD_SAVIOR]).pick(BANG_DRAGON).until('main');
    expect([t.me.at('V'), t.me.at('BC')]).toEqual([WORLD_SAVIOR, BANG_DRAGON]);
    const again = climb(HUMANOID, [WORLD_SAVIOR], { deck: [G1], drop: [BANG_DRAGON] });
    expect(again.choose('Your drop').pick(BANG_DRAGON).me.at('BC')).toBe(BANG_DRAGON);
  });

  test('never loses Isami Ao from the soul while Bravern is the vanguard', () => {
    const [DINGO, SHELLEY] = ['DZ-BT11/EX10', 'DZ-BT11/EX21'];
    /** What is left in the soul after Shelley Rolen has come for a Soul-Blast, if she can. */
    const soulAfter = (V: string, soul: string[]): string[] => {
      const t = scenario({ me: { V, soul, hand: [DINGO], drop: [SHELLEY] } }).call(DINGO, 'FL');
      return t.asking.kind === 'option' ? t.yes().me.zone('soul') : t.me.zone('soul');
    };
    expect(soulAfter(WORLD_SAVIOR, [SOLITARY_HERO])).toEqual([SOLITARY_HERO]);
    expect(soulAfter(WORLD_SAVIOR, [SOLITARY_HERO, G1])).toEqual([SOLITARY_HERO]);
    expect(soulAfter(BIG_BRAVERN, [SOLITARY_HERO])).toEqual([SOLITARY_HERO]);
    // Superbia does not hold on to him.
    expect(soulAfter('DZ-BT11/EX03', [SOLITARY_HERO])).toEqual([]);
  });

  test('starts with a card for whoever went second', () => {
    for (const hero of [SOLITARY_HERO, 'DZ-BT11/EX26'])
      for (const turn of [1, 2]) {
        const t = scenario({ me: { V: hero, ride: [PILOT], hand: 1 }, phase: 'ride', turn });
        expect(t.ride(PILOT).me.count('hand')).toBe(turn === 2 ? 1 : 0);
      }
  });
});

describe('the TS and the Brave Knights who pilot them', () => {
  const [DINGO, SHELLEY] = ['DZ-BT11/EX10', 'DZ-BT11/EX21'];
  const [RHINO, HIRO] = ['DZ-BT11/EX11', 'DZ-BT11/EX20'];
  const [REKKA, AKIRA] = ['DZ-BT11/EX12', 'DZ-BT11/EX17'];
  const [ORTHUS, LEWIS] = ['DZ-BT11/EX13', 'DZ-BT11/EX05'];
  const [GUIDED_REKKA, HIBIKI] = ['DZ-BT11/EX14', 'DZ-BT11/EX22'];
  const TASK_FORCE = 'DZ-BT11/EX07';

  test.each([
    ['Dingo', DINGO, SHELLEY],
    ['Struggle Rhino', RHINO, HIRO],
    ['Rekka (Akira-Customized)', REKKA, AKIRA],
    ['Rising Orthus', ORTHUS, LEWIS],
    ['Rekka (Guided Missiles)', GUIDED_REKKA, HIBIKI],
  ])('whoever pilots %s comes from the drop zone into its column', (_, ts, pilot) => {
    const t = scenario({ me: { V: WORLD_SAVIOR, hand: [ts], drop: [pilot], soul: [G1] } });
    t.call(ts, 'FL').yes();
    expect(t.expect('circle').circles).toEqual(['FL', 'BL']);
    expect([t.to('BL').me.at('BL'), t.me.zone('soul')]).toEqual([pilot, []]);
    // Another vanguard has no use for them.
    const other = scenario({ me: { V: G3, hand: [ts], drop: [pilot], soul: [G1] } });
    expect(other.call(ts, 'FL').asking.kind).toBe('main');
  });

  test('nobody is called who is on the field already', () => {
    const canCall = (me: SideSetup): string[] => {
      const t = scenario({ me: { V: WORLD_SAVIOR, hand: [SHELLEY], drop: [SHELLEY], soul: [G1], ...me } });
      return t.ids(t.expect('main').call);
    };
    expect(canCall({ BL: AKIRA })).toEqual([SHELLEY]);
    expect(canCall({ BL: SHELLEY })).toEqual([]);
    expect(canCall({ BL: SHELLEY, V: G3 })).toEqual([SHELLEY]);
  });

  /** The unit in front on the left attacks with the one behind it, and uses its ability if it can. */
  function sortie(ts: string, pilot: string, { opp, ...me }: SideSetup & { opp?: SideSetup } = {}): Scenario {
    const t = scenario({
      me: { V: WORLD_SAVIOR, FL: ts, BL: pilot, ...me },
      opp: { V: G3, hand: 2, ...opp },
      phase: 'battle',
    }).attack('FL', 'V', true);
    return t.asking.kind === 'option' ? t.yes() : t;
  }

  test('attack a grade 3 unit with more power together with any of them', () => {
    expect(sortie(DINGO, SHELLEY).attacking).toBe(23_000);
    expect(sortie(DINGO, AKIRA).attacking).toBe(23_000);
    expect(sortie(DINGO, G1).attacking).toBe(18_000);
    expect(sortie(DINGO, SHELLEY, { opp: { V: G2 } }).attacking).toBe(18_000);
    expect(sortie(DINGO, SHELLEY, { V: G3 }).attacking).toBe(18_000);
  });

  test('Dingo holds out for a turn with Shelley Rolen behind it', () => {
    for (const [pilot, held] of [
      [SHELLEY, true],
      [AKIRA, false],
    ] as const) {
      const t = sortie(DINGO, pilot).noGuard().until('battle');
      const dingo = t.me.uid('FL');
      expect([t.me.has('FL', 'cannotBeRetired'), t.match.game.shield(dingo)]).toEqual([
        held,
        held ? 10_000 : 5000,
      ]);
      t.endTurn().until('main');
      expect([t.active, t.me.has('FL', 'cannotBeRetired')]).toEqual(['opp', held]);
      t.endTurn().until('main');
      expect([t.active, t.me.has('FL', 'cannotBeRetired')]).toEqual(['me', false]);
      expect(t.match.game.shield(dingo)).toBe(5000);
    }
  });

  test('Struggle Rhino charges the soul with Hiro Aulii behind it', () => {
    expect(sortie(RHINO, HIRO).me.count('soul')).toBe(1);
    expect(sortie(RHINO, SHELLEY).me.count('soul')).toBe(0);
  });

  test('Rekka and Akira Mishima stand again, for an attack on anything but the vanguard', () => {
    const t = sortie(REKKA, AKIRA, { opp: { BL: G1, FR: G2 } });
    t.noGuard().until('battle');
    expect([t.me.rested('FL'), t.me.rested('BL')]).toEqual([false, false]);
    const attacker = t.expect('battle').attackers.find(({ uid }) => uid === t.me.uid('FL'))!;
    expect(attacker.targets.toSorted()).toEqual([t.opp.uid('BL'), t.opp.uid('FR')].toSorted());
    // It works once in a turn.
    t.attack('FL', 'BL', true).until('battle', 'main');
    expect(t.me.rested('FL')).toBe(true);
    expect(sortie(REKKA, HIRO).noGuard().until('battle').me.rested('FL')).toBe(true);
  });

  test('Rising Orthus and Lewis Smith make room for World Savior beside Big Bravern', () => {
    const t = sortie(ORTHUS, LEWIS, { V: BIG_BRAVERN, FR: G2, deck: [WORLD_SAVIOR, G1, G2, G3] });
    const before = t.me.zone('deck');
    t.noGuard().yes();
    expect([t.me.at('FL'), t.me.at('BL'), t.me.at('FR')]).toEqual([null, null, G2]);
    t.pick(WORLD_SAVIOR).to('FL');
    expect([t.me.at('FL'), t.me.power('FL'), t.me.rested('FL')]).toEqual([WORLD_SAVIOR, 23_000, false]);
    expect(t.me.zone('deck')).not.toEqual(before.filter((id) => id !== WORLD_SAVIOR));
    // It takes both of them, and Big Bravern.
    expect(sortie(ORTHUS, LEWIS).noGuard().asking.kind).toBe('battle');
    expect(sortie(ORTHUS, AKIRA, { V: BIG_BRAVERN }).noGuard().asking.kind).toBe('battle');
  });

  test('Rekka and Hibiki Rio are only stopped by two cards from hand at once', () => {
    const setup = { opp: { hand: [G1, G1, G1], FR: G2 } };
    const guard = sortie(GUIDED_REKKA, HIBIKI, setup).expect('guard');
    expect([guard.atLeast, guard.intercept]).toEqual([2, []]);
    const other = sortie(GUIDED_REKKA, AKIRA, setup).expect('guard');
    expect([other.atLeast, other.intercept.length]).toEqual([1, 1]);
  });

  test('Lewis Smith is stronger in the back row when a great vanguard attacks', () => {
    const power = (soul: string[], at: 'FL' | 'BL' = 'BL'): number =>
      scenario({ me: { V: WORLD_SAVIOR, [at]: LEWIS, soul }, opp: { hand: 1 }, phase: 'battle' })
        .attack('V', 'V')
        .me.power(at);
    expect(power([PILOT])).toBe(13_000);
    expect(power(['DZ-BT11/EX26'])).toBe(13_000); // "Organic Lifeform, Lulu"
    expect(power([G1])).toBe(8000);
    expect(power([PILOT], 'FL')).toBe(8000);
  });

  test('assembled Brave Knights bring a TS back for three energy, once in a turn', () => {
    const assembled = (V: string, energy: number): Scenario =>
      scenario({
        me: {
          V: WORLD_SAVIOR,
          order: [KNIGHTS_ASSEMBLE],
          drop: [DINGO, RHINO, G1, SHELLEY],
          soul: [G1],
          energy,
        },
        opp: { V },
      });
    const t = assembled(G2, 6).act(KNIGHTS_ASSEMBLE);
    expect(t.ids(t.expect('cards').from)).toEqual([DINGO, RHINO]);
    t.pick(DINGO).to('FR');
    // Shelley Rolen follows from the drop zone.
    t.yes().to('BR');
    expect([t.me.at('FR'), t.me.at('BR'), t.me.energy]).toEqual([DINGO, SHELLEY, 3]);
    expect(t.canAct(KNIGHTS_ASSEMBLE)).toBe(false);
    expect([assembled(G1, 6).canAct(KNIGHTS_ASSEMBLE), assembled(G2, 2).canAct(KNIGHTS_ASSEMBLE)]).toEqual([
      false,
      false,
    ]);
  });

  test('Allied Task Force calls two of them from the deck, the drop zone, or both', () => {
    const t = scenario({
      me: { V: WORLD_SAVIOR, hand: [TASK_FORCE], drop: [SHELLEY, PILOT], deck: [DINGO, BANG_DRAGON, G1] },
    });
    t.play(TASK_FORCE).choose('Your drop and deck');
    expect(t.ids(t.expect('cards').from).sort()).toEqual([DINGO, SHELLEY]);
    t.pick(DINGO, SHELLEY).to('FR').to('BR');
    expect([t.me.at('FR'), t.me.at('BR')]).toEqual([DINGO, SHELLEY]);
    const other = scenario({ me: { V: G3, hand: [TASK_FORCE], drop: [SHELLEY] } });
    expect(other.expect('main').order).toEqual([]);
  });
});

describe('a TS that moves to (GC)', () => {
  const [DINGO, SHELLEY, HIRO] = ['DZ-BT11/EX10', 'DZ-BT11/EX21', 'DZ-BT11/EX20'];
  const defend = (me: SideSetup, opp: SideSetup = {}): Scenario =>
    scenario({
      active: 'opp',
      phase: 'battle',
      me: { V: WORLD_SAVIOR, FL: DINGO, BL: SHELLEY, hand: 1, ...me },
      opp: { V: G3, ...opp },
    });

  test('may take its pilot along when it intercepts', () => {
    const t = defend({}).attack('V', 'V');
    const [dingo, shelley] = [t.me.uid('FL'), t.me.uid('BL')];
    expect(t.expect('guard')).toMatchObject({ intercept: [dingo], company: { [dingo]: [shelley] } });
    // She cannot go without it.
    expect(() => t.guard('BL')).toThrow('cannot guard');
    t.guard('FL', 'BL');
    expect([t.me.zone('gc'), t.defending]).toEqual([[DINGO, SHELLEY], 23_000]);
    // Only the unit that intercepts has done so.
    expect(t.match.game.past('guarded').map(({ how }) => how)).toEqual(['intercept', 'effect']);
  });

  test('goes alone without the one who pilots it in its column', () => {
    for (const me of [{ BL: HIRO }, { BL: undefined, BR: SHELLEY }, { V: G3 }])
      expect(defend(me).attack('V', 'V').expect('guard').company).toEqual({});
  });

  test('has a greater shield there while the Brave Knights are assembled', () => {
    const t = defend({ order: [KNIGHTS_ASSEMBLE] })
      .attack('V', 'V')
      .guard('FL', 'BL');
    expect(t.defending).toBe(28_000);
    // So has one that comes from hand, and nobody else.
    const fromHand = defend({ order: [KNIGHTS_ASSEMBLE], hand: [DINGO, G1] }).attack('V', 'V');
    expect(fromHand.guard(DINGO).defending).toBe(23_000);
    expect(fromHand.guard(G1).defending).toBe(28_000);
  });

  test('takes the pilot along as well when an ability moves it', () => {
    const CRYSTALLIZE = 'D-BT09/FR29'; // "choose one of your back row rear-guards, and move it to (GC)"
    const t = defend({ FL: SHELLEY, BL: DINGO, FR: CRYSTALLIZE }).attack('V', 'V');
    t.guard('FR');
    expect([t.expect('cards', 'me').min, t.ids(t.expect('cards').from)]).toEqual([0, [SHELLEY]]);
    expect(t.pick(SHELLEY).me.zone('gc')).toEqual([CRYSTALLIZE, DINGO, SHELLEY]);
  });

  test('may guard another unit than its pilot when several are attacked', () => {
    const [SUPERBIA, CLASH] = ['DZ-BT11/EX03', 'DZ-BT11/EX33'];
    const t = scenario({
      active: 'opp',
      fresh: true,
      phase: 'battle',
      me: { V: WORLD_SAVIOR, FL: DINGO, BL: SHELLEY, FR: G2, hand: 1 },
      opp: { V: SUPERBIA, order: [CLASH], soul: [G1] },
    });
    t.yes().pick('FR').attack('V', 'V');
    const d = t.expect('guard');
    expect(d.targets.map(({ uid }) => uid)).toEqual([t.me.uid('V'), t.me.uid('FR')]);
    t.answer({ kind: 'guard', do: 'guard', cards: [t.me.uid('FL'), t.me.uid('BL')], target: t.me.uid('V') });
    expect(t.expect('cards').suggest).toEqual([t.me.uid('V')]);
    t.pick('FR');
    expect(t.expect('guard').targets.map(({ defence }) => defence)).toEqual([18_000, 15_000]);
  });
});
