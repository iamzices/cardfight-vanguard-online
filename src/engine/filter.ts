/** Describing cards, and telling whether one of them is meant. */
import { servesAsArms } from './beside.ts';
import type { Game } from './game.ts';
import { circleOf, type Flag, isBlank } from './state.ts';
import { type Circle, isFront, isInName, isOfRace, type OrderKind, type TriggerKind } from './types.ts';

/**
 * Describes cards the way card text does. All conditions must hold.
 *
 * `{ has: 'Overlord', minGrade: 3 }` reads "a grade 3 or greater card with 'Overlord' in its card name".
 */
export interface Filter {
  /** Exact card name, or any of several. */
  name?: string | string[];
  /** Appears in the card name; any of several. */
  has?: string | string[];
  grade?: number | number[];
  minGrade?: number;
  maxGrade?: number;
  /** Any unit card, trigger units included. */
  unit?: boolean;
  /** Normal units only: neither triggers, orders nor tokens. */
  normal?: boolean;
  trigger?: boolean | TriggerKind | TriggerKind[];
  order?: boolean | OrderKind;
  tag?: string;
  race?: string | string[];
  clan?: string | string[];
  /** On a circle with this marker. */
  marked?: string;
  sentinel?: boolean;
  persona?: boolean;
  token?: boolean;
  row?: 'front' | 'back';
  at?: Circle | Circle[];
  /** `true` for [Stand], `false` for [Rest]. */
  stand?: boolean;
  /** Face up or face down. */
  up?: boolean;
  /** Leaves out cards with this restriction or permission. */
  without?: Flag;
  /** Has [Boost]. */
  boost?: boolean;
  /** In the overDress state. */
  dressed?: boolean;
  mark?: string;
  /** Placed on its circle this turn. */
  placedThisTurn?: boolean;
  /** Leave out the card whose ability this is. */
  other?: boolean;
  not?: number | number[];
  where?: (uid: number) => boolean;
}

const list = <T>(value: T | T[]): T[] => (Array.isArray(value) ? value : [value]);

/** What a filter can ask about any card, whether or not it can see what the card is. */
const ALWAYS_KNOWN = new Set(['other', 'not', 'up', 'where']);

const CRIMSON_MOON = 'crimson moon';
/** A printed mark, or one that the card is "also regarded as" having. Only few say so, which saves looking. */
const hasTag = (g: Game, uid: number, tag: string, self: number): boolean => {
  const { tags, text } = g.def(uid);
  if (tags?.includes(tag)) return tag !== 'regalis piece' || !g.has(uid, 'losesRegalis');
  if (tag === 'arms' && servesAsArms(g, uid)) return true;
  if (!text.some((entry) => /regarded as a|you may search or choose this card/.test(entry))) return false;
  return g.values(uid).tags.includes(tag) || (tag === CRIMSON_MOON && isMoonlit(g, uid, self));
};
/** "While this card is revealed by a Crimson Moon card's ability, it is regarded as a Crimson Moon card." */
const isMoonlit = (g: Game, uid: number, self: number): boolean =>
  g.has(uid, 'moonlit') && self > 0 && !!g.def(self).tags?.includes(CRIMSON_MOON);

/** The same for races: a card can have another one than it prints. */
const isOf = (g: Game, uid: number, race: string): boolean => {
  const def = g.def(uid);
  if (isOfRace(def, race)) return true;
  return (
    def.text.some((entry) => entry.includes('as an additional race')) && g.values(uid).races.includes(race)
  );
};

/** What an ability of `self` may take a card's grade for: its own, and for one of its vanguard perhaps another one. */
export function gradesFor(g: Game, uid: number, self: number): number[] {
  const { alsoGrade } = self === g.vanguard(g.card(uid).side) ? g.values(uid) : {};
  return alsoGrade === undefined ? [g.grade(uid)] : [g.grade(uid), alsoGrade];
}

