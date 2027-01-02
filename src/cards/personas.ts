/** What the Persona series puts beside its units: the Arcana markers, the personas, and the set orders of its teams. */
import type { CardDef } from '#engine';
import { marker, setOrder, token } from './token.ts';

/** One after the other, with the numbers that are printed on them. */
const numbered = <T>(
  row: string,
  from: number,
  all: T[],
  make: (id: string, each: T) => CardDef,
): CardDef[] => all.map((each, i) => make(`DZ-TBP02/${row}${String(from + i).padStart(2, '0')}`, each));

/** Arcana markers say nothing but their name. */
const arcana = (from: number, ...names: string[]): CardDef[] =>
  numbered('AR', from, names, (id, name) => marker(id, name));

export const ARCANA_MARKERS: CardDef[] = [
  ...arcana(
    1,
    'The Fool',
    'The Magician',
    'The High Priestess',
    'The Empress',
    'The Emperor',
    'The Hierophant',
    'The Lovers',
    'The Chariot',
    'Justice',
    'The Hermit',
    'Fortune',
    'Strength',
    'The Hanged Man',
    'Death',
    'Temperance',
    'The Devil',
    'The Tower',
    'The Star',
    'The Moon',
    'The Sun',
    'Judgement',
    'Aeon',
    'The Jester',
  ),
  ...arcana(45, 'The World', 'Faith', 'The Councillor'),
];

const skill = (name: string, text: string): string => `[Skill] ${name} - ${text}`;

const IF_GRADE_3 = "If your opponent's vanguard is grade 3 or greater,";
/** What most skills do: for this cost, the unit is that much stronger in its battle. */
const gets = (cost: string, stats: string): string =>
  `[COST][${cost}], and this unit gets ${stats} until end of that battle.`;
const getsPower = (cost: string, power: number): string => gets(cost, `[Power] +${power}`);

const HOLDS_ONE =
  "Choose one of your opponent's rear-guards, and until end of your opponent's next turn, that unit cannot intercept, and cannot [Stand] during the stand phase.";
const BATTLES_ALL = "This unit battles all of your opponent's front row units for that battle.";
const NOT_ATTACKED = "one of your opponent's rear-guards that is not being attacked, and retire it.";

/** The skills that more than one persona has. */
const AGI = skill('Agi', getsPower('Energy-Blast 1', 5000));
const AGILAO = skill('Agilao', getsPower('Energy-Blast 2', 10_000));
const ASSAULT_DIVE = skill(
  'Assault Dive',
  'Until end of that battle, this unit gets [Power] +10000, and at the end of that turn, retire this unit.',
);
const BRAVE_BLADE = skill('Brave Blade', getsPower('Soul-Blast 1', 15_000));
const BUFULA = skill('Bufula', `${getsPower('Energy-Blast 2', 5000)} ${HOLDS_ONE}`);
const FATAL_END = skill('Fatal End', getsPower('Soul-Blast 1', 10_000));
const GARULA = skill('Garula', getsPower('Energy-Blast 1', 5000));
const GREATER_GARULA = `${GARULA} ${IF_GRADE_3} this unit also gets [Power] +5000.`;
const GODS_HAND = skill("God's Hand", getsPower('Soul-Blast 1', 15_000));
const HEAT_WAVE = skill('Heat Wave', `${IF_GRADE_3} ${getsPower('Soul-Blast 1', 5000)} ${BATTLES_ALL}`);
const MEGIDOLAON = skill('Megidolaon', gets('Energy-Blast 3', '[Power] +10000/[Critical] +1'));
const TARUNDA = skill(
  'Tarunda',
  "[COST][Energy-Blast 2], choose one of your opponent's units, and its original [Power] becomes 8000 until end of turn.",
);
const TEMPEST_SLASH = skill(
  'Tempest Slash',
  '[COST][Soul-Blast 1], and until end of that battle, when your opponent would call cards from hand to (GC), they must call two or more at the same time.',
);
const ZIONGA = skill('Zionga', `${getsPower('Energy-Blast 2', 5000)} ${HOLDS_ONE}`);
const recarm = (team: string): string =>
  skill(
    'Recarm',
    `[COST][Energy-Blast 2], choose a non-sentinel <${team}> with a different card name from this unit from your drop, and call it to an open (RC).`,
  );

