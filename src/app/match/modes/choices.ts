/** Questions that abilities and triggers ask. */
import type { DecisionOf, Verb } from '#engine';
import { canGuard } from '#engine/types.ts';
import { amount, count, signed } from '../../ui/numbers.ts';
import type { Board } from '../core/board.ts';
import { TRIGGER_NAMES } from '../core/words.ts';
import {
  CANCEL,
  circleOf,
  type Goal,
  type Mark,
  type Mode,
  type Move,
  PUT_DOWN,
  type Q,
  type Sign,
  type Target,
  toggled,
  twice,
  unitOn,
} from './types.ts';

/** Units whose abilities ask. They stay in the light, so that it is clear whose doing this is, and which copy it is. */
const asking = (board: Board, uids: (number | undefined)[]): [number, Mark][] =>
  uids.flatMap((uid): [number, Mark][] =>
    uid !== undefined && board.isOnField(uid)
      ? [[uid, { look: 'context', sign: 'ability', say: 'its ability is asking' }]]
      : [],
  );

// ── Choosing cards ─────────────────────────────────────────────────────────────────────────────────

type Cards = Q<'cards'>;

/** In plain sight on the table, or in your own hand. */
const inSight = (board: Board, uid: number): boolean => {
  const card = board.card(uid);
  return (
    card !== undefined &&
    (card.zone === 'circle' || card.zone === 'gc' || (card.zone === 'hand' && card.side === board.you))
  );
};
/** Cards are chosen where they lie if all of them are in sight, and from a tray that shows them large if not. */
export const choosesOnTable = ({ d, board }: Pick<Cards, 'd' | 'board'>): boolean =>
  d.from.length > 0 && [...d.from, ...d.among].every((uid) => inSight(board, uid));

/** Does not go together with what is already chosen, as in "with different names" or "one … and one …". */
const clashes = ({ d, draft }: Cards, uid: number): boolean =>
  !draft.cards.includes(uid) &&
  (d.apart ?? []).some((pair) => pair.includes(uid) && pair.some((u) => draft.cards.includes(u)));
/** How far the choice has got. Some cards count for more than one when they pay a cost. */
function progress({ d, draft }: Pick<Cards, 'd' | 'draft'>): { n: number; of: number; enough: boolean } {
  const n = draft.cards.length;
  if (!d.worth) return { n, of: d.max, enough: n >= d.min };
  const { of, need } = d.worth;
  const worth = draft.cards.reduce((sum, u) => sum + of[u]!, 0);
  return { n: Math.min(worth, need), of: need, enough: worth >= need };
}
const isFull = (q: Pick<Cards, 'd' | 'draft'>): boolean => {
  const { n, of } = progress(q);
  return q.d.max > 1 && ((n >= of && !q.d.worth?.more) || q.draft.cards.length >= q.d.max);
};

/** What leads to the drop zone. */
const LOST: ReadonlySet<Verb> = new Set(['Discard', 'Retire', 'Soul-Blast', 'To drop']);
const signFor = ({ verb }: Cards['d']): Sign => (LOST.has(verb) ? 'drop' : 'check');
/** "Choose a card, and call it" also allows orders, but those end up in the drop zone (4.4.3) unless they can guard. */
function isStray({ d, board }: Pick<Cards, 'd' | 'board'>, uid: number): boolean {
  const def = board.def(uid);
  return d.intent === 'call' && def?.kind === 'order' && !(d.verb === 'Guard' && canGuard(def));
}
const STRAY = { sign: 'drop', say: 'goes to the drop zone instead' } as const;

/** Help in the middle of an attack is most likely meant for the unit that is attacked. */
export function attacked({ d, board }: Pick<Cards, 'd' | 'board'>): number[] {
  if (d.intent !== 'help' || d.min !== 1 || d.max !== 1) return [];
  const targets = board.view.battle?.targets.filter(({ uid }) => d.from.includes(uid)) ?? [];
  return targets.length === 1 ? [targets[0]!.uid] : [];
}

