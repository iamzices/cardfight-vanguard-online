/** The main phase: calling, stacking, moving, playing orders and using abilities, in any order. */
import { type Circle, REAR_CIRCLES, type RearCircle } from '#engine';
import type { Board } from '../core/board.ts';
import { CIRCLE_NAMES } from '../core/words.ts';
import {
  type Action,
  CANCEL,
  type Goal,
  type Mark,
  type Mode,
  type Move,
  type Q,
  type Target,
  targetKey,
  twice,
} from './types.ts';

type Main = Q<'main'>;

const PUT_BACK: Move = { draft: { held: null, cards: [], fork: null, aim: null } };
const mine = (board: Board, circle: Circle): Target => ({ on: 'circle', side: board.you, circle });

/** The circles a unit could move to, trading places with a unit that is there. */
function waysOf({ d, board }: Main, uid: number): RearCircle[] {
  const card = board.card(uid);
  if (card?.zone !== 'circle' || card.side !== board.you) return [];
  return d.move
    .filter((pair) => pair.some((c) => c === card.circle))
    .flatMap((pair) => pair.filter((c) => c !== card.circle));
}

/** Whether there is a unit to trade places with. Music only makes way. */
function isSwap(board: Board, circle: RearCircle): boolean {
  const resident = board.unitAt(board.you, circle);
  return resident !== null && !board.isMusic(resident);
}

const moveTo = ({ board }: Main, uid: number, to: RearCircle): Move => ({
  answer: { kind: 'main', do: 'move', from: board.card(uid)!.circle as RearCircle, to },
});

export const abilitiesOf = ({ d }: Pick<Main, 'd'>, uid: number) => d.act.filter((a) => a.uid === uid);
const use = ({ uid, key }: Main['d']['act'][number]): Move => ({
  answer: { kind: 'main', do: 'act', uid, key },
});

/** Whether all that can be done with a card is to play it. A unit with [Völundr] can be called as well (17.9.3). */
export const isOrder = ({ d }: Pick<Main, 'd'>, uid: number): boolean =>
  d.order.includes(uid) && !d.call.includes(uid);
const play = (uid: number): Move => ({ answer: { kind: 'main', do: 'order', uid } });

// ── Stacking ─────────────────────────────────────────────────────────────────────────────────────

/**
 * The sets of units this card could be stacked on if it went to this circle. An overDress goes where its unit is.
 * An XoverDress goes anywhere, and first of all to where nobody has to make room for it.
 */
function materials({ d, board }: Main, uid: number, circle: RearCircle): number[][] {
  const stack = d.dress.find((x) => x.uid === uid);
  const resident = board.unitAt(board.you, circle);
  const covers = (units: number[]): boolean => resident !== null && units.includes(resident);
  if (!stack?.anywhere) return stack?.onto.filter(covers) ?? [];
  return stack.onto.toSorted((a, b) => Number(covers(b)) - Number(covers(a)));
}

/** A card has been put somewhere, and `draft.cards` are the units chosen to lie beneath it. */
function stackingOf(q: Main): { uid: number; circle: RearCircle; sets: number[][] } | null {
  const { held, aim, cards } = q.draft;
  const circle = REAR_CIRCLES.find((c) => targetKey(mine(q.board, c)) === aim);
  return held !== null && circle && cards.length
    ? { uid: held, circle, sets: materials(q, held, circle) }
    : null;
}

/** The set most like the chosen one that has this unit in it, or no longer has. */
function exchange(sets: number[][], chosen: number[], uid: number): number[] | null {
  const shared = (set: number[]): number => set.filter((u) => chosen.includes(u)).length;
  const [nearest] = sets
    .filter((set) => set.includes(uid) !== chosen.includes(uid))
    .toSorted((a, b) => shared(b) - shared(a) || a.length - b.length);
  return nearest ?? null;
}

// ── Putting a card on a circle ───────────────────────────────────────────────────────────────────

const namesOf = (board: Board, uids: number[]): string => uids.map((u) => board.name(u)).join(' and ');