interface Persona {
  name: string;
  text: string[];
}

/** What the unit it belongs to gets, and below it the skills. */
const persona = (name: string, gift: string, skills: string[]): Persona => ({
  name,
  text: [
    `[CONT]:During your turn, the unit with this card as its Persona Gauge gets ${gift}.\n${skills.join('\n')}`,
  ],
});

const USES_SKILLS =
  '"[AUTO]:When this unit attacks, choose a [Skill] from this unit\'s Persona Gauge, and use it."';
const ofProtagonist = (name: string, ...skills: string[]): Persona => persona(name, USES_SKILLS, skills);
const ofTeammate = (name: string, ...skills: string[]): Persona =>
  persona(
    name,
    `${USES_SKILLS}, and if your opponent's vanguard is grade 3 or greater, it also gets [Power] +5000`,
    skills,
  );
/** Those that come beside a first one only add power and one skill. */
const second = (name: string, its: string, power = 10_000): Persona =>
  persona(name, `[Power] +${power}`, [its]);

/** A persona and what becomes of it: P3 calls that awakening, P4 transfiguring, and P5 transforming. */
const turnsInto =
  (keyword: string) =>
  (first: Persona, then: Persona): Persona[] => [
    { ...first, text: [`${keyword}: ${then.name}`, ...first.text] },
    then,
  ];
const awakens = turnsInto('Awaken');
const transfigures = turnsInto('Transfigure');
const transforms = turnsInto('Transform');

