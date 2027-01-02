/** One entry for every kind of question. Whoever wants to know what can be done with one asks here. */
import type { DecisionKind, DecisionOf } from '#engine';
import { abilityText, type Board } from '../core/board.ts';
import { AT_REST, type Staging } from '../core/layout.ts';
import { battle, guard } from './battle.ts';
import { arrange, cards, choosesOnTable, circle, option, stack, trigger } from './choices.ts';
import { abilitiesOf, isOrder, main } from './main.ts';
import { first, mulligan, ride, stride } from './opening.ts';
import {
  type Ability,
  type Action,
  type Draft,
  type Goal,
  isAbout,
  type Mark,
  type Mode,
  type Move,
  NOTHING,
  type Q,
  type Target,
  type Threat,
} from './types.ts';

const MODES: { [K in DecisionKind]: Mode<K> } = {
  first,
  mulligan,
  ride,
  stride,
  main,
  battle,
  guard,
  cards,
  circle,
  option,
  trigger,
  arrange,
  stack,
};
/** Which mode a question has is plain to see, but not to the compiler. */
const modeOf = <K extends DecisionKind>({ d }: Pick<Q<K>, 'd'>): Mode<K> => MODES[d.kind as K];

/** What the mode of a question has to say about it. Whatever it leaves out does not occur. */
export function modeFor<K extends DecisionKind>(q: Q<K>) {
  const mode = modeOf(q);
  return {
    /** Whether something was meant is a question of its own, and comes first. */
    say: (): string => mode.actions(q).find(({ again }) => again)?.say ?? mode.say(q),
    actions: (): Action[] => mode.actions(q),
    abilities: (): Ability[] => mode.abilities?.(q) ?? [],
    marks: (): ReadonlyMap<number, Mark> => mode.marks?.(q) ?? NO_MARKS,
    goals: (uid: number): Goal[] => mode.goals?.(q, uid) ?? [],
    spots: (): Goal[] => mode.spots?.(q) ?? [],
    tap: (uid: number): Move => mode.tap?.(q, uid) ?? null,
    drop: (uid: number | null, target: Target, tapped: boolean): Move =>
      mode.drop?.(q, uid, target, tapped) ?? null,
    dim: () => mode.dim?.(q) ?? 'none',
    threat: (): Threat | null => mode.threat?.(q) ?? null,
  };
}
const NO_MARKS: ReadonlyMap<number, Mark> = new Map();

export function startDraft<K extends DecisionKind>(d: DecisionOf<K>, board: Board): Draft {
  const q: Q<K> = { d, board, draft: NOTHING };
  return { ...NOTHING, ...modeOf(q).begin?.(q) };
}

/** An ability or order whose text has to be read before anything is pressed. */
export type Reading = Omit<Ability, 'move'>;
/** What there is to read about a question: the ability that asks, or the one that could be used. */
export function readingFor(q: Q): Reading[] {
  const { d, draft, board } = q;
  const { held } = draft;
  switch (d.kind) {
    case 'main': {
      if (held === null || draft.aim !== null) return [];
      const [ability, ...others] = abilitiesOf({ d }, held);
      if (ability) return others.length ? [] : [{ def: ability.def, text: ability.text }];
      const def = d.order.includes(held) ? board.def(held) : undefined;
      return def ? [{ def: def.id, text: null }] : [];
    }
    case 'guard': {
      const def = held === null ? undefined : board.def(held);
      return def ? [{ def: def.id, text: null }] : [];
    }
    case 'option':
    case 'cards':
    case 'circle':
    case 'arrange':
      // A trigger asks without an ability to read, and lies there for everybody to see.
      return d.source && abilityText(d.source) ? [{ def: d.source.def, text: d.source.text }] : [];
    default:
      return [];
  }
}

/** The cards a tray shows large for this question, if it needs one. */
export function trayFor(q: Q): number[] | null {
  if (isAbout(q, 'arrange')) return q.d.cards;
  return isAbout(q, 'cards') && !choosesOnTable(q) ? [...q.d.from, ...q.d.among] : null;
}
/** What there is to choose from is said in words, in a list beside the buttons. */
export const hasList = (q: Q): boolean =>
  modeFor(q).abilities().length > 0 || (q.d.kind === 'option' && !q.d.confirm);

/** How the table arranges itself around a question. */
export function stagingFor(q: Q): Staging {
  const { d, draft, board } = q;
  const inHand = (uid: number): boolean => board.card(uid)?.zone === 'hand';
  const lifted: number[] = [];
  for (const [uid, mark] of modeFor(q).marks()) if (mark.look === 'ready' && !mark.weak) lifted.push(uid);
  const raised = [...draft.cards, ...(draft.held === null ? [] : [draft.held])].filter(inHand);
  const base: Staging = { ...AT_REST, lifted, raised };
  switch (d.kind) {
    case 'mulligan':
      return { ...base, stage: d.hand };
    case 'ride':
      // The next vanguard is always on show; a card from hand joins it once it is chosen.
      return {
        ...base,
        stage: draft.held === null || d.deck.includes(draft.held) ? d.deck : [...d.deck, draft.held],
      };
    case 'stride':
      return { ...base, stage: d.units };
    case 'main': {
      if (draft.held === null) return base;
      // Orders are held up to be read. Text needs room, which the hand makes on a phone.
      const isStaged = isOrder({ d }, draft.held);
      const reads = readingFor(q).length > 0 || hasList(q);
      return {
        ...base,
        stage: isStaged ? [draft.held] : [],
        tucked: reads && (isStaged || !inHand(draft.held)),
      };
    }
    case 'guard':
      return { ...base, guards: board.guards(draft.cards), tall: true };
    case 'trigger':
      return { ...base, slot: d.source?.uid ?? null };
    case 'circle':
      return { ...base, slot: d.card };
    default:
      return { ...base, tucked: d.kind === 'option' || d.kind === 'stack' || trayFor(q) !== null };
  }
}

/**
 * While something is being explained the question steps back, so that nothing competes with what the note points
 * at. Only what would make the table jump once the note is closed stays as it is.
 */
export const stagingDuring = ({ slot, tall }: Staging): Staging => ({ ...AT_REST, slot, tall });