function stackAction({ d, board }: Main, uid: number, circle: RearCircle, onto: number[]): Action {
  const label = d.dress.find((x) => x.uid === uid)?.anywhere ? 'XoverDress' : 'overDress';
  return {
    label,
    say: `${label}: place over ${namesOf(board, onto)}`,
    move: { answer: { kind: 'main', do: 'dress', uid, onto, circle } },
  };
}
function callAction({ board }: Main, uid: number, circle: RearCircle): Action {
  const resident = board.unitAt(board.you, circle);
  return {
    label: 'Call',
    ...(resident !== null && {
      note: { sign: 'drop', text: board.name(resident) },
      say: `Call, ${board.isMusic(resident) ? 'replacing' : 'retiring'} ${board.name(resident)}`,
    }),
    move: { answer: { kind: 'main', do: 'call', uid, circle } },
  };
}
/** The unit on a circle that stays beneath a card with [Explosive Growth]. */
function factorFor({ d, board }: Main, uid: number, circle: RearCircle): number[] {
  const resident = board.unitAt(board.you, circle);
  return d.growsFrom?.[uid]?.filter((unit) => unit === resident) ?? [];
}

const armAction = (uid: number): Action => ({
  label: 'Arm',
  say: 'Arm your vanguard with it',
  move: play(uid),
});

const isUsable = (q: Main, uid: number): boolean =>
  q.d.call.includes(uid) ||
  q.d.order.includes(uid) ||
  q.d.dress.some((x) => x.uid === uid) ||
  q.d.act.some((x) => x.uid === uid) ||
  waysOf(q, uid).length > 0;

function goalsFor(q: Main, uid: number): Goal[] {
  const { d, board, draft } = q;
  if (isOrder(q, uid)) return [{ at: { on: 'table' }, sign: 'order', say: 'Play this order' }];
  const ways = waysOf(q, uid);
  if (ways.length)
    return ways.map((circle) => ({
      at: mine(board, circle),
      sign: 'move',
      say: isSwap(board, circle) ? 'Swap' : 'Move here',
    }));
  const stacking = stackingOf(q);
  const calls = (stacking ? [stacking.circle] : REAR_CIRCLES).flatMap((circle): Goal[] => {
    if (board.isLocked(board.you, circle) || !(d.only?.[uid]?.includes(circle) ?? true)) return [];
    const beneath = stacking ? draft.cards : (materials(q, uid, circle)[0] ?? factorFor(q, uid, circle));
    if (!beneath.length && !d.call.includes(uid)) return [];
    const at = mine(board, circle);
    const resident = board.unitAt(board.you, circle);
    const say = beneath.length ? `Place over ${namesOf(board, beneath)}` : 'Call here';
    if (resident !== null && !beneath.includes(resident))
      return [
        {
          at,
          sign: 'drop',
          tone: 'bad',
          say: `${say} and ${board.isMusic(resident) ? 'replace' : 'retire'}`,
        },
      ];
    // Chosen units carry the sign themselves.
    const isMarked = stacking !== null && resident !== null;
    return [{ at, ...(beneath.length > 0 && !isMarked && { sign: 'stack' }), say }];
  });
  return d.order.includes(uid)
    ? [...calls, { at: mine(board, 'V'), sign: 'order', say: armAction(uid).say! }]
    : calls;
}

