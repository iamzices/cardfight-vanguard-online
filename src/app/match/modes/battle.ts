/** Attacking and guarding. */
import type { AttackOption } from '#engine';
import { amount, count, signed } from '../../ui/numbers.ts';
import type { Board } from '../core/board.ts';
import {
  clashes,
  consequence,
  guardChoices,
  guardSum,
  isPerfect,
  toggledGuard,
  tooFew,
} from '../core/guard.ts';
import {
  type Action,
  CANCEL,
  circleOf,
  type Goal,
  type Mark,
  type Mode,
  type Move,
  PUT_DOWN,
  type Q,
  surely,
  targetKey,
  unitOn,
} from './types.ts';

// ── Attacking ──────────────────────────────────────────────────────────────────────────────────────

interface Forecast {
  attack: number;
  defence: number;
  /** An attack hits when it is at least as strong as the defence. */
  hits: boolean;
}
export function forecast(board: Board, option: AttackOption, target: number, boost: boolean): Forecast {
  const support = boost && option.booster !== null ? board.power(option.booster) : 0;
  const attack = board.power(option.uid) + support;
  const defence = board.power(target);
  return { attack, defence, hits: attack >= defence };
}

type Battle = Q<'battle'>;
/** Boosting is worth it, unless the unit behind has fallen below zero and would weaken the attack. */
const boostHelps = (board: Board, { booster }: AttackOption): boolean =>
  booster === null || board.power(booster) >= 0;
/** Attackers that would still hit something. */
const couldHit = ({ d, board }: Pick<Battle, 'd' | 'board'>): AttackOption[] =>
  d.attackers.filter((option) =>
    option.targets.some((target) => forecast(board, option, target, boostHelps(board, option)).hits),
  );
export const optionOf = ({ d }: Pick<Battle, 'd'>, uid: number | null): AttackOption | undefined =>
  d.attackers.find((a) => a.uid === uid);

/** The opposing vanguard if it can be attacked, otherwise whatever the attack beats most easily. */
function likelyTarget(board: Board, { targets }: AttackOption): number {
  const vanguard = board.vanguard(board.foe);
  if (vanguard !== null && targets.includes(vanguard)) return vanguard;
  return targets.toSorted((a, b) => board.power(a) - board.power(b))[0]!;
}

export const battle: Mode<'battle'> = {
  say: ({ draft, board }) =>
    draft.held === null
      ? 'Battle phase. Choose a unit to attack with.'
      : `${board.name(draft.held)} attacks. Choose a target.`,
  marks: (q) => {
    const { d, draft } = q;
    const marks = new Map<number, Mark>();
    for (const { uid } of d.attackers) marks.set(uid, { look: 'ready' });
    const option = optionOf(q, draft.held);
    if (!option) return marks;
    if (option.booster !== null)
      marks.set(option.booster, {
        look: draft.boost ? 'chosen' : 'ready',
        sign: 'boost',
        say: draft.boost ? 'boosts' : 'could boost',
      });
    return marks.set(option.uid, { look: 'chosen' });
  },
  goals: (q, uid) => {
    const option = optionOf(q, uid);
    const boost = q.draft.held === uid ? q.draft.boost : !!option && boostHelps(q.board, option);
    return (option?.targets ?? []).flatMap((target): Goal[] => {
      const at = circleOf(q.board, target);
      if (!at || !option) return [];
      const { attack, defence, hits } = forecast(q.board, option, target, boost);
      return [
        {
          at,
          note: attack === defence ? '±0' : signed(attack - defence),
          tone: hits ? 'good' : 'bad',
          say: `Attack with ${amount(attack)}, which ${hits ? 'hits' : 'falls short'}`,
        },
      ];
    });
  },
  tap: (q, uid) => {
    const { draft, board } = q;
    // The unit behind the attacker switches its boost on and off, even if it could attack itself.
    if (draft.held !== null && optionOf(q, draft.held)?.booster === uid)
      return { draft: { boost: !draft.boost } };
    const option = optionOf(q, uid);
    if (!option) return null;
    if (draft.held === uid) return PUT_DOWN;
    const boost = boostHelps(board, option);
    return { draft: { held: uid, target: likelyTarget(board, option), boost, aim: null } };
  },
  drop: (q, uid, at, tapped) => {
    const { draft, board } = q;
    const option = optionOf(q, uid);
    const target = unitOn(board, at);
    if (!option || target === null || !option.targets.includes(target)) return null;
    const boost = option.booster !== null && (draft.held === uid ? draft.boost : boostHelps(board, option));
    // An attack that falls short may be meant, but it is worth a second tap.
    if (tapped && draft.aim !== targetKey(at) && !forecast(board, option, target, boost).hits)
      return { draft: { target, aim: targetKey(at) } };
    return { answer: { kind: 'battle', attacker: option.uid, target, boost } };
  },
  actions: (q) => {
    const { draft, board } = q;
    const option = optionOf(q, draft.held);
    if (!option || draft.target === null) {
      const end: Action = {
        label: 'End turn',
        look: 'main',
        move: { answer: { kind: 'battle', attacker: null } },
      };
      const able = couldHit(q).length;
      if (!able) return [end];
      const note = { sign: 'power', text: `${able} can attack` } as const;
      const say = `End turn? ${count(able, 'unit')} can still attack.`;
      return [surely(draft, 'end', end, { label: 'End turn?', note, say })];
    }
    const { booster, uid } = option;
    const boost = draft.boost && booster !== null;
    const { attack } = forecast(board, option, draft.target, boost);
    const actions: Action[] = [
      {
        label: 'Attack',
        look: 'main',
        note: { sign: 'power', text: amount(attack) },
        say: `Attack ${board.name(draft.target)} with ${amount(attack)}`,
        move: { answer: { kind: 'battle', attacker: uid, target: draft.target, boost } },
      },
    ];
    if (booster !== null)
      actions.push({
        label: 'Boost',
        note: { sign: 'boost', text: signed(board.power(booster)) },
        pressed: boost,
        move: { draft: { boost: !boost } },
      });
    return [...actions, CANCEL];
  },
  dim: ({ draft }) => (draft.held === null ? 'none' : 'soft'),
  threat: (q) => {
    const { draft, board } = q;
    const option = optionOf(q, draft.held);
    if (!option || draft.target === null || draft.target !== board.vanguard(board.foe)) return null;
    const { hits } = forecast(board, option, draft.target, draft.boost);
    return hits ? { side: board.foe, damage: board.critical(option.uid) } : null;
  },
};

