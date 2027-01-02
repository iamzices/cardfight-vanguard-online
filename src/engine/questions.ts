/**
 * Everything a player can be asked, and the shape of each answer.
 *
 * A `Decision` is plain data that travels to the interface, the computer opponent or over the network.
 * Every decision lists exactly what is allowed, so none of those need to know the rules.
 */
import type { RearCircle, Side, TriggerKind, Zone } from './types.ts';

/** What picking a card will do to it, from the chooser's point of view. Guides hints and the computer. */
export type Intent =
  | 'help' // it becomes stronger or gains something
  | 'harm' // something bad happens to it, usually to an opponent's card
  | 'lose' // the chooser gives it up
  | 'gain' // the chooser obtains it
  | 'call' // it will be called to a circle
  | 'arrange'; // only its position or order changes

/**
 * What becomes of the cards that are picked, in the words on the button. An ability can ask several times in a row, and
 * its text does not say how far it has got. "Choose" is for what has no short word, or where it depends on the card.
 */
export type Verb =
  | 'Choose'
  | 'Take'
  | 'Keep'
  | 'Call'
  | 'Ride'
  | 'Play'
  | 'Scout'
  | 'Check'
  | 'Train'
  | 'Reveal'
  | 'Return'
  | 'Arm'
  | 'Attach'
  | 'Detach'
  | 'Discard'
  | 'Retire'
  | 'Bind'
  | 'Lock'
  | 'Unlock'
  | 'Turn up'
  | 'Remove'
  | 'Imprison'
  | 'Rest'
  | 'Stand'
  | 'Move'
  | 'Attack'
  | 'Swap'
  | 'Boost'
  | 'Guard'
  | 'Protect'
  | 'Heal'
  | 'Operate'
  | 'Activate'
  | 'Alchemagic'
  | 'Soul-Blast'
  | 'Pay'
  | 'To gauge'
  | 'To Buddy Soul'
  | 'To soul'
  | 'To drop'
  | 'To order zone'
  | 'To memory'
  | 'To damage zone'
  | 'To the top'
  | 'To the bottom';

/** The card whose ability is asking, so the interface can show it. */
export interface Source {
  uid: number;
  def: string;
  /**
   * Which of the card's printed abilities asks, counted from 1 and without notes. `null` if it is none in particular.
   */
  text: number | null;
}

/**
 * What paying a cost takes, in numbers, for whoever has to weigh it up. Only the usual things are counted, and what is
 * not needed is left out. The words on the button say the rest.
 */
export interface Price {
  /** Damage that is turned over, cards given up from the soul and from hand, and other rear-guards. */
  counter?: number;
  fromSoul?: number;
  fromHand?: number;
  rears?: number;
  energy?: number;
  gauge?: number;
  /** Cards that go to the damage zone. */
  damage?: number;
  /** 1 if the card that asks is given up itself, or if it is rested. */
  itself?: number;
  rested?: number;
  /** Anything else, which is no loss: cards that are only shown, or go where they are of use. */
  others?: number;
}

/** What an option stands for, where that is a card that would be put somewhere, or a [Skill] that is printed on one. */
export interface Offer {
  def: string;
  /** The name of the [Skill], and what it costs, for every way to pay it. */
  key?: string;
  prices?: Price[];
  /** Nothing would come of it now, as far as its text tells. */
  idle?: true;
}

export interface MainOptions {
  /** Hand cards that can be called, each to any rear-guard circle. */
  call: number[];
  /** For cards that cannot be called to every circle: where they can. */
  only?: Record<number, RearCircle[]>;
  /** The units that stay beneath each of these cards if it is called onto them, instead of retiring. */
  growsFrom?: Record<number, number[]>;
  /** Columns whose units may trade places: `[back, front]`. */
  move: [RearCircle, RearCircle][];
  act: {
    uid: number;
    key: string;
    text: number | null;
    /** Card the ability is printed on, which differs from the unit's own for granted abilities. */
    def: string;
    /** What it costs in words, or an empty string, and in numbers for every way to pay it. */
    cost: string;
    prices: Price[];
    /** Nothing would come of it now, as far as its text tells. */
    idle?: true;
  }[];
  order: number[];
  /**
   * Hand cards that may be stacked on particular units. An overDress goes where that unit is; with `anywhere`
   * (XoverDress) any rear-guard circle will do, and a unit there that is not part of the stack is retired.
   */
  dress: { uid: number; onto: number[][]; anywhere: boolean }[];
}