export const cards: Mode<'cards'> = {
  say: ({ d }) => d.prompt,
  begin: ({ d, board }) => ({
    cards: d.suggest.length ? d.suggest.slice(0, d.max) : attacked({ d, board }),
  }),
  marks: (q) => {
    const { d, draft, board } = q;
    const marks = new Map<number, Mark>(asking(board, [d.source?.uid]));
    for (const uid of d.among) marks.set(uid, { look: 'context' });
    for (const uid of d.from)
      if (draft.cards.includes(uid))
        marks.set(uid, { look: 'chosen', sign: signFor(d), ...(isStray(q, uid) && STRAY) });
      // What can no longer be added steps back until something is taken out again, but can still be read.
      else if (isFull(q) || clashes(q, uid)) marks.set(uid, { look: 'context', weak: true });
      else marks.set(uid, { look: 'ready', ...(isStray(q, uid) && { ...STRAY, weak: true }) });
    return marks;
  },
  // Throwing a hand card onto the table chooses it, which is how one discards.
  goals: ({ d, board }, uid) =>
    d.from.includes(uid) && board.card(uid)?.zone === 'hand'
      ? [{ at: { on: 'table' }, sign: signFor(d), say: d.verb }]
      : [],
  tap: (q, uid) => {
    const { d, draft } = q;
    if (!d.from.includes(uid)) return null;
    if (d.max === 1)
      // Tapping the chosen card again confirms it.
      return draft.cards.includes(uid)
        ? { answer: { kind: 'cards', cards: [uid] } }
        : { draft: { cards: [uid] } };
    if (!draft.cards.includes(uid) && (isFull(q) || clashes(q, uid))) return null;
    return { draft: { cards: toggled(draft.cards, uid) } };
  },
  drop: (q, uid) => {
    const { d, draft } = q;
    if (uid === null || !d.from.includes(uid)) return null;
    const chosen = d.max === 1 ? [uid] : draft.cards.includes(uid) ? draft.cards : [...draft.cards, uid];
    if (chosen.length > d.max || clashes(q, uid)) return null;
    const { n, of } = progress({ d, draft: { ...draft, cards: chosen } });
    return n === of ? { answer: { kind: 'cards', cards: chosen } } : { draft: { cards: chosen } };
  },
  actions: ({ d, draft }) => {
    const { n, of, enough } = progress({ d, draft });
    const answer = (chosen: number[]): Move => ({ answer: { kind: 'cards', cards: chosen } });
    if (d.max === 0) return [{ label: 'OK', look: 'main', move: answer([]) }];
    // Doing without has a button for as long as a tap does not undo the choice. It is never the main one, or somebody
    // used to pressing that would give away what the ability offers.
    const none = d.min === 0 && (n === 0 || d.max === 1);
    return [
      {
        label: d.verb,
        ...((d.max > 1 || n === 0) && { note: { sign: signFor(d), text: `${n}/${of}` } }),
        look: 'main',
        say: `${d.verb} ${count(draft.cards.length, 'card')}`,
        off: !enough || n === 0,
        move: answer(draft.cards),
      },
      ...(none ? [{ label: 'None', move: answer([]) }] : []),
    ];
  },
  dim: (q) => (choosesOnTable(q) ? 'strong' : 'none'),
};

// ── Choosing a circle ──────────────────────────────────────────────────────────────────────────────

const circleGoals = ({ d, board }: Q<'circle'>): Goal[] =>
  d.circles.map((circle) => {
    const at: Target = { on: 'circle', side: d.of, circle };
    const resident = board.unitAt(d.of, circle);
    if (d.card === null || resident === null || resident === d.card) return { at, say: d.prompt };
    if (d.growsFrom?.includes(resident))
      return { at, sign: 'stack', say: `Place over ${board.name(resident)}` };
    return {
      at,
      sign: 'drop',
      tone: 'bad',
      say: `Call here and ${board.isMusic(resident) ? 'replace' : 'retire'}`,
    };
  });

export const circle: Mode<'circle'> = {
  say: ({ d }) => d.prompt,
  marks: ({ d, board }) => {
    const marks = new Map(asking(board, [d.source?.uid]));
    return d.card === null ? marks : marks.set(d.card, { look: 'ready' });
  },
  goals: (q, uid) => (uid === q.d.card ? circleGoals(q) : []),
  spots: circleGoals,
  drop: ({ d, draft, board }, _, at, tapped) => {
    if (at.on !== 'circle' || at.side !== d.of || at.circle === 'V' || !d.circles.includes(at.circle))
      return null;
    const move: Move = { answer: { kind: 'circle', circle: at.circle } };
    const resident = board.unitAt(d.of, at.circle);
    if (!tapped || d.card === null || resident === null || d.growsFrom?.includes(resident)) return move;
    return twice(draft, at, [
      {
        label: 'Call',
        look: 'main',
        note: { sign: 'drop', text: board.name(resident) },
        say: `Call, ${board.isMusic(resident) ? 'replacing' : 'retiring'} ${board.name(resident)}`,
        move,
      },
    ]);
  },
  actions: ({ draft }) => draft.fork ?? [],
  dim: () => 'soft',
};

// ── Triggers ───────────────────────────────────────────────────────────────────────────────────────

/** The critical is given first and the power after it, as the card says. They may go to different units. */
const givesCritical = ({ d, draft }: Q<'trigger'>): boolean => d.critical && draft.target === null;

const triggerGoals = (q: Q<'trigger'>): Goal[] =>
  q.d.units.flatMap((uid): Goal[] => {
    const at = circleOf(q.board, uid);
    if (!at) return [];
    return givesCritical(q)
      ? [{ at, sign: 'critical', note: '+1', tone: 'good', say: 'Give the critical' }]
      : [{ at, note: signed(q.d.power), tone: 'good', say: 'Give the power' }];
  });

function giveTo(q: Q<'trigger'>, uid: number): Move {
  const { d, draft } = q;
  // Abilities can leave nothing of the power.
  if (givesCritical(q) && d.power) return { draft: { target: uid } };
  return { answer: { kind: 'trigger', power: uid, ...(d.critical && { critical: draft.target ?? uid }) } };
}