// ── Guarding ───────────────────────────────────────────────────────────────────────────────────────

type Guard = Q<'guard'>;
export const guardTarget = ({ d, draft }: Pick<Guard, 'd' | 'draft'>): number =>
  d.targets.some((t) => t.uid === draft.target) ? draft.target! : (d.targets[0]?.uid ?? 0);

/** The attack gets through as things stand, chosen cards included. */
const getsThrough = (q: Guard): boolean => {
  const sum = guardSum(q.d, q.board, q.draft.cards, guardTarget(q));
  return !sum.untouchable && sum.missing > 0;
};

/** What `aim` says once the player has been advised to let the attack through. */
export const ADVISED = 'advised';

/** Calls the chosen cards. If they are not enough, that is worth a second look before they are gone. */
function guardAction(q: Guard, target: number): Action {
  const { d, draft, board } = q;
  const { cards } = draft;
  const { added, missing, untouchable } = guardSum(d, board, cards, target);
  const move: Move = { answer: { kind: 'guard', do: 'guard', cards, target } };
  const few = tooFew(d, board, cards);
  if (few)
    return {
      label: 'Guard',
      look: 'main',
      note: { sign: 'shield', text: `${few.n}/${few.of}` },
      say: `Guard with at least ${count(few.of, 'card')}${d.grades ? ' of different grades' : ''} at once`,
      off: true,
      move,
    };
  if (cards.some((uid) => isPerfect(board, uid, cards)))
    return { label: 'Perfect guard', look: 'main', move };
  const action: Action = {
    label: 'Guard',
    look: 'main',
    note: { sign: 'shield', text: signed(added) },
    say: `Guard with ${amount(added)}`,
    move,
  };
  if (untouchable || !missing) return action;
  const short = missing === Number.POSITIVE_INFINITY ? 'of no use' : `${amount(missing)} short`;
  const weak: Action = { ...action, weak: true, say: `${action.say}, ${short}` };
  return surely(draft, 'short', weak, {
    label: 'Guard anyway?',
    note: { sign: 'shield', text: short },
    say: `Guard anyway? The shield is ${short}.`,
  });
}

