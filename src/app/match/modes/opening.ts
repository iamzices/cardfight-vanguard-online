/** Before and at the start of a turn: who goes first, the opening hand, and riding. */
import { FRONT_ROW, PERSONA_POWER } from '#engine';
import { risesByItself } from '#engine/text.ts';
import { amount, count } from '../../ui/numbers.ts';
import { type Draft, type Mark, type Mode, type Move, type Q, toggled } from './types.ts';

/** Whoever is drawn by lot gives the first turn to one of the two vanguards. */
export const first: Mode<'first'> = {
  say: () => 'You decide who goes first.',
  marks: ({ board }) =>
    new Map(
      [board.you, board.foe].flatMap((side): [number, Mark][] => {
        const vanguard = board.vanguard(side);
        return vanguard === null ? [] : [[vanguard, { look: 'ready' }]];
      }),
    ),
  spots: ({ board }) =>
    [board.you, board.foe].map((side) => ({
      at: { on: 'circle', side, circle: 'V' },
      note: '1st',
      say: side === board.you ? 'Go first' : 'Go second',
    })),
  drop: ({ board }, _, at) =>
    at.on === 'circle' ? { answer: { kind: 'first', first: at.side === board.you } } : null,
  actions: () => [
    { label: 'Go first', look: 'main', move: { answer: { kind: 'first', first: true } } },
    { label: 'Go second', move: { answer: { kind: 'first', first: false } } },
  ],
  dim: () => 'soft',
};

export const mulligan: Mode<'mulligan'> = {
  say: ({ board }) =>
    `${board.playerName(board.view.first)} ${board.view.first === board.you ? 'go' : 'goes'} first. Opening hand: choose cards to redraw.`,
  marks: ({ d, draft }) =>
    new Map(
      d.hand.map((uid): [number, Mark] => [
        uid,
        draft.cards.includes(uid)
          ? { look: 'chosen', sign: 'swap', say: 'will be redrawn' }
          : { look: 'ready', sign: 'swap' },
      ]),
    ),
  tap: ({ d, draft }, uid) => (d.hand.includes(uid) ? { draft: { cards: toggled(draft.cards, uid) } } : null),
  actions: ({ draft: { cards } }) => [
    {
      label: cards.length ? `Redraw ${cards.length}` : 'Keep',
      look: 'main',
      say: cards.length ? `Redraw ${count(cards.length, 'card')}` : 'Keep this hand',
      move: { answer: { kind: 'mulligan', cards } },
    },
  ],
  dim: () => 'strong',
};

type Ride = Q<'ride'>;
const isPersonaRide = ({ d }: Ride, uid: number): boolean => d.persona.includes(uid);
/**
 * Any unit of the vanguard's own grade can be ridden as well (9.7.2), and so can those that the vanguard is going to take
 * from the ride deck by itself. That hardly ever brings anything.
 */
function bringsNothing(q: Ride, uid: number): boolean {
  const { board } = q;
  const vanguard = board.vanguard(board.you);
  if (vanguard === null || isPersonaRide(q, uid)) return false;
  const rideDeck = board.mine.ride.flatMap((card) => board.def(card) ?? []);
  return board.grade(uid) <= board.grade(vanguard) || risesByItself(board.def(vanguard)!, rideDeck);
}
/** Only rides from the ride deck cost a card. */
const costsCard = ({ d }: Ride, uid: number | null): boolean =>
  uid !== null && d.deck.includes(uid) && d.discard.length > 0;

/** The draft after deciding what to ride, with a card to discard already suggested. */
function chooseRide(q: Ride, uid: number | null): Partial<Draft> {
  // Where the soul can pay, it does unless a card is chosen.
  if (!costsCard(q, uid) || q.d.instead) return { held: uid, cards: [] };
  const discard = q.draft.cards[0] ?? q.d.suggest[0];
  return { held: uid, cards: discard === undefined ? [] : [discard] };
}

function rideMove(q: Ride, uid: number): Move {
  if (!costsCard(q, uid)) return { answer: { kind: 'ride', uid } };
  const chosen = q.draft.cards.find((card) => card !== uid);
  if (chosen === undefined && q.d.instead) return { answer: { kind: 'ride', uid } };
  const discard = chosen ?? q.d.suggest[0];
  return discard === undefined ? null : { answer: { kind: 'ride', uid, discard } };
}

