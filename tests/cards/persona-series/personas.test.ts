import { describe, expect, test } from 'vitest';
import { PERSONA_TOKENS } from '#cards/personas.ts';
import type { Circle } from '#engine';
import { G1, G2, G3, type Scenario, scenario } from '../../support/scenario.ts';
import { arcana, markers, P3, P3P, P4, P5, personas, personasOf, TEAMS, token } from './support.ts';

/** What a skill costs, and what it adds to its unit in a battle with a vanguard of grade 3. */
interface Skill {
  energy: number;
  soul: number;
  power: number;
  critical: number;
}
const energy = (n: number, power = 0, critical = 0): Skill => ({ energy: n, soul: 0, power, critical });
const soul = (n: number, power = 0): Skill => ({ energy: 0, soul: n, power, critical: 0 });
const free = (power = 0): Skill => energy(0, power);

const SKILLS: Record<string, Record<string, Skill>> = {
  'Orpheus (Male)': { Agi: energy(1, 5000), Tarunda: energy(2) },
  'Orpheus (Female)': { Agi: energy(1, 5000), Tarunda: energy(2) },
  Thanatos: { 'Ghastly Wail': energy(2) },
  Messiah: { Megidolaon: energy(2, 0, 1) },
  Io: { Garula: energy(1, 10_000), Recarm: energy(2) },
  Isis: { Mediarahan: energy(3) },
  Hermes: { Agilao: energy(2, 10_000), 'Assault Dive': free(10_000) },
  Trismegistus: { 'Brave Blade': soul(1, 15_000) },
  Polydeuces: { Zionga: energy(2, 5000), Tarunda: energy(2) },
  Caesar: { "God's Hand": soul(1, 15_000) },
  // Spirit Drain charges as much energy as the grade of the vanguard.
  Penthesilea: { Bufula: energy(2, 5000), 'Spirit Drain': energy(-3) },
  Artemisia: { 'Diamond Dust': energy(2, 10_000) },
  Palladion: { 'Cruel Attack': soul(1, 10_000), 'Heat Wave': soul(1, 5000) },
  Athena: { 'Akashic Arts': soul(2, 15_000) },
  Cerberus: { Eiga: energy(1, 5000), Eigaon: energy(3, 15_000) },
  Nemesis: { Zionga: energy(2, 5000), Kougaon: energy(2, 10_000) },
  'Kala-Nemi': { Makougaon: energy(3, 20_000) },
  Castor: { 'Fatal End': soul(1, 10_000), 'Heat Wave': soul(1, 5000) },
  Izanagi: { Slash: soul(1, 5000), Tarukaja: energy(1, 5000) },
  'Izanagi-no-Okami': { Ziodyne: energy(2, 10_000) },
  Jiraiya: { Garula: energy(1, 5000), 'Power Slash': soul(1, 5000) },
  'Takehaya Susano-o': { 'Brave Blade': soul(1, 15_000) },
  Tomoe: { Skewer: soul(1, 5000), 'Heat Wave': soul(1, 5000) },
  'Haraedo-no-Okami': { "God's Hand": soul(1, 15_000) },
  'Konohana Sakuya': { Agilao: energy(2, 10_000), Recarm: energy(2) },
  'Sume-Omikami': { 'Burning Petals': energy(3, 10_000) },
  'Take-Mikazuchi': { Zionga: energy(2, 5000), 'Fatal End': soul(1, 10_000) },
  'Takeji Zaiten': { 'Primal Force': soul(1, 15_000) },
  'Kintoki-Douji': { Bufula: energy(2, 5000), Traesto: energy(2) },
  // The top card of the deck is a normal unit.
  'Kamui-Moshiri': { 'Kamui Miracle': energy(2, 10_000) },
  'Sukuna-Hikona': { 'Tempest Slash': soul(1), Megidola: energy(1, 5000) },
  'Yamato Sumeragi': { Megidolaon: energy(3, 10_000, 1) },
  Arsène: { Eiha: energy(1, 5000), 'Adverse Resolve': soul(1) },
  // From the 13000 of the vanguard to 28000.
  Raoul: { Concentrate: energy(2, 15_000) },
  'Captain Kidd': { Zionga: energy(2, 5000), 'Assault Dive': free(10_000) },
  William: { "God's Hand": soul(1, 15_000) },
  Carmen: { Agilao: energy(2, 10_000), Tarunda: energy(2) },
  Célestine: { 'Blazing Hell': energy(3, 10_000) },
  Zorro: { Garula: energy(1, 10_000), Recarm: energy(2) },
  Diego: { 'Miracle Rush': soul(1, 5000) },
  Goemon: { Bufula: energy(2, 5000), 'Tempest Slash': soul(1) },
  Gorokichi: { 'Brave Blade': soul(1, 15_000) },
  Johanna: { Freila: energy(2, 10_000), 'Vajra Blast': free() },
  Agnes: { Checkmate: energy(3) },
  Milady: { Psio: energy(1, 5000), 'One-shot Kill': soul(2, 10_000) },
  Lucy: { 'Life Wall': energy(3) },
  'Robin Hood': { Megidola: energy(1, 5000), Hamaon: energy(3, 5000) },
  Hereward: { Megidolaon: energy(3, 10_000, 1) },
  Cendrillon: { Kougaon: energy(2, 10_000), 'Sword Dance': soul(1, 10_000) },
  Ella: { Masquerade: soul(1, 10_000) },
};