export const trigger: Mode<'trigger'> = {
  say: (q) =>
    `${TRIGGER_NAMES[q.d.trigger]}: choose a unit for ${givesCritical(q) ? 'a critical' : `${amount(q.d.power)} power`}`,
  marks: ({ d, draft, board }) => {
    const { battle, active, you } = board.view;
    // In your own turn a unit that has attacked already has no more use for it.
    const isSpent = (uid: number): boolean =>
      active === you && board.card(uid)?.rest === true && battle?.attacker !== uid;
    const marks = new Map<number, Mark>(
      d.units.map((uid) => [uid, { look: 'ready', ...(isSpent(uid) && { weak: true }) }]),
    );
    if (d.source) marks.set(d.source.uid, { look: 'context' });
    if (draft.target !== null)
      marks.set(draft.target, { look: 'chosen', sign: 'critical', say: 'gets the critical' });
    return marks;
  },
  goals: (q, uid) => (uid === q.d.source?.uid ? triggerGoals(q) : []),
  spots: triggerGoals,
  drop: (q, _, at) => {
    const uid = unitOn(q.board, at);
    return uid !== null && q.d.units.includes(uid) ? giveTo(q, uid) : null;
  },
  actions: ({ draft }) => (draft.target === null ? [] : [CANCEL]),
  dim: () => 'soft',
};

// ── Options and orders of things ───────────────────────────────────────────────────────────────────

/** What is asked, for whoever cannot see the ability beside it. */
const asked = ({ prompt, confirm, max }: DecisionOf<'option'>): string =>
  prompt ?? (confirm ? 'Use the ability?' : `Perform ${max} of these`);

export const option: Mode<'option'> = {
  say: ({ d }) => asked(d),
  marks: ({ d, board }) => new Map(asking(board, [d.source?.uid])),
  actions: ({ d, draft }) => {
    if (d.confirm) {
      const [yes = 'Yes', no = 'No'] = d.options;
      // A button that says what is paid needs no other word.
      const label = d.cost ?? yes;
      return [
        {
          label,
          look: 'main',
          ...(d.idle && { weak: true }),
          say: `${label}: ${asked(d)}`,
          move: { answer: { kind: 'option', picks: [0] } },
        },
        { label: no, move: { answer: { kind: 'option', picks: [1] } } },
      ];
    }
    // The options themselves are listed with the ability; a single choice needs no button of its own.
    if (d.min === 1 && d.max === 1) return [];
    const picks = draft.picks.toSorted((a, b) => a - b);
    const none = !picks.length && d.min === 0;
    const move: Move = { answer: { kind: 'option', picks } };
    return [
      {
        label: 'Choose',
        note: { sign: 'check', text: `${picks.length}/${d.max}` },
        look: 'main',
        off: none || picks.length < d.min,
        move,
      },
      ...(none ? [{ label: 'None', move }] : []),
    ];
  },
};

/** An option was tapped. A single choice counts at once, several are ticked first. */
export function pickOption({ d, draft: { picks } }: Q<'option'>, i: number): Move {
  if (d.min === 1 && d.max === 1) return { answer: { kind: 'option', picks: [i] } };
  return picks.includes(i) || picks.length < d.max ? { draft: { picks: toggled(picks, i) } } : null;
}

/** Puts a card in another place, and the others move up. */
export const putAt = ({ draft: { cards } }: Q<'arrange'>, uid: number, place: number): Move => ({
  draft: { cards: cards.filter((card) => card !== uid).toSpliced(place, 0, uid), held: null },
});

export const arrange: Mode<'arrange'> = {
  say: ({ d }) => d.prompt,
  begin: ({ d }) => ({ cards: d.cards }),
  marks: ({ d, draft, board }) => {
    const marks = new Map(asking(board, [d.source?.uid]));
    for (const uid of d.cards) marks.set(uid, { look: uid === draft.held ? 'chosen' : 'ready' });
    return marks;
  },
  // The first tap picks a card up, the second says whose place it takes.
  tap: (q, uid) => {
    const { cards, held } = q.draft;
    if (!cards.includes(uid)) return null;
    if (held === null) return { draft: { held: uid } };
    return held === uid ? PUT_DOWN : putAt(q, held, cards.indexOf(uid));
  },
  actions: ({ draft }) => [
    { label: 'Done', look: 'main', move: { answer: { kind: 'arrange', cards: draft.cards } } },
  ],
};

export const stack: Mode<'stack'> = {
  say: () => 'Several abilities are waiting. Choose which one comes first.',
  marks: ({ d, board }) =>
    new Map(
      asking(
        board,
        d.items.map(({ uid }) => uid),
      ),
    ),
  actions: () => [],
  abilities: ({ d }) =>
    d.items.map(({ def, text }, pick) => ({ def, text, move: { answer: { kind: 'stack', pick } } })),
};
