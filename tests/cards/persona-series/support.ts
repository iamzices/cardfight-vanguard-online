/** What the tests of the Persona series have in common: its personas, teams, and Arcana markers by their names. */
import { ARCANA_MARKERS, PERSONA_TOKENS } from '#cards/personas.ts';
import type { Circle } from '#engine';
import { type Scenario, type SideHandle, type SideSetup, scenario } from '../../support/scenario.ts';

export const P3 = 'DZ-TBP02/004';
export const P3P = 'DZ-TBP02/005';
export const P4 = 'DZ-TBP02/011';
export const P5 = 'DZ-TBP02/017';

const TOKENS = [...PERSONA_TOKENS, ...ARCANA_MARKERS];

export const token = (name: string): string => {
  const found = TOKENS.find((card) => card.name === name);
  if (!found) throw new Error(`no token is called ${name}`);
  return found.id;
};
export const markers = (name: string, n = 3): string[] => Array<string>(n).fill(token(name));

/** Personas that the unit on a circle has from the start. */
export const personas = (on: Circle, ...names: string[]): Pick<SideSetup, 'gauges' | 'gaugesOn'> => ({
  gauges: { Persona: names.map(token) },
  gaugesOn: on,
});

/** Names of the personas of the unit on a circle. */
export const personasOf = (side: SideHandle, on: Circle): string[] => {
  const { game } = side.match;
  const gauges = game.s.players[side.side].gauge.filter((uid) => game.card(uid).gauge?.of === side.uid(on));
  return gauges.map((uid) => game.def(uid).name);
};

/** How many Arcana markers of a name lie in the order zone. */
export const arcana = (t: Scenario, name: string): number =>
  t.me.zone('order').filter((id) => id === token(name)).length;

type Member = [id: string, arcana: string, persona: string, ...then: string[]];
/** The team of each game: who belongs to it, with their Arcana, their persona, and what becomes of that. */
export const TEAMS: { V: string; team: string; members: Member[] }[] = [
  {
    V: P3,
    team: 'SEES',
    members: [
      ['DZ-TBP02/006', 'The Lovers', 'Io', 'Isis'],
      ['DZ-TBP02/007', 'The Magician', 'Hermes', 'Trismegistus'],
      ['DZ-TBP02/008', 'Aeon', 'Palladion', 'Athena'],
      ['DZ-TBP02/029', 'The Star', 'Polydeuces', 'Caesar'],
      ['DZ-TBP02/030', 'The Empress', 'Penthesilea', 'Artemisia'],
      ['DZ-TBP02/031', 'Strength', 'Cerberus'],
      ['DZ-TBP02/032', 'Justice', 'Nemesis', 'Kala-Nemi'],
      ['DZ-TBP02/033', 'The Moon', 'Castor'],
    ],
  },
  {
    V: P4,
    team: 'Investigation Team',
    members: [
      ['DZ-TBP02/012', 'The Magician', 'Jiraiya', 'Takehaya Susano-o'],
      ['DZ-TBP02/013', 'The Chariot', 'Tomoe', 'Haraedo-no-Okami'],
      ['DZ-TBP02/014', 'The High Priestess', 'Konohana Sakuya', 'Sume-Omikami'],
      ['DZ-TBP02/039', 'The Emperor', 'Take-Mikazuchi', 'Takeji Zaiten'],
      ['DZ-TBP02/040', 'The Star', 'Kintoki-Douji', 'Kamui-Moshiri'],
      ['DZ-TBP02/041', 'Fortune', 'Sukuna-Hikona', 'Yamato Sumeragi'],
    ],
  },
  {
    V: P5,
    team: 'The Phantom Thieves of Hearts',
    members: [
      ['DZ-TBP02/018', 'The Chariot', 'Captain Kidd', 'William'],
      ['DZ-TBP02/019', 'The Lovers', 'Carmen', 'Célestine'],
      ['DZ-TBP02/020', 'Justice', 'Robin Hood', 'Hereward'],
      ['DZ-TBP02/048', 'The Magician', 'Zorro', 'Diego'],
      ['DZ-TBP02/049', 'The Emperor', 'Goemon', 'Gorokichi'],
      ['DZ-TBP02/050', 'The High Priestess', 'Johanna', 'Agnes'],
      ['DZ-TBP02/051', 'The Empress', 'Milady', 'Lucy'],
      ['DZ-TBP02/052', 'Faith', 'Cendrillon', 'Ella'],
    ],
  },
];