export const guard: Mode<'guard'> = {
  say: (q) => {
    const { board } = q;
    const { attack, total } = guardSum(q.d, board, q.draft.cards, guardTarget(q));
    const attacker = board.view.battle?.attacker;
    return `${attacker ? board.name(attacker) : 'An attack'} against ${board.name(guardTarget(q))}: ${amount(attack)} against ${amount(total)}`;
  },
  marks: (q) => {
    const { d, draft, board } = q;
    const marks = new Map<number, Mark>();
    const battle = board.view.battle;
    for (const uid of battle ? [battle.attacker, ...battle.boosters] : [])
      if (board.isOnField(uid)) marks.set(uid, { look: 'context' });
    const several = d.targets.length > 1;
    for (const { uid } of d.targets)
      if (!several) marks.set(uid, { look: 'context' });
      else if (uid !== guardTarget(q)) marks.set(uid, { look: 'ready' });
      else marks.set(uid, { look: 'chosen', sign: 'shield', say: 'is the one to guard' });
    // Those that are there already, and units that go along with a chosen one
    for (const uid of [...board.mine.gc, ...board.theirs.gc, ...board.guards(draft.cards)])
      marks.set(uid, { look: 'context' });
    const offer = (uid: number, sign?: Mark['sign']): void => {
      const look = draft.cards.includes(uid) || draft.held === uid ? 'chosen' : 'ready';
      if (clashes(d, board, draft.cards, uid)) marks.set(uid, { look: 'context', weak: true });
      else if (isPerfect(board, uid, draft.cards))
        marks.set(uid, { look, sign: 'perfect', say: 'stops any attack' });
      else
        marks.set(uid, {
          look,
          sign,
          ...(sign !== 'order' && !board.shield(uid) && { weak: true }),
        });
    };
    for (const uid of guardChoices(d, draft.cards))
      offer(uid, d.hand.includes(uid) ? undefined : 'intercept');
    for (const uid of d.blitz) offer(uid, 'order');
    return marks;
  },
  goals: ({ d, draft, board }, uid) => {
    if (d.blitz.includes(uid)) return [{ at: { on: 'table' }, sign: 'order', say: 'Play this order' }];
    if (!guardChoices(d, draft.cards).includes(uid)) return [];
    if (clashes(d, board, draft.cards, uid)) return [];
    const units = d.targets.length > 1 ? d.targets : [];
    return [
      { at: { on: 'guard' }, sign: 'shield', say: 'Guard' },
      ...units.flatMap(({ uid: target }): Goal[] => {
        const at = circleOf(board, target);
        return at ? [{ at, sign: 'shield', say: 'Guard' }] : [];
      }),
    ];
  },
  tap: ({ d, draft, board }, uid) => {
    if (d.blitz.includes(uid))
      return { draft: { held: draft.held === uid ? null : uid, cards: [], aim: null } };
    if (clashes(d, board, draft.cards, uid)) return null;
    if (guardChoices(d, draft.cards).includes(uid))
      return { draft: { cards: toggledGuard(d, draft.cards, uid), held: null, aim: null } };
    if (d.targets.length > 1 && d.targets.some((t) => t.uid === uid))
      return { draft: { target: uid, aim: null } };
    return null;
  },
  drop: ({ d, draft, board }, uid, at) => {
    if (uid === null) return null;
    if (d.blitz.includes(uid)) return { answer: { kind: 'guard', do: 'blitz', uid } };
    if (clashes(d, board, draft.cards, uid)) return null;
    const cards = draft.cards.includes(uid) ? draft.cards : [...draft.cards, uid];
    const target = at.on === 'circle' ? { target: unitOn(board, at) } : {};
    return { draft: { cards, held: null, aim: null, ...target } };
  },
  actions: (q) => {
    const { d, draft, board } = q;
    if (draft.held !== null)
      return [
        { label: 'Play', look: 'main', move: { answer: { kind: 'guard', do: 'blitz', uid: draft.held } } },
        CANCEL,
      ];
    const target = guardTarget(q);
    if (draft.cards.length) return [guardAction(q, target)];
    const { vanguard, damage, after, limit, loses } = consequence(board, target);
    const through = getsThrough(q);
    const label = board.mine.gc.length ? 'Done' : 'No guard';
    const pass: Action = {
      label,
      look: 'main',
      ...(through && vanguard && { note: { sign: 'damage', text: `${after}/${limit}` } }),
      ...(through && !vanguard && { note: { sign: 'drop', text: board.name(target) } }),
      warn: through && loses,
      advised: draft.aim === ADVISED,
      say: `${label}: ${
        !through
          ? `the attack ${board.mine.gc.length ? 'is stopped' : 'falls short'}`
          : loses
            ? 'you lose the match'
            : vanguard
              ? `take ${damage} damage, ${after} of ${limit}`
              : `${board.name(target)} is retired`
      }`,
      move: { answer: { kind: 'guard', do: 'done' } },
    };
    const canGuard = d.hand.length + d.intercept.length + d.blitz.length > 0;
    return [
      pass.warn && canGuard
        ? surely(draft, 'lose', pass, {
            label: 'Lose the match?',
            say: 'Lose the match? You can still guard.',
          })
        : pass,
    ];
  },
  dim: () => 'soft',
  threat: (q) => {
    const { vanguard, damage } = consequence(q.board, guardTarget(q));
    return vanguard && getsThrough(q) ? { side: q.board.you, damage } : null;
  },
};