export const ride: Mode<'ride'> = {
  say: (q) =>
    costsCard(q, q.draft.held) ? 'Ride phase. Choose a card to discard for the ride.' : 'Ride phase.',
  begin: (q) => chooseRide(q, q.d.deck.find((uid) => !bringsNothing(q, uid)) ?? q.d.persona[0] ?? null),
  marks: (q) => {
    const { d, draft, board } = q;
    const { held } = draft;
    const marks = new Map<number, Mark>();
    for (const uid of d.deck)
      marks.set(uid, {
        look: uid === held ? 'chosen' : 'ready',
        ...(bringsNothing(q, uid) && { weak: true }),
      });
    if (costsCard(q, held))
      for (const uid of d.discard)
        marks.set(
          uid,
          draft.cards.includes(uid)
            ? { look: 'chosen', sign: 'drop', say: 'will be discarded' }
            : { look: 'ready' },
        );
    else
      for (const uid of d.hand)
        marks.set(uid, {
          look: uid === held ? 'chosen' : 'ready',
          ...(isPersonaRide(q, uid) && { sign: 'persona', say: 'persona ride' }),
          ...(bringsNothing(q, uid) && { weak: true }),
        });
    if (held !== null && isPersonaRide(q, held))
      for (const circle of FRONT_ROW) {
        const unit = board.unitAt(board.you, circle);
        if (unit !== null)
          marks.set(unit, {
            look: 'context',
            gain: PERSONA_POWER,
            say: `gets ${amount(PERSONA_POWER)} power`,
          });
      }
    return marks;
  },
  goals: ({ d, board }, uid) =>
    d.deck.includes(uid) || d.hand.includes(uid)
      ? [{ at: { on: 'circle', side: board.you, circle: 'V' }, say: 'Ride' }]
      : [],
  tap: (q, uid) => {
    const { d, draft } = q;
    if (uid === draft.held) return { draft: { held: null, cards: [] } };
    if (costsCard(q, draft.held) && d.discard.includes(uid))
      // Tapping the chosen card again confirms it, so a ride never needs a trip to the button.
      return draft.cards.includes(uid) ? rideMove(q, draft.held!) : { draft: { cards: [uid] } };
    return d.deck.includes(uid) || d.hand.includes(uid) ? { draft: chooseRide(q, uid) } : null;
  },
  drop: (q, uid) => (uid === null ? null : rideMove(q, uid)),
  actions: (q) => {
    const { held } = q.draft;
    const skip = {
      label: 'Skip',
      say: 'Skip the ride',
      move: { answer: { kind: 'ride', uid: null } },
    } as const;
    if (held === null) return [{ ...skip, look: 'main' }];
    const discard = costsCard(q, held) ? q.draft.cards[0] : undefined;
    const label = isPersonaRide(q, held) ? 'Persona ride' : 'Ride';
    return [
      {
        label,
        ...(q.d.instead &&
          costsCard(q, held) &&
          discard === undefined && { note: { sign: 'drop', text: q.d.instead } }),
        look: 'main',
        say: `${label} ${q.board.name(held)}${discard === undefined ? '' : `, discarding ${q.board.name(discard)}`}`,
        move: rideMove(q, held),
      },
      skip,
    ];
  },
  dim: () => 'strong',
};

/** Which G unit to place on the vanguard. What that costs is asked for next. */
export const stride: Mode<'stride'> = {
  say: () => 'Stride step.',
  begin: ({ d }) => ({ held: d.units.length === 1 ? d.units[0]! : null }),
  marks: ({ d, draft }) =>
    new Map(d.units.map((uid) => [uid, { look: uid === draft.held ? 'chosen' : 'ready' }])),
  goals: ({ d, board }, uid) =>
    d.units.includes(uid) ? [{ at: { on: 'circle', side: board.you, circle: 'V' }, say: 'Stride' }] : [],
  tap: ({ d, draft }, uid) => {
    if (!d.units.includes(uid)) return null;
    // Tapping the chosen card again confirms it.
    return uid === draft.held ? { answer: { kind: 'stride', uid } } : { draft: { held: uid } };
  },
  drop: ({ d }, uid) => (uid !== null && d.units.includes(uid) ? { answer: { kind: 'stride', uid } } : null),
  actions: ({ board, draft: { held } }) => [
    {
      label: 'Stride',
      look: 'main',
      off: held === null,
      ...(held !== null && { say: `Stride ${board.name(held)}` }),
      move: held === null ? null : { answer: { kind: 'stride', uid: held } },
    },
    { label: 'Skip', say: 'Skip the stride', move: { answer: { kind: 'stride', uid: null } } },
  ],
  dim: () => 'soft',
};