/** Those who get stronger with the markers of their Arcana, and the protagonist whom they support. */
const SUPPORTERS: [vanguard: string, arcana: string, ids: string[]][] = [
  [P3, 'The Sun', ['DZ-TBP02/009']],
  [P3, 'Death', ['DZ-TBP02/010']],
  [P3, 'The Devil', ['DZ-TBP02/034']],
  [P3, 'The Magician', ['DZ-TBP02/061']],
  [P3, 'Fortune', ['DZ-TBP02/062']],
  [P3, 'Justice', ['DZ-TBP02/063']],
  [P3P, 'Fortune', ['DZ-TBP02/064']],
  [P3P, 'The Chariot', ['DZ-TBP02/091']],
  [P3, 'The Hanged Man', ['DZ-TBP02/092']],
  [P3, 'The Emperor', ['DZ-TBP02/093']],
  [P3, 'The Hierophant', ['DZ-TBP02/094']],
  [P3, 'The Moon', ['DZ-TBP02/095']],
  [P3, 'Strength', ['DZ-TBP02/096']],
  [P3P, 'The Hermit', ['DZ-TBP02/097']],
  [P3, 'The Star', ['DZ-TBP02/098']],
  [P3, 'Temperance', ['DZ-TBP02/099']],
  [P3, 'The Chariot', ['DZ-TBP02/100']],
  [P3, 'The Tower', ['DZ-TBP02/101']],
  [P3, 'The Hermit', ['DZ-TBP02/102']],
  [P4, 'Justice', ['DZ-TBP02/015']],
  [P4, 'Aeon', ['DZ-TBP02/016']],
  [P4, 'The Moon', ['DZ-TBP02/042']],
  [P4, 'The Hermit', ['DZ-TBP02/043']],
  [P4, 'The Jester', ['DZ-TBP02/068']],
  [P4, 'The Devil', ['DZ-TBP02/069']],
  [P4, 'Death', ['DZ-TBP02/070']],
  [P4, 'The Hierophant', ['DZ-TBP02/071']],
  [P4, 'The Empress', ['DZ-TBP02/083']],
  [P4, 'Strength', ['DZ-TBP02/111', 'DZ-TBP02/115']],
  [P4, 'The Sun', ['DZ-TBP02/112', 'DZ-TBP02/116']],
  [P4, 'The Hanged Man', ['DZ-TBP02/113']],
  [P4, 'The Tower', ['DZ-TBP02/114']],
  [P4, 'Temperance', ['DZ-TBP02/117']],
  [P5, 'Death', ['DZ-TBP02/021']],
  [P5, 'The Star', ['DZ-TBP02/022']],
  [P5, 'Temperance', ['DZ-TBP02/053']],
  [P5, 'Strength', ['DZ-TBP02/059']],
  [P5, 'The Hierophant', ['DZ-TBP02/075']],
  [P5, 'Judgement', ['DZ-TBP02/076']],
  [P5, 'The Councillor', ['DZ-TBP02/077']],
  [P5, 'The Moon', ['DZ-TBP02/078']],
  [P5, 'Fortune', ['DZ-TBP02/079']],
  [P5, 'The Hanged Man', ['DZ-TBP02/124']],
  [P5, 'The Devil', ['DZ-TBP02/125']],
  [P5, 'The Tower', ['DZ-TBP02/126']],
  [P5, 'The Sun', ['DZ-TBP02/127']],
];
export const ALLIES = new Map(
  SUPPORTERS.flatMap(([V, name, ids]) => ids.map((id) => [id, { V, name }] as const)),
);
/** The protagonist of one of them, and so many markers of its Arcana. */
export const level = (id: string, n: number): Pick<SideSetup, 'V' | 'order'> => {
  const { V, name } = ALLIES.get(id)!;
  return { V, order: markers(name, n) };
};
/** Calls one of them beside its protagonist with so many markers of its Arcana. */
export const called = (id: string, n: number, me: SideSetup = {}, opp: SideSetup = {}): Scenario =>
  scenario({ me: { ...level(id, n), ...me, hand: [id, ...((me.hand as string[]) ?? [])] }, opp }).call(
    id,
    'FL',
  );