/** Everybody who has personas, with all that they can have at once. */
const HOSTS: { V: string; unit: string; names: string[] }[] = [
  { V: P3, unit: P3, names: ['Orpheus (Male)', 'Thanatos', 'Messiah'] },
  { V: P3P, unit: P3P, names: ['Orpheus (Female)', 'Thanatos', 'Messiah'] },
  { V: P4, unit: P4, names: ['Izanagi', 'Izanagi-no-Okami'] },
  { V: P5, unit: P5, names: ['Arsène', 'Raoul'] },
  ...TEAMS.flatMap(({ V, members }) => members.map(([unit, , ...names]) => ({ V, unit, names }))),
];
const circleOf = (V: string, unit: string): Circle => (V === unit ? 'V' : 'FL');

test('the personas are all here', () => {
  const all = PERSONA_TOKENS.filter(({ kind }) => kind === 'gauge').map(({ name }) => name);
  expect(Object.keys(SKILLS)).toEqual(all);
  expect(new Set(HOSTS.flatMap(({ names }) => names))).toEqual(new Set(all));
});

test('personas make their unit stronger in the turn of its player', () => {
  for (const { V, unit, names } of HOSTS) {
    const on = circleOf(V, unit);
    const added = (own: string[]): number[] => {
      const power = (had: string[], opp: string, active: 'me' | 'opp' = 'me'): number => {
        const me = { V, [on]: unit, ...personas(on, ...had) };
        return scenario({ active, turn: active === 'me' ? 6 : 5, me, opp: { V: opp } }).me.power(on);
      };
      return [power(own, G3) - power([], G3), power(own, G2) - power([], G2), power(own, G3, 'opp')];
    };
    const rest = unit === V ? 13_000 : 10_000;
    const first = on === 'V' ? 0 : 5000;
    expect([names[0], added(names.slice(0, 1))]).toEqual([names[0], [first, 0, rest]]);
    // Those of P3 add 5000 each, and the others 10000.
    const more = names.length > 1 ? 10_000 : 0;
    expect([names, added(names)]).toEqual([names, [first + more, more, rest]]);
  }
});

test('personas go when their rear-guard leaves the field or is locked, and stay when it moves', () => {
  const both = ['Io', 'Isis'];
  const left = (happens: (t: Scenario) => unknown): string[] => {
    const t = scenario({ me: { V: P3, FL: G2, BR: G1, ...personas('FL', ...both) } });
    happens(t);
    return t.battle().me.zone('gauge');
  };
  expect(left((t) => t.match.game.retire([t.me.uid('FL')], null))).toEqual([]);
  expect(left((t) => t.match.game.lock([t.me.uid('FL')], null))).toEqual([]);
  expect(left((t) => t.match.game.lock([t.me.uid('BR')], null))).toEqual(both.map(token));
  expect(left((t) => t.answer({ kind: 'main', do: 'move', from: 'FL', to: 'BL' }))).toEqual(both.map(token));
});