const ALL: Persona[] = [
  ofProtagonist('Orpheus (Male)', AGI, TARUNDA),
  ofProtagonist('Orpheus (Female)', AGI, TARUNDA),
  second('Thanatos', skill('Ghastly Wail', `[COST][Energy-Blast 2], choose ${NOT_ATTACKED}`), 5000),
  second('Messiah', skill('Megidolaon', gets('Energy-Blast 2', '[Critical] +1')), 5000),
  ...awakens(
    ofTeammate('Io', GREATER_GARULA, recarm('SEES')),
    second('Isis', skill('Mediarahan', '[COST][Energy-Blast 3], and [Counter-Charge 1].')),
  ),
  ...awakens(ofTeammate('Hermes', AGILAO, ASSAULT_DIVE), second('Trismegistus', BRAVE_BLADE)),
  ...awakens(ofTeammate('Polydeuces', ZIONGA, TARUNDA), second('Caesar', GODS_HAND)),
  ...awakens(
    ofTeammate(
      'Penthesilea',
      BUFULA,
      skill('Spirit Drain', "[Energy-Charge] the same number as your vanguard's grade."),
    ),
    second('Artemisia', skill('Diamond Dust', `${getsPower('Energy-Blast 2', 10_000)} ${HOLDS_ONE}`)),
  ),
  ...awakens(
    ofTeammate('Palladion', skill('Cruel Attack', getsPower('Soul-Blast 1', 10_000)), HEAT_WAVE),
    second('Athena', skill('Akashic Arts', `${getsPower('Soul-Blast 2', 15_000)} ${BATTLES_ALL}`)),
  ),
  ofTeammate(
    'Cerberus',
    skill('Eiga', getsPower('Energy-Blast 1', 5000)),
    skill('Eigaon', `${IF_GRADE_3} ${getsPower('Energy-Blast 3', 15_000)}`),
  ),
  ...awakens(
    ofTeammate('Nemesis', ZIONGA, skill('Kougaon', getsPower('Energy-Blast 2', 10_000))),
    second('Kala-Nemi', skill('Makougaon', getsPower('Energy-Blast 3', 20_000))),
  ),
  ofTeammate('Castor', FATAL_END, HEAT_WAVE),
  ...transfigures(
    ofProtagonist(
      'Izanagi',
      skill('Slash', getsPower('Soul-Blast 1', 5000)),
      skill(
        'Tarukaja',
        '[COST][Energy-Blast 1], choose one of your units, and it gets [Power] +5000 until end of turn.',
      ),
    ),
    second('Izanagi-no-Okami', skill('Ziodyne', `${getsPower('Energy-Blast 2', 10_000)} ${HOLDS_ONE}`)),
  ),
  ...transfigures(
    ofTeammate(
      'Jiraiya',
      GARULA,
      skill(
        'Power Slash',
        `${getsPower('Soul-Blast 1', 5000)} If you persona rode this turn, this unit also gets [Power] +5000.`,
      ),
    ),
    second('Takehaya Susano-o', BRAVE_BLADE),
  ),
  ...transfigures(
    ofTeammate('Tomoe', skill('Skewer', getsPower('Soul-Blast 1', 5000)), HEAT_WAVE),
    second('Haraedo-no-Okami', GODS_HAND),
  ),
  ...transfigures(
    ofTeammate('Konohana Sakuya', AGILAO, recarm('Investigation Team')),
    second('Sume-Omikami', skill('Burning Petals', `${getsPower('Energy-Blast 3', 10_000)} ${BATTLES_ALL}`)),
  ),
  ...transfigures(
    ofTeammate('Take-Mikazuchi', ZIONGA, FATAL_END),
    second('Takeji Zaiten', skill('Primal Force', getsPower('Soul-Blast 1', 15_000))),
  ),
  ...transfigures(
    ofTeammate(
      'Kintoki-Douji',
      BUFULA,
      skill('Traesto', '[COST][Energy-Blast 2], and at the end of that turn, return this unit to hand.'),
    ),
    second(
      'Kamui-Moshiri',
      skill(
        'Kamui Miracle',
        '[COST][Energy-Blast 2], and reveal the top card of your deck. If a normal unit was revealed, this unit gets [Power] +10000 until end of that battle. If a trigger card was revealed, this unit gets [Power] +5000 until end of that battle. Shuffle the deck.',
      ),
    ),
  ),
  ...transfigures(
    ofTeammate(
      'Sukuna-Hikona',
      TEMPEST_SLASH,
      skill('Megidola', `${IF_GRADE_3} ${getsPower('Energy-Blast 1', 5000)}`),
    ),
    second('Yamato Sumeragi', MEGIDOLAON),
  ),
  ...transforms(
    ofProtagonist(
      'Arsène',
      skill('Eiha', getsPower('Energy-Blast 1', 5000)),
      skill(
        'Adverse Resolve',
        '[COST][Soul-Blast 1], choose a <Critical> from your drop, and return it to the deck and shuffle it.',
      ),
    ),
    second(
      'Raoul',
      skill(
        'Concentrate',
        "[COST][Energy-Blast 2], and this unit's original [Power] becomes 28000 until end of that battle.",
      ),
    ),
  ),
  ...transforms(ofTeammate('Captain Kidd', ZIONGA, ASSAULT_DIVE), second('William', GODS_HAND)),
  ...transforms(
    ofTeammate('Carmen', AGILAO, TARUNDA),
    second('Célestine', skill('Blazing Hell', `${getsPower('Energy-Blast 3', 10_000)} ${BATTLES_ALL}`)),
  ),
  ...transforms(
    ofTeammate('Zorro', GREATER_GARULA, recarm('The Phantom Thieves of Hearts')),
    second('Diego', skill('Miracle Rush', `${getsPower('Soul-Blast 1', 5000)} ${BATTLES_ALL}`)),
  ),
  ...transforms(ofTeammate('Goemon', BUFULA, TEMPEST_SLASH), second('Gorokichi', BRAVE_BLADE)),
  ...transforms(
    ofTeammate(
      'Johanna',
      skill(
        'Freila',
        `${getsPower('Energy-Blast 2', 10_000)} Choose one of your opponent's rear-guards that was chosen by your Persona Gauge's ability this turn, and retire that unit.`,
      ),
      skill(
        'Vajra Blast',
        "Choose one of your opponent's other rear-guards in the same column as the unit being attacked, and this unit also battles that chosen unit for that battle. At the end of that turn, retire this unit.",
      ),
    ),
    second(
      'Agnes',
      skill(
        'Checkmate',
        "[COST][Energy-Blast 3], and all of your opponent's rear-guards get [Power] -5000/[Shield] -5000 until end of turn.",
      ),
    ),
  ),
  ...transforms(
    ofTeammate(
      'Milady',
      skill(
        'Psio',
        `${getsPower('Energy-Blast 1', 5000)} If the [Power] of the unit being attacked was increased or decreased by your card's ability this turn, this unit also gets [Power] +10000.`,
      ),
      skill('One-shot Kill', `${getsPower('Soul-Blast 2', 10_000)} Choose ${NOT_ATTACKED}`),
    ),
    second(
      'Lucy',
      skill(
        'Life Wall',
        '[COST][Energy-Blast 3], and all of your rear-guards get "[CONT](RC):When this unit would leave a (RC) by your opponent\'s card effects, this unit stays on the (RC), and this ability is lost." until end of your opponent\'s next turn.',
      ),
    ),
  ),
  ...transforms(
    ofTeammate(
      'Robin Hood',
      skill('Megidola', getsPower('Energy-Blast 1', 5000)),
      skill(
        'Hamaon',
        `If your vanguard is grade 3 or greater, ${getsPower('Energy-Blast 3', 5000)} Choose one of your opponent's grade 1 or less rear-guards, and retire it.`,
      ),
    ),
    second('Hereward', MEGIDOLAON),
  ),
  ...transforms(
    ofTeammate(
      'Cendrillon',
      skill('Kougaon', `${IF_GRADE_3} ${getsPower('Energy-Blast 2', 10_000)}`),
      skill('Sword Dance', `${IF_GRADE_3} ${getsPower('Soul-Blast 1', 10_000)}`),
    ),
    second(
      'Ella',
      skill(
        'Masquerade',
        '[COST][Soul-Blast 1], until end of that battle, this unit gets [Power] +10000, and if it is attacking a rear-guard, at the end of that battle, [Stand] this unit.',
      ),
    ),
  ),
];

