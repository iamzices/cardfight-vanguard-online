/**
 * Every kind of question has a mode: a few pure functions that say what can be touched, where a card can go,
 * which buttons there are, and what touching something leads to. Components only draw what a mode describes.
 *
 * The table shows, it does not tell: what something means is given as a sign and a number. The same in words
 * (`say`) is only for people who cannot see the table.
 */
import type { Answer, Circle, DecisionKind, DecisionOf, Side } from '#engine';
import type { Board } from '../core/board.ts';

/** What the player has prepared so far. Starts afresh with every question. */
export interface Draft {
  /** Chosen cards, in the order they were chosen. */
  cards: number[];
  /** A card that has been picked up and waits for a place to go. */
  held: number | null;
  /** The unit an attack, a guardian or a critical is meant for. */
  target: number | null;
  /** Attack with the unit behind lending its power. */
  boost: boolean;
  /** Ticked options, by position. */
  picks: number[];
  /** The last drop deserves a second look; this is what it would do, and what else could be done there. */
  fork: Action[] | null;
  /** What was tapped or pressed and deserves that look. Doing the same again confirms it. */
  aim: string | null;
}
export const NOTHING: Draft = {
  cards: [],
  held: null,
  target: null,
  boost: true,
  picks: [],
  fork: null,
  aim: null,
};

/** A place to put a card. Units are addressed by the circle they stand on. */
export type Target = { on: 'circle'; side: Side; circle: Circle } | { on: 'guard' } | { on: 'table' };
export const targetKey = (t: Target): string => (t.on === 'circle' ? `${t.side}:${t.circle}` : t.on);

/** Small pictures that say what something is or does, so that colour never has to carry meaning alone. */
export type Sign =
  | 'check'
  | 'ability'
  | 'boost'
  | 'critical'
  | 'damage'
  | 'drop'
  | 'intercept'
  | 'move'
  | 'order'
  | 'perfect'
  | 'persona'
  | 'power'
  | 'shield'
  | 'stack'
  | 'swap';

export interface Goal {
  at: Target;
  /** What would happen there. `good` and `bad` colour the ring as well. */
  sign?: Sign;
  note?: string;
  tone?: 'good' | 'bad';
  /** The same in words. Which unit or circle it happens to is read out after it. */
  say: string;
}

export interface Mark {
  /** `ready` can be used or chosen, `chosen` has been, `context` takes part without being touchable. */
  look: 'ready' | 'chosen' | 'context';
  sign?: Sign;
  /** Of little use, or of none for the moment. */
  weak?: true;
  /** Power it is about to gain. */
  gain?: number;
  say?: string;
}

/** What touching something leads to: a changed draft, an answer, or nothing. */
export type Move = { draft: Partial<Draft> } | { answer: Answer } | null;

export interface Action {
  /** One or two words. */
  label: string;
  /** What it costs or leads to. */
  note?: { sign: Sign; text: string };
  /** `main` is the one that Enter and Space press, `cancel` takes back what was prepared. */
  look?: 'main' | 'cancel';
  /** The consequence is serious. */
  warn?: boolean;
  /** Most likely of no use, so it does not shine like something that is. */
  weak?: boolean;
  /** The player has asked for advice, and this is it. */
  advised?: boolean;
  /** Something that is switched on or off. */
  pressed?: boolean;
  /** Cannot be pressed yet. */
  off?: boolean;
  /** Takes up what has just been done and asks whether it was meant, which has to be read out like a new question. */
  again?: boolean;
  move: Move;
  /** Read out instead of the label, with which it begins: some people see the button and speak to it. */
  say?: string;
}

/** One of several abilities to choose from. Nothing shorter than its text would tell it from the others. */
export interface Ability {
  /** The card it is printed on, and which of the printed abilities it is. */
  def: string;
  text: number | null;
  move: Move;
}

/** Tells words from a number: they need a line of their own. */
export const isNamed = ({ text }: { text: string }): boolean => /\p{L}{2}/u.test(text);

/** Damage somebody is about to take, shown in the damage zone before it happens. */
export interface Threat {
  side: Side;
  damage: number;
}

/** A question, with the table it is about and what the player has prepared as an answer. */
export interface Q<K extends DecisionKind = DecisionKind> {
  d: DecisionOf<K>;
  draft: Draft;
  board: Board;
}
export const isAbout = <K extends DecisionKind>(q: Q, kind: K): q is Q<K> => q.d.kind === kind;

export interface Mode<K extends DecisionKind = DecisionKind> {
  /** The question in words, for screen readers. */
  say(q: Q<K>): string;
  /** Draft to start with: sensible choices already made. */
  begin?(q: Q<K>): Partial<Draft>;
  marks?(q: Q<K>): Map<number, Mark>;
  /** Where this card could go. A card with goals can be dragged. */
  goals?(q: Q<K>, uid: number): Goal[];
  /** Places that can be tapped without picking up a card first. */
  spots?(q: Q<K>): Goal[];
  tap?(q: Q<K>, uid: number): Move;
  /** `tapped` tells a place that was tapped from one a card was dragged to, which is the surer sign. */
  drop?(q: Q<K>, uid: number | null, target: Target, tapped: boolean): Move;
  actions(q: Q<K>): Action[];
  /** Offered above the buttons, by their texts. */
  abilities?(q: Q<K>): Ability[];
  /** How far everything that does not take part steps back. */
  dim?(q: Q<K>): 'none' | 'soft' | 'strong';
  threat?(q: Q<K>): Threat | null;
}

export const toggled = (list: number[], item: number): number[] =>
  list.includes(item) ? list.filter((x) => x !== item) : [...list, item];

export const PUT_DOWN: Move = { draft: { held: null, target: null, boost: true, fork: null, aim: null } };
export const CANCEL: Action = { label: 'Cancel', look: 'cancel', move: PUT_DOWN };

/** Asks for a second tap before something that cannot be taken back. */
export function twice(draft: Draft, target: Target, [first, ...others]: [Action, ...Action[]]): Move {
  const aim = targetKey(target);
  return draft.aim === aim ? first.move : { draft: { fork: [{ ...first, again: true }, ...others], aim } };
}

/**
 * A button for something that is most likely a slip. The first press only changes what it says; the second, which must
 * be about the same thing, does it.
 */
export const surely = (
  draft: Draft,
  about: string,
  action: Action,
  question: Pick<Action, 'label' | 'note' | 'say'>,
): Action =>
  draft.aim === about
    ? { ...action, ...question, again: true }
    : { ...action, move: { draft: { aim: about } } };

export const circleOf = (board: Board, uid: number): Target | null => {
  const card = board.card(uid);
  return card?.circle ? { on: 'circle', side: card.side, circle: card.circle } : null;
};
export const unitOn = (board: Board, target: Target): number | null =>
  target.on === 'circle' ? board.unitAt(target.side, target.circle) : null;