export const main: Mode<'main'> = {
  say: (q) => {
    const { held } = q.draft;
    if (held === null) return 'Main phase';
    const name = q.board.name(held);
    if (isOrder(q, held)) return `Play ${name}?`;
    if (stackingOf(q)) return `${name}. Choose what it is placed over.`;
    return `${name}. Choose ${abilitiesOf(q, held).length ? 'what to do with it' : 'a circle for it'}.`;
  },
  marks: (q) => {
    const { d, draft } = q;
    const marks = new Map<number, Mark>();
    const stacking = stackingOf(q);
    if (stacking) {
      marks.set(stacking.uid, { look: 'chosen' });
      for (const unit of stacking.sets.flat())
        marks.set(
          unit,
          draft.cards.includes(unit)
            ? { look: 'chosen', sign: 'stack', say: 'will lie beneath' }
            : { look: 'ready', say: 'could lie beneath' },
        );
      return marks;
    }
    for (const uid of [...d.call, ...d.dress.map((x) => x.uid)]) marks.set(uid, { look: 'ready' });
    for (const uid of d.order) marks.set(uid, { look: 'ready', sign: 'order' });
    // One that would come to nothing can be used all the same, but does not ask for it.
    for (const { uid, idle } of d.act)
      if (!idle) marks.set(uid, { look: 'ready', sign: 'ability', say: 'has an ability to use' });
    if (draft.held !== null) marks.set(draft.held, { ...marks.get(draft.held), look: 'chosen' });
    return marks;
  },
  goals: goalsFor,
  tap: (q, uid) => {
    const { held, cards } = q.draft;
    const { sets } = stackingOf(q) ?? { sets: [] };
    if (sets.flat().includes(uid)) return { draft: { cards: exchange(sets, cards, uid) ?? cards } };
    if (held === uid) return PUT_BACK;
    return isUsable(q, uid) ? { draft: { held: uid, cards: [], fork: null, aim: null } } : null;
  },
  drop: (q, uid, target, tapped) => {
    const { d, board, draft } = q;
    if (uid === null) return null;
    if (isOrder(q, uid)) return play(uid);
    if (target.on !== 'circle') return null;
    const { circle } = target;
    const resident = board.unitAt(board.you, circle);
    if (circle === 'V') {
      if (!d.order.includes(uid)) return null;
      // A tap may have meant the vanguard itself, if it has an ability to use.
      const isUnsure = tapped && resident !== null && isUsable(q, resident);
      return isUnsure ? twice(draft, target, [{ ...armAction(uid), look: 'main' }]) : play(uid);
    }
    if (waysOf(q, uid).includes(circle)) return moveTo(q, uid, circle);
    const stacking = stackingOf(q);
    if (stacking && tapped) {
      const other = resident === null ? null : exchange(stacking.sets, draft.cards, resident);
      return other ? { draft: { cards: other } } : stackAction(q, uid, circle, draft.cards).move;
    }
    const sets = materials(q, uid, circle);
    const canCall = d.call.includes(uid);
    const [onto] = sets;
    if (!onto && !canCall) return null;
    // What lies beneath is chosen on the table, from a good start.
    if (onto && (sets.length > 1 || canCall))
      return { draft: { held: uid, cards: onto, fork: null, aim: targetKey(target) } };
    const only = onto ? stackAction(q, uid, circle, onto) : callAction(q, uid, circle);
    const isLost = resident !== null && !(onto ?? factorFor(q, uid, circle)).includes(resident);
    // A tap may have meant the unit that stands there; losing it takes a second one.
    return tapped && isLost ? twice(draft, target, [{ ...only, look: 'main' }]) : only.move;
  },
  actions: (q) => {
    const { d, draft, board } = q;
    const { held, fork, cards } = draft;
    const cancel: Action = { ...CANCEL, move: PUT_BACK };
    if (fork) return [...fork, cancel];
    const stacking = stackingOf(q);
    if (stacking) {
      const { uid, circle, sets } = stacking;
      const stack = stackAction(q, uid, circle, cards);
      return [
        {
          ...stack,
          look: 'main',
          ...(sets.length > 1 && { note: { sign: 'stack', text: String(cards.length) } }),
        },
        ...(d.call.includes(uid) ? [callAction(q, uid, circle)] : []),
        cancel,
      ];
    }
    if (held === null)
      return [
        {
          label: board.hasBattle ? 'Battle' : 'End turn',
          look: 'main',
          move: { answer: { kind: 'main', do: 'end' } },
        },
      ];
    const [ability, ...others] = abilitiesOf(q, held);
    const actions: Action[] = [];
    if (ability && !others.length)
      actions.push({
        label: ability.cost || 'Use',
        say: ability.cost ? `${ability.cost}: use the ability` : 'Use the ability',
        ...(ability.idle && { weak: true }),
        move: use(ability),
      });
    if (d.order.includes(held))
      actions.push(isOrder(q, held) ? { label: 'Play', move: play(held) } : armAction(held));
    for (const circle of waysOf(q, held))
      actions.push({
        label: isSwap(board, circle) ? 'Swap' : 'Move',
        note: { sign: 'move', text: CIRCLE_NAMES[circle] },
        move: moveTo(q, held, circle),
      });
    // Of several abilities none is the usual choice, and neither is moving away instead.
    if (actions[0] && !others.length) actions[0].look = 'main';
    return [...actions, cancel];
  },
  abilities: (q) => {
    const { held, aim } = q.draft;
    const abilities = held === null || aim !== null ? [] : abilitiesOf(q, held);
    return abilities.length > 1
      ? abilities.map((ability) => ({ def: ability.def, text: ability.text, move: use(ability) }))
      : [];
  },
  dim: ({ draft }) => (draft.held === null ? 'none' : 'soft'),
};
