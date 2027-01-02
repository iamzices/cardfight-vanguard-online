import { describe, expect, test } from 'vitest';
import type { Circle } from '#engine';
import { G0, G1, G2, G3, type Scenario, type SideSetup, scenario } from '../../support/scenario.ts';
import { P3, P4, P5, personas } from './support.ts';

const YUKARI = 'DZ-TBP02/006';
const JUNPEI = 'DZ-TBP02/007';
const KOROMARU = 'DZ-TBP02/031';
const FUUKA = 'DZ-TBP02/060';
const YOSUKE = 'DZ-TBP02/012';
const YUKIKO = 'DZ-TBP02/014';
const RISE = 'DZ-TBP02/067';
const RYUJI = 'DZ-TBP02/018';
const ANN = 'DZ-TBP02/019';
/** Takes 2000 [Power] from the unit that it attacks, until the end of that battle. */
const AZUZURADON = 'D-PR/064';
const MORGANA = 'DZ-TBP02/048';
const FUTABA = 'DZ-TBP02/074';
const CRITICAL = 'DZ-TBP02/103';
const DRAW = 'DZ-TBP02/106';
const ORDER = 'D-BT08/094';

/** What a unit with these personas can use when it attacks the vanguard. */
const offered = (names: string[], me: SideSetup, opp: SideSetup = {}): string[] => {
  const t = scenario({ phase: 'battle', me: { FL: G2, ...personas('FL', ...names), ...me }, opp });
  const { asking } = t.attack('FL', 'V');
  return asking.kind === 'option' ? asking.options.map((words) => words.split(' - ')[0]!) : [];
};

describe('the [Skills] of a persona', () => {
  test('are offered if their cost can be paid, with those of the persona beside it', () => {
    const both = ['Hermes', 'Trismegistus'];
    expect(offered(both, { V: P3, energy: 2, soul: [G0] })).toEqual([
      'Agilao',
      'Assault Dive',
      'Brave Blade',
    ]);
    expect(offered(both, { V: P3, energy: 1 })).toEqual(['Assault Dive']);
  });

  test('are offered even when nothing would come of them, which only the computer is told', () => {
    // There is no rear-guard to retire.
    const me = { V: P3, FL: G2, energy: 2, ...personas('FL', 'Orpheus (Male)', 'Thanatos') };
    const { options, offers } = scenario({ phase: 'battle', me }).attack('FL', 'V').expect('option');
    expect(options[2]).toMatch(/^Ghastly Wail - Energy-Blast 2, /);
    expect(offers!.map(({ key, prices, idle }) => [key, prices, idle])).toEqual([
      ['Agi', [{ energy: 1 }], undefined],
      ['Tarunda', [{ energy: 2 }], undefined],
      ['Ghastly Wail', [{ energy: 2 }], true],
    ]);
  });

  test('are not offered without what they ask for first', () => {
    for (const [persona, always, against3] of [
      ['Palladion', ['Cruel Attack'], ['Heat Wave']],
      ['Cerberus', ['Eiga'], ['Eigaon']],
      ['Castor', ['Fatal End'], ['Heat Wave']],
      ['Tomoe', ['Skewer'], ['Heat Wave']],
      ['Sukuna-Hikona', ['Tempest Slash'], ['Megidola']],
      ['Cendrillon', [], ['Kougaon', 'Sword Dance']],
    ] as const) {
      const skills = (V: string) => offered([persona], { V: P4, energy: 3, soul: [G0] }, { V });
      expect([persona, skills(G2), skills(G3)]).toEqual([persona, always, [...always, ...against3]]);
    }
    // This one asks for the grade of its own vanguard.
    expect(offered(['Robin Hood'], { V: G2, energy: 3 })).toEqual(['Megidola']);
  });

  test('are used for their cost, unless the player wants none', () => {
    const attack = () =>
      scenario({
        phase: 'battle',
        me: { V: P4, FL: G2, energy: 1, ...personas('FL', 'Jiraiya') },
        opp: { hand: [G1] },
      }).attack('FL', 'V');
    const used = attack().choose('Garula');
    expect([used.asking.kind, used.me.power('FL'), used.me.energy]).toEqual(['guard', 20_000, 0]);
    const unused = attack().answer({ kind: 'option', picks: [] });
    expect([unused.asking.kind, unused.me.power('FL'), unused.me.energy]).toEqual(['guard', 15_000, 1]);
  });
});