export function matchesFilter(g: Game, uid: number, f: Filter, self: number): boolean {
  const def = g.def(uid);
  const card = g.card(uid);
  if (isBlank(card) && Object.keys(f).some((key) => !ALWAYS_KNOWN.has(key))) return false;
  if (f.other && uid === self) return false;
  if (f.not !== undefined && list(f.not).includes(uid)) return false;
  if (f.name !== undefined && !list(f.name).some((n) => g.names(uid).includes(n))) return false;
  if (f.has !== undefined && !list(f.has).some((part) => g.names(uid).some((n) => isInName(part, n))))
    return false;
  if (f.grade !== undefined || f.minGrade !== undefined || f.maxGrade !== undefined) {
    const fits = (grade: number): boolean =>
      (f.grade === undefined || list(f.grade).includes(grade)) &&
      grade >= (f.minGrade ?? 0) &&
      grade <= (f.maxGrade ?? grade);
    if (!gradesFor(g, uid, self).some(fits)) return false;
  }
  const asArms = servesAsArms(g, uid);
  if (f.unit !== undefined) {
    const onField = (card.zone === 'circle' && g.isUnit(uid)) || card.zone === 'gc';
    const isUnit = (def.kind === 'unit' && !asArms) || onField || g.has(uid, 'foundAsUnit');
    if (isUnit !== f.unit) return false;
  }
  // A few cards have trigger units, or themselves as an order, regarded as normal units.
  const countsAsNormal = g.has(uid, 'countsAsNormal');
  const trigger = countsAsNormal ? undefined : def.trigger;
  const isNormal = countsAsNormal || (def.kind === 'unit' && !asArms && !trigger && !def.token);
  if (f.normal !== undefined && isNormal !== f.normal) return false;
  if (f.trigger !== undefined) {
    if (typeof f.trigger === 'boolean') {
      if (!!trigger !== f.trigger) return false;
    } else if (!trigger || !list(f.trigger).includes(trigger)) return false;
  }
  if (f.order !== undefined) {
    const order =
      def.order ?? (g.card(uid).zone === 'order' && g.has(uid, 'countsAsSetOrder') ? 'set' : null);
    if (typeof f.order === 'boolean' ? (order !== null || asArms) !== f.order : order !== f.order)
      return false;
  }
  if (f.tag !== undefined && !hasTag(g, uid, f.tag, self)) return false;
  if (f.race !== undefined && !list(f.race).some((race) => isOf(g, uid, race))) return false;
  if (f.clan !== undefined) {
    const clan = g.clan(uid);
    if (!clan || !list(f.clan).includes(clan)) return false;
  }
  const circle = circleOf(card);
  if (f.marked !== undefined && !(circle && g.s.players[card.side].markers[circle]?.includes(f.marked)))
    return false;
  if (f.sentinel !== undefined && !!def.sentinel !== f.sentinel) return false;
  if (f.persona !== undefined && !!def.persona !== f.persona) return false;
  if (f.token !== undefined && (!!def.token || g.has(uid, 'countsAsToken')) !== f.token) return false;
  if (f.row !== undefined && (circle === null || isFront(circle) !== (f.row === 'front'))) return false;
  if (f.at !== undefined && (circle === null || !list(f.at).includes(circle))) return false;
  if (f.stand !== undefined && card.rest === f.stand) return false;
  if (f.up !== undefined && card.up !== f.up) return false;
  if (f.without !== undefined && g.has(uid, f.without)) return false;
  if (f.boost !== undefined && g.has(uid, 'boost') !== f.boost) return false;
  if (f.dressed !== undefined && card.under.length > 0 !== f.dressed) return false;
  if (f.mark !== undefined && !card.marks[f.mark]) return false;
  if (f.placedThisTurn !== undefined && (g.arrival(uid) !== null) !== f.placedThisTurn) return false;
  if (f.where && !f.where(uid)) return false;
  return true;
}