export interface AttackOption {
  uid: number;
  targets: number[];
  /** The unit that could boost, if any. Where there are several, they are asked about afterwards. */
  booster: number | null;
}

export interface GuardOptions {
  /** Hand cards that can be put on the guardian circle. */
  hand: number[];
  intercept: number[];
  /** Units that can only come along with one of those that intercept, by the one that they come with. */
  company: Record<number, number[]>;
  blitz: number[];
  /** Must call at least this many cards at once. */
  atLeast: number;
  /** Set if cards without Sentinel can only be called from hand with this many different grades at once. */
  grades?: number;
  /** Attack power each target faces and what it has to beat it, updated after every guardian. */
  targets: { uid: number; attack: number; defence: number; cannotBeHit: boolean }[];
}

type DecisionBody =
  /** Who goes first? */
  | { kind: 'first' }
  | { kind: 'mulligan'; hand: number[] }
  | {
      kind: 'ride';
      /** From the ride deck, at the cost of a discard, unless there is nothing to choose from for that. */
      deck: number[];
      discard: number[];
      /** The one of these that is easiest to do without, if there is something to discard for. */
      suggest: number[];
      hand: number[];
      /** Those from hand that would be a persona ride. */
      persona: number[];
      /** What a ride from the ride deck without a discard costs. */
      instead?: string;
    }
  /** The stride step: which G unit to place on the vanguard, one of each. The cost is asked for afterwards. */
  | { kind: 'stride'; units: number[] }
  | ({ kind: 'main' } & MainOptions)
  | { kind: 'battle'; attackers: AttackOption[] }
  | ({ kind: 'guard' } & GuardOptions)
  | {
      kind: 'cards';
      prompt: string;
      intent: Intent;
      verb: Verb;
      /** Cards that may be picked. */
      from: number[];
      /** Other cards on show for context, such as the rest of the cards looked at. */
      among: number[];
      min: number;
      max: number;
      /** A sensible selection offered up front, so paying costs takes one tap. */
      suggest: number[];
      /** Pairs of them that cannot both be picked, as where names or grades have to differ. */
      apart?: [number, number][];
      /** What each of them counts for, where that is not simply one, and what they have to come to, or to exceed. */
      worth?: { of: Record<number, number>; need: number; more?: true };
      /** The effect grows with every card picked. */
      each?: true;
      /** They are the price of something, and not what it does. */
      paying?: true;
    }
  | {
      kind: 'circle';
      prompt: string;
      /** The card being called, if any. */
      card: number | null;
      /** Whose circles. */
      of: Side;
      circles: RearCircle[];
      /** The units there that stay beneath the card instead of retiring. */
      growsFrom?: number[];
    }
  | {
      kind: 'option';
      /** `null` where the ability itself is the question, and its text and the options say it all. */
      prompt: string | null;
      options: string[];
      min: number;
      max: number;
      /** For yes/no questions. */
      confirm?: true;
      /** Nothing would come of a yes, unless what is paid is good for something. */
      idle?: true;
      /** The unit that is on the field afterwards if the answer is yes, and only then. */
      unit?: number;
      /** What a yes pays, in words, such as "Counter-Blast 1, Discard a card". */
      cost?: string;
      /** The same in numbers, for every way to pay it. If this is no yes/no question, the options are those ways. */
      prices?: Price[];
      /** The effect grows with what is paid, from one way to the next. */
      each?: true;
      /** What each of the options stands for, where its words alone would not tell. */
      offers?: Offer[];
      /** The zones that each of the options searches. */
      searches?: (readonly Zone[])[];
    }
  | {
      kind: 'trigger';
      trigger: TriggerKind;
      power: number;
      units: number[];
      /** Also hand out +1 critical. */
      critical: boolean;
    }
  | { kind: 'arrange'; prompt: string; cards: number[] }
  | { kind: 'stack'; items: { uid: number; def: string; text: number | null }[] };