/** They are only ever in the gauge zone, each with the unit it belongs to. */
const PERSONAS = numbered('T', 1, ALL, (id, { name, text }) =>
  token(id, name, { kind: 'gauge', power: 0, critical: 0, race: 'Persona', text }),
);

/** The set order of a team, which puts the markers. What becomes of the personas differs. */
const team = (
  id: string,
  name: string,
  game: string,
  bond: string,
  navigator: string,
  ...own: string[]
): CardDef =>
  setOrder(
    id,
    name,
    '[CONT]Order Zone:You can put up to three Arcana markers with the same card name in your order zone.',
    `[AUTO]Order Zone:When your <${game}> with "Protagonist" in its card name is placed on (VC), your unit with <${game}> and <${bond}> is placed on (RC), or your unit with "${navigator}" in its card name is put on (GC), put an Arcana marker that corresponds to that unit's Arcana in your order zone.`,
    ...own,
  );
const turnsAll = (game: string, verb: string, done: string): string =>
  `[AUTO]Order Zone:At the beginning of your turn, or when your Arcana marker is put, or when your Persona Gauge is put, if your opponent's vanguard is grade 3 or greater, ${verb} all of your <${game}> units' Persona Gauges that can ${verb}. (Put the corresponding ${done} persona token in the same unit's Persona Gauge)`;
const TEAMS = [
  team(
    'DZ-TBP02/T51',
    'SEES',
    'P3',
    'Social Link',
    'Fuuka Yamagishi',
    "[ACT]Order Zone[1/turn]:If your and your opponent's vanguards are grade 3 or greater, choose one of your <P3> rear-guards with one Persona Gauge, [COST][bind a card with the same card name as that unit from soul or drop], and awaken that unit's Persona Gauge. (Put the corresponding awakened persona token in the same unit's Persona Gauge)",
    "[AUTO]Order Zone:When your Persona Gauge is put, if a card with the same card name as that gauge was awakened by this card's ability this fight, awaken that Persona Gauge.",
  ),
  team(
    'DZ-TBP02/T52',
    'Investigation Team',
    'P4',
    'Social Link',
    'Rise Kujikawa',
    turnsAll('P4', 'transfigure', 'transfigured'),
  ),
  team(
    'DZ-TBP02/T53',
    'The Phantom Thieves of Hearts',
    'P5',
    'Confidant',
    'Futaba Sakura',
    turnsAll('P5', 'transform', 'transformed'),
  ),
];

export const PERSONA_TOKENS: CardDef[] = [...PERSONAS, ...TEAMS];
