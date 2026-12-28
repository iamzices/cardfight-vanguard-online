/** The two decks of the tutorial, and the order in which their cards come up. */
import type { DeckList, RearCircle } from '#engine';

const JAVELIN = 'D-BT02/104';
export const BLASTER_BLADE = 'D-BT05/005';
export const MAJESTY = 'D-BT05/004';
const GLINTBREATH = 'D-BT05/082';
const BEATER = 'D-BT05/074';
const GEID = 'D-BT03/044';
const ERUNMES = 'D-BT05/032';
const MARRON = 'D-BT05/051';
export const PERFECT_GUARD = 'D-BT01/049';
const CRITICAL = 'D-BT01/102';
const DRAW = 'D-BT01/103';
const FRONT = 'D-BT01/104';
const HEAL = 'D-BT01/105';
export const GENERATOR = 'DZ-TD01/005';

export const LESSON_DECK: DeckList = {
  name: 'Blaster Blade',
  nation: 'keter-sanctuary',
  ride: ['D-BT05/083', JAVELIN, BLASTER_BLADE, MAJESTY, GENERATOR],
  main: {
    [JAVELIN]: 3,
    [BLASTER_BLADE]: 3,
    [MAJESTY]: 3,
    [GLINTBREATH]: 4,
    [BEATER]: 4,
    [GEID]: 4,
    [ERUNMES]: 4,
    [MARRON]: 4,
    'D-BT02/046': 1,
    [PERFECT_GUARD]: 4,
    [CRITICAL]: 4,
    [DRAW]: 4,
    [FRONT]: 4,
    [HEAL]: 4,
  },
};

/** The ready-made deck around the same vanguard, for the first real match. */
export const NEXT_DECK = 'blaster-blade';

const RINO = 'D-SD01/003';
const REIYU = 'D-SD01/002';
const HALBE = 'D-SS05/Re40';
const NEHALEM = 'D-BT02/027';
const BERSERK = 'D-BT02/028';
const HATCHET = 'D-SS12/085';
export const OVERLORD = 'D-BT02/001';
export const THEIR_CRITICAL = 'D-SD01/011';
const THEIR_HEAL = 'D-SD01/014';

export const PARTNER_DECK: DeckList = {
  name: 'Dragonic Overlord',
  nation: 'dragon-empire',
  ride: ['D-SD01/004', HALBE, NEHALEM, OVERLORD, GENERATOR],
  main: {
    [HALBE]: 3,
    [NEHALEM]: 3,
    [OVERLORD]: 3,
    [RINO]: 4,
    [REIYU]: 4,
    [BERSERK]: 4,
    [HATCHET]: 4,
    'D-BT05/002': 4,
    'D-BT01/012': 4,
    'D-BT05/001': 1,
    [THEIR_CRITICAL]: 4,
    'D-SD01/012': 4,
    'D-SD01/013': 4,
    [THEIR_HEAL]: 4,
  },
};

/**
 * Opening hands, the draw of turn 2, and the card for going second. The first ride is paid with a trigger that is
 * no great loss, and whoever is called afterwards is strong enough to hit.
 */
export const OPENING: [string[], string[]] = [
  [DRAW, JAVELIN, ERUNMES, BLASTER_BLADE, BEATER, GEID, MARRON],
  [RINO, BERSERK, HATCHET, THEIR_CRITICAL, THEIR_HEAL, REIYU, HALBE],
];

/** What lies on top of each deck from the main phase of a turn on: drive checks for one, damage for the other. */
export const CHECKS: Record<number, { yours: string[]; theirs: string[] }> = {
  // This trigger also has the shield to stop the attack of the turn after.
  2: { yours: [CRITICAL], theirs: [REIYU, HALBE, HATCHET] },
  3: { yours: [ERUNMES, DRAW, GEID], theirs: [BERSERK] },
  // What the trigger draws is the perfect guard for the turn after.
  4: { yours: [DRAW, PERFECT_GUARD], theirs: [HATCHET, REIYU, HALBE] },
  5: { yours: [GEID, ERUNMES, GLINTBREATH], theirs: [REIYU, THEIR_CRITICAL] },
  6: { yours: [CRITICAL, FRONT], theirs: [HATCHET, REIYU, RINO, HALBE] },
};

/** Whom the opponent calls, and where. */
export const THEIR_CALLS: Record<number, [string, RearCircle][]> = {
  1: [[RINO, 'BC']],
  3: [[BERSERK, 'FL']],
  5: [
    [REIYU, 'FR'],
    [HALBE, 'BR'],
  ],
};