export type DecisionKind = DecisionBody['kind'];
export type Decision = DecisionBody & { id: number; side: Side; source: Source | null };
type ByKind = { [D in Decision as D['kind']]: D };
export type DecisionOf<K extends DecisionKind = DecisionKind> = ByKind[K];

export type Answer =
  /** `first` if it is whoever answers. */
  | { kind: 'first'; first: boolean }
  | { kind: 'mulligan'; cards: number[] }
  | { kind: 'ride'; uid: number | null; discard?: number }
  | { kind: 'stride'; uid: number | null }
  | { kind: 'main'; do: 'call'; uid: number; circle: RearCircle }
  | { kind: 'main'; do: 'move'; from: RearCircle; to: RearCircle }
  | { kind: 'main'; do: 'act'; uid: number; key: string }
  | { kind: 'main'; do: 'order'; uid: number }
  | { kind: 'main'; do: 'dress'; uid: number; onto: number[]; circle: RearCircle }
  | { kind: 'main'; do: 'end' }
  | { kind: 'battle'; attacker: number | null; target?: number; boost?: boolean }
  | { kind: 'guard'; do: 'guard'; cards: number[]; target?: number }
  | { kind: 'guard'; do: 'blitz'; uid: number }
  | { kind: 'guard'; do: 'done' }
  | { kind: 'cards'; cards: number[] }
  | { kind: 'circle'; circle: RearCircle }
  | { kind: 'option'; picks: number[] }
  | { kind: 'trigger'; power: number; critical?: number }
  | { kind: 'arrange'; cards: number[] }
  | { kind: 'stack'; pick: number };

export type AnswerOf<K extends DecisionKind> = Extract<Answer, { kind: K }>;

/** What rules code yields: the question, and a check that rejects illegal answers with a reason. */
export interface Question<K extends DecisionKind = DecisionKind> {
  side: Side;
  body: Extract<DecisionBody, { kind: K }>;
  source: Source | null;
  check: (answer: AnswerOf<K>) => string | null;
}

/**
 * Rules code that may pause to ask something. It yields every question that is open at the same moment;
 * that is more than one only when both players act at once, as with opening hands.
 */
export type Flow<T = void> = Generator<Question[], T, Answer[]>;

export function* ask<K extends DecisionKind>(question: Question<K>): Flow<AnswerOf<K>> {
  const [answer] = yield [question as unknown as Question];
  return answer as AnswerOf<K>;
}

/** A question answered with yes, the first of its two options, or no. True for yes. */
export function* agree(
  { side, source }: Pick<Question, 'side' | 'source'>,
  body: Omit<Question<'option'>['body'], 'kind' | 'options' | 'min' | 'max' | 'confirm'> & {
    options: [yes: string, no: string];
  },
): Flow<boolean> {
  const { picks } = yield* ask<'option'>({
    side,
    source,
    body: { kind: 'option', ...body, min: 1, max: 1, confirm: true },
    check: ({ picks: p }) => (p.length === 1 && (p[0] === 0 || p[0] === 1) ? null : 'Answer yes or no.'),
  });
  return picks[0] === 0;
}

/** Which one of these cards to give up, where the rules let a player choose and it makes a difference. */
export function* chooseLoss(
  { side, source }: Pick<Question, 'side' | 'source'>,
  from: number[],
  words: { prompt: string; verb: Verb },
  suggested: number,
): Flow<number> {
  const { cards } = yield* ask<'cards'>({
    side,
    source,
    body: { kind: 'cards', ...words, intent: 'lose', from, among: [], min: 1, max: 1, suggest: [suggested] },
    check: ({ cards: c }) =>
      c.length === 1 && from.includes(c[0]!) ? null : 'Choose one of the cards shown.',
  });
  return cards[0]!;
}

export function* askBoth<K extends DecisionKind>(
  a: Question<K>,
  b: Question<K>,
): Flow<[AnswerOf<K>, AnswerOf<K>]> {
  return (yield [a as unknown as Question, b as unknown as Question]) as [AnswerOf<K>, AnswerOf<K>];
}