test('their skills cost what they say, and last for that battle', () => {
  for (const { V, unit, names } of HOSTS) {
    const on = circleOf(V, unit);
    // Somebody else can still attack, so that the turn goes on after the battle.
    const me = { V, FL: G2, FR: G2, [on]: unit, energy: 5, soul: 5, ...personas(on, ...names) };
    const attack = (): Scenario => scenario({ phase: 'battle', me, opp: { hand: [G1, G1] } }).attack(on, 'V');
    const all = names.flatMap((name) => Object.entries(SKILLS[name]!));
    const { options } = attack().expect('option');
    expect(options.map((words) => words.split(' - ')[0])).toEqual(all.map(([name]) => name));
    for (const [i, [name, skill]] of all.entries()) {
      const t = attack();
      const [power, critical] = [t.me.power(on), t.me.critical(on)];
      const gained = () => ({ power: t.me.power(on) - power, critical: t.me.critical(on) - critical });
      t.choose(i).until('guard');
      const paid = { energy: 5 - t.me.energy, soul: 5 - t.me.count('soul') };
      expect([unit, name, { ...paid, ...gained() }]).toEqual([unit, name, skill]);
      t.noGuard().until('battle');
      const left = options[i]!.includes('until end of turn') ? skill.power : 0;
      expect([unit, name, gained()]).toEqual([unit, name, { power: left, critical: 0 }]);
    }
  }
});

describe('SEES', () => {
  const [{ members }] = TEAMS as [(typeof TEAMS)[0]];
  const SEES = token('SEES');

  test('awakens the persona of a unit for a card with its name, and from then on any other', () => {
    for (const [id, , first, then] of members) {
      const [other, , persona] = members.find(([member]) => member !== id)!;
      for (const zone of ['soul', 'drop'] as const) {
        const me = {
          V: P3,
          FL: id,
          hand: [id, other],
          order: [SEES],
          [zone]: [G1, id],
          ...personas('FL', first),
        };
        const t = scenario({ me }).act(SEES);
        const both = then ? [first, then] : [first];
        expect([id, personasOf(t.me, 'FL'), t.me.zone('bind')]).toEqual([id, both, [id]]);
        expect([id, t.canAct(SEES)]).toEqual([id, false]);
        t.call(other, 'FR').until('main').call(id, 'BL').until('main');
        expect([id, personasOf(t.me, 'FR'), personasOf(t.me, 'BL')]).toEqual([id, [persona], both]);
      }
    }
  });

  test('does so if both vanguards are on grade 3, and the unit has one persona', () => {
    const [id, , first, then] = members[0]!;
    const can = (V: string, opp: string, ...names: string[]): boolean => {
      const me = { V, FL: id, drop: [id], order: [SEES], ...personas('FL', ...names) };
      return scenario({ me, opp: { V: opp } }).canAct(SEES);
    };
    expect([can(P3, G3, first), can(P3P, G3, first)]).toEqual([true, true]);
    expect([can('DZ-TBP02/085', G3, first), can(P3, G2, first)]).toEqual([false, false]);
    expect([can(P3, G3), can(P3, G3, first, then!)]).toEqual([false, false]);
  });
});

describe.each([
  { ...TEAMS[1]!, last: 'DZ-TBP02/108', own: ['Izanagi', 'Izanagi-no-Okami'] },
  { ...TEAMS[2]!, last: 'DZ-TBP02/121', own: ['Arsène', 'Raoul'] },
])('$team', ({ V, team, members, last, own }) => {
  /** With so many markers of an Arcana. */
  const order = (name: string, n = 3): string[] => [token(team), ...markers(name, n)];

  test('adds the second persona to one that is put while its unit has three markers', () => {
    for (const [id, name, first, then] of members) {
      const put = (n: number, opp = G3): string[] => {
        const t = scenario({ me: { V, hand: [id], order: order(name, n) }, opp: { V: opp } });
        t.call(id, 'FL').until('main');
        // The unit brings a marker of its own, but there are never more than three.
        expect([id, arcana(t, name)]).toEqual([id, Math.min(n + 1, 3)]);
        return personasOf(t.me, 'FL');
      };
      expect([id, put(1), put(2), put(3)]).toEqual([id, [first], [first, then], [first, then]]);
      expect([id, put(3, G2)]).toEqual([id, [first]]);
    }
  });

  test('does so when the third marker is put', () => {
    const ride = (n: number): string[] => {
      const me = { V: last, ride: [V], hand: [G1], order: order('The Fool', n), ...personas('V', own[0]!) };
      return personasOf(scenario({ phase: 'ride', me }).ride(V).until('main').me, 'V');
    };
    expect([ride(1), ride(2)]).toEqual([own.slice(0, 1), own]);
  });

  test('does so once at the beginning of the turn of its player', () => {
    for (const [id, name, first, then] of members) {
      const t = scenario({ me: { V, FL: id, order: order(name), ...personas('FL', first) } });
      const later = (turns: number): string[] => {
        for (let i = 0; i < turns; i++) t.endTurn().until('main');
        return personasOf(t.me, 'FL');
      };
      expect([id, later(1), later(1), later(2)]).toEqual([id, [first], [first, then], [first, then]]);
    }
  });
});