describe('the skills', () => {
  /** A unit with these personas attacks, and uses one of their skills. */
  const use = (
    skill: string,
    names: string[],
    { me, opp, target = 'V' }: { me?: SideSetup; opp?: SideSetup; target?: Circle } = {},
  ): Scenario =>
    scenario({
      phase: 'battle',
      me: { FL: G2, energy: 5, soul: 1, ...personas('FL', ...names), ...me },
      opp: { hand: [G1, G1, G1], ...opp },
    })
      .attack('FL', target)
      .choose(skill);
  const circles = (t: Scenario, uids: number[]): (Circle | null)[] =>
    uids.map((uid) => t.match.game.card(uid).circle);
  /** Where the units are that can be chosen, that can intercept, and that are attacked. */
  const choices = (t: Scenario) => circles(t, t.expect('cards').from);
  const intercepting = (t: Scenario) => circles(t, t.expect('guard').intercept);
  const attacked = (t: Scenario) =>
    circles(
      t,
      t.expect('guard').targets.map(({ uid }) => uid),
    );

  test('Zionga, Bufula, Diamond Dust, and Ziodyne keep a rear-guard from intercepting and standing', () => {
    for (const [skill, ...names] of [
      ['Zionga', 'Polydeuces'],
      ['Zionga', 'Nemesis'],
      ['Zionga', 'Take-Mikazuchi'],
      ['Zionga', 'Captain Kidd'],
      ['Bufula', 'Penthesilea'],
      ['Bufula', 'Kintoki-Douji'],
      ['Bufula', 'Goemon'],
      ['Diamond Dust', 'Penthesilea', 'Artemisia'],
      ['Ziodyne', 'Izanagi', 'Izanagi-no-Okami'],
    ] as const) {
      const t = use(skill, [...names], { opp: { FL: G2, FR: G2, rested: ['FL', 'FR'] } });
      expect([names, choices(t)]).toEqual([names, ['FL', 'FR']]);
      t.pick('FL');
      expect([names, intercepting(t)]).toEqual([names, ['FR']]);
      t.noGuard().until('battle').endTurn().until('main');
      expect([names, t.active, t.opp.rested('FL'), t.opp.rested('FR')]).toEqual([names, 'opp', true, false]);
      // It lasts until the end of that turn.
      t.endTurn().until('main').battle().attack('V', 'V');
      expect([names, intercepting(t)]).toEqual([names, ['FL', 'FR']]);
      t.noGuard().until('battle').endTurn().until('main');
      expect([names, t.opp.rested('FL')]).toEqual([names, false]);
    }
  });

  test('Heat Wave, Akashic Arts, Burning Petals, Blazing Hell, and Miracle Rush battle the front row', () => {
    for (const [skill, soul, ...names] of [
      ['Heat Wave', 1, 'Palladion'],
      ['Heat Wave', 1, 'Castor'],
      ['Heat Wave', 1, 'Tomoe'],
      ['Akashic Arts', 2, 'Palladion', 'Athena'],
      ['Burning Petals', 0, 'Konohana Sakuya', 'Sume-Omikami'],
      ['Blazing Hell', 0, 'Carmen', 'Célestine'],
      ['Miracle Rush', 1, 'Zorro', 'Diego'],
    ] as const) {
      const t = use(skill, [...names], { me: { soul }, opp: { FL: G2, FR: G2, BL: G1 } });
      expect([names, attacked(t).toSorted()]).toEqual([names, ['FL', 'FR', 'V']]);
      t.noGuard().until('battle');
      expect([names, t.opp.at('FL'), t.opp.at('FR'), t.opp.at('BL')]).toEqual([names, null, null, G1]);
      expect([names, t.opp.count('damage')]).toEqual([names, 1]);
    }
  });

  test('Ghastly Wail and One-shot Kill retire a rear-guard that is not being attacked', () => {
    for (const [skill, ...names] of [
      ['Ghastly Wail', 'Orpheus (Female)', 'Thanatos'],
      ['One-shot Kill', 'Milady'],
    ] as const) {
      const opp = { FL: G2, FR: G2, BL: G1 };
      const t = use(skill, [...names], { me: { soul: 2 }, opp, target: 'FL' });
      expect([skill, choices(t)]).toEqual([skill, ['FR', 'BL']]);
      expect([skill, t.pick('BL').opp.at('BL')]).toEqual([skill, null]);
    }
  });

  test('Hamaon retires a unit of grade 1 or less', () => {
    const t = use('Hamaon', ['Robin Hood'], { opp: { FL: G2, FR: G0, BL: G1 } });
    expect(choices(t)).toEqual(['FR', 'BL']);
    expect(t.pick('FR').opp.at('FR')).toBeNull();
  });

  test('Recarm calls another member of the team from the drop zone', () => {
    for (const [V, unit, persona, friend, sentinel, stranger] of [
      [P3, YUKARI, 'Io', JUNPEI, FUUKA, ANN],
      [P4, YUKIKO, 'Konohana Sakuya', YOSUKE, RISE, ANN],
      [P5, MORGANA, 'Zorro', RYUJI, FUTABA, YOSUKE],
    ] as const) {
      // The friend is the only one who can be chosen.
      const me = { V, FL: unit, BC: G1, drop: [unit, sentinel, stranger, friend] };
      const t = use('Recarm', [persona], { me });
      expect([persona, t.expect('circle').circles]).toEqual([persona, ['FR', 'BL', 'BR']]);
      expect([persona, t.to('FR').until('guard').me.at('FR')]).toEqual([persona, friend]);
      expect([persona, t.me.zone('drop')]).toEqual([persona, [unit, sentinel, stranger]]);
    }
  });

  test('Tarunda makes the original power of a unit 8000 until the end of the turn', () => {
    for (const persona of ['Orpheus (Male)', 'Orpheus (Female)', 'Polydeuces', 'Carmen']) {
      const t = use('Tarunda', [persona], { opp: { FL: G2 } });
      expect([persona, choices(t)]).toEqual([persona, ['V', 'FL']]);
      expect([persona, t.pick('V').defending]).toEqual([persona, 8000]);
      t.noGuard().until('battle');
      expect([persona, t.opp.power('V'), t.opp.power('FL')]).toEqual([persona, 8000, 10_000]);
      expect([persona, t.endTurn().until('main').opp.power('V')]).toEqual([persona, 13_000]);
    }
  });

  test('Mediarahan pays a Counter-Blast back, and Spirit Drain gives energy for the grade of the vanguard', () => {
    expect(use('Mediarahan', ['Io', 'Isis'], { me: { spent: 2 } }).me.faceUpDamage).toBe(1);
    expect(use('Spirit Drain', ['Penthesilea']).me.energy).toBe(8);
    expect(use('Spirit Drain', ['Penthesilea'], { me: { V: G2 } }).me.energy).toBe(7);
  });

  test('Assault Dive and Vajra Blast retire their unit at the end of the turn, and Traesto takes it back', () => {
    for (const [skill, persona, zone] of [
      ['Assault Dive', 'Hermes', 'drop'],
      ['Assault Dive', 'Captain Kidd', 'drop'],
      ['Vajra Blast', 'Johanna', 'drop'],
      ['Traesto', 'Kintoki-Douji', 'hand'],
    ] as const) {
      const t = use(skill, [persona]).noGuard().until('battle');
      expect([persona, t.me.at('FL'), t.me.zone(zone)]).toEqual([persona, G2, []]);
      t.endTurn().until('main');
      expect([persona, t.me.at('FL'), t.me.zone(zone)]).toEqual([persona, null, [G2]]);
    }
  });

  test('Vajra Blast battles another rear-guard in the column of the unit that is attacked', () => {
    for (const [target, beside] of [
      ['V', 'BC'],
      ['FL', 'BL'],
    ] as const) {
      const t = use('Vajra Blast', ['Johanna'], { opp: { FL: G0, BL: G0, BC: G0, FR: G0 }, target });
      expect(attacked(t)).toEqual([target, beside]);
      t.noGuard().until('battle');
      expect([t.opp.at(beside), t.opp.at('FR')]).toEqual([null, G0]);
    }
  });

  test('Tarukaja gives power to any unit until the end of the turn', () => {
    const me = { V: P4, FL: G2, FR: G2, energy: 1, ...personas('V', 'Izanagi') };
    const t = scenario({ phase: 'battle', me, opp: { hand: [G1] } })
      .attack('V', 'V')
      .choose('Tarukaja');
    expect(choices(t)).toEqual(['V', 'FL', 'FR']);
    t.pick('FR').noGuard().until('battle');
    expect([t.me.power('FL'), t.me.power('FR')]).toEqual([10_000, 15_000]);
    expect(t.endTurn().until('main').me.power('FR')).toBe(10_000);
  });

  test('Power Slash is stronger after a persona ride', () => {
    const me = { V: P4, hand: [P4], FL: G2, soul: 0, ...personas('FL', 'Jiraiya') };
    const t = scenario({ phase: 'ride', me, opp: { hand: [G1] } })
      .ride(P4)
      .until('main');
    // The persona ride itself gives 10000 to the front row, and Jiraiya 5000.
    expect(t.me.power('FL')).toBe(10_000 + 10_000 + 5000);
    t.battle().attack('FL', 'V').choose('Power Slash');
    expect(t.attacking).toBe(25_000 + 5000 + 5000);
  });

  test('Kamui Miracle looks at the kind of the top card', () => {
    for (const [top, power] of [
      [G3, 10_000],
      [CRITICAL, 5000],
      [ORDER, 0],
    ] as const) {
      const t = use('Kamui Miracle', ['Kintoki-Douji', 'Kamui-Moshiri'], { me: { deck: [top] } });
      // Its personas add 15000.
      expect([top, t.attacking]).toEqual([top, 10_000 + 15_000 + power]);
      expect([top, t.me.count('deck'), t.me.zone('deck').includes(top)]).toEqual([top, 20, true]);
    }
  });

  test('Tempest Slash lets the opponent call only two or more cards from hand at once', () => {
    for (const persona of ['Sukuna-Hikona', 'Goemon']) {
      const t = use('Tempest Slash', [persona], { opp: { FL: G2, hand: [G1, G1, G1, G1] } });
      expect(() => t.guard(G1)).toThrow();
      // Those who intercept do not come from hand.
      t.guard('FL').guard(G1, G1).noGuard().until('battle');
      expect([persona, t.attack('V', 'V').guard(G1).opp.count('hand')]).toEqual([persona, 1]);
    }
  });

  test('Adverse Resolve returns a critical trigger from the drop zone to the deck', () => {
    const resolve = (soul: string[], drop: string[]): Scenario => {
      const me = { V: P5, soul, drop, ...personas('V', 'Arsène') };
      return scenario({ phase: 'battle', me, opp: { hand: [G1] } })
        .attack('V', 'V')
        .choose('Adverse');
    };
    const t = resolve([G1], [DRAW, G2, CRITICAL]);
    expect([t.me.zone('drop'), t.me.count('deck')]).toEqual([[DRAW, G2, G1], 21]);
    expect(t.me.zone('deck')).toContain(CRITICAL);
    // The trigger that pays for it can be the one that returns.
    expect(resolve([CRITICAL], [DRAW]).me.zone('drop')).toEqual([DRAW]);
  });

  test('Checkmate takes power and shield from the rear-guards until the end of the turn', () => {
    const t = use('Checkmate', ['Johanna', 'Agnes'], { opp: { FL: G2, BL: G1 } });
    expect([t.opp.power('V'), t.opp.power('FL'), t.opp.power('BL')]).toEqual([13_000, 5000, 3000]);
    expect(t.guard('FL').opp.shield).toBe(0);
    expect(t.noGuard().until('battle').endTurn().until('main').opp.power('BL')).toBe(8000);
  });

  /** The same after somebody else has used a skill on the front right, where the attack goes then. */
  const followUp = (friend: string, first: string, skill: string, persona: string): Scenario => {
    const me = { V: P5, FL: G2, hand: [friend], energy: 5, ...personas('FL', persona) };
    const t = scenario({ me, opp: { hand: [G1], FL: G2, FR: G2 } })
      .call(friend, 'FR')
      .until('main');
    t.battle().attack('FR', 'V').choose(first).pick('FR').noGuard().until('battle');
    return t.attack('FL', 'FR').choose(skill);
  };

  test('Freila retires a rear-guard that was chosen by a persona this turn', () => {
    const t = followUp(RYUJI, 'Zionga', 'Freila', 'Johanna');
    expect([t.opp.at('FL'), t.opp.at('FR')]).toEqual([G2, null]);
    const alone = use('Freila', ['Johanna'], { opp: { FL: G2, FR: G2 } });
    expect([alone.asking.kind, alone.opp.at('FL'), alone.opp.at('FR')]).toEqual(['guard', G2, G2]);
  });

  test('Psio is stronger against a unit whose power was changed by an ability', () => {
    expect(followUp(ANN, 'Tarunda', 'Psio', 'Milady').attacking).toBe(10_000 + 5000 + 5000 + 10_000);
    expect(use('Psio', ['Milady'], { opp: { FR: G2 }, target: 'FR' }).attacking).toBe(20_000);
    // This turn is enough, even if it was only for a battle.
    const me = { V: P5, FL: G2, FR: AZUZURADON, energy: 5, ...personas('FL', 'Milady') };
    const t = scenario({ phase: 'battle', me, opp: { hand: [G1] } });
    t.attack('FR', 'V').noGuard().until('battle');
    expect([t.opp.power('V'), t.attack('FL', 'V').choose('Psio').attacking]).toEqual([13_000, 30_000]);
  });

  test('Life Wall keeps each rear-guard on its circle once, until the end of the turn of the opponent', () => {
    const t = scenario({
      phase: 'battle',
      me: { V: P5, FL: G2, FR: G2, BL: G1, energy: 3, ...personas('FL', 'Milady', 'Lucy') },
      opp: { V: P3, hand: [KOROMARU, KOROMARU, KOROMARU], damage: 3 },
    });
    t.attack('FL', 'V').choose('Life Wall').noGuard().until('battle').endTurn().until('main');
    t.call(KOROMARU, 'FL').yes().pick('FR');
    expect([t.active, t.me.at('FR')]).toEqual(['opp', G2]);
    t.call(KOROMARU, 'FR').yes().pick('FR');
    expect([t.me.at('FL'), t.me.at('FR'), t.me.at('BL')]).toEqual([G2, null, G1]);
    t.endTurn().until('main').endTurn().until('main').call(KOROMARU, 'FL').yes().pick('BL');
    expect(t.me.at('BL')).toBeNull();
  });

  test('Masquerade stands its unit after the battle with a rear-guard', () => {
    const used = (target: Circle): Scenario =>
      use('Masquerade', ['Cendrillon', 'Ella'], { opp: { FL: G2 }, target })
        .noGuard()
        .until('battle');
    expect([used('FL').me.rested('FL'), used('V').me.rested('FL')]).toEqual([false, true]);
  });

  test('Garula of Io and of Zorro is stronger against a grade 3, and Garula of Jiraiya is not', () => {
    const power = (persona: string, V: string): number => use('Garula', [persona], { opp: { V } }).attacking;
    // The persona itself adds 5000 against a grade 3 as well.
    for (const [persona, more] of [
      ['Io', 5000],
      ['Zorro', 5000],
      ['Jiraiya', 0],
    ] as const)
      expect([persona, power(persona, G2), power(persona, G3)]).toEqual([persona, 15_000, 20_000 + more]);
  });
});
