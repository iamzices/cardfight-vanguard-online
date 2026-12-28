/** What cards do besides going somewhere, and when. */
import type { Board } from '../core/board.ts';
import { CUES } from '../core/cues.ts';
import { type Layout, type Place, placeOf } from '../core/layout.ts';
import type { Moment } from '../core/pace.ts';
import { time } from '../state/timing.ts';

export interface Act {
  kind:
    | 'aim' // announces an attack
    | 'lunge' // hits
    | 'rebound' // bounces off a shield
    | 'falter' // falls short
    | 'struck' // is hit
    | 'held' // stands its ground
    | 'burn' // burns away, before it is gone
    | 'stand' // is turned over as the first vanguard
    | 'rise' // comes forward to be seen
    | 'glow' // is where something comes from
    | 'gain' // gets something
    | 'fall'; // is beaten for good
  /** Which way, in pixels on the table. */
  x?: number;
  y?: number;
  /** How hard it is thrown back, or how large it gets. */
  force?: number;
  /** How long it stays that way. */
  hold?: number;
  /** Tells one act from the next. */
  tick: number;
}

/** What cards do on the spot while something is being shown. */
export function actsFor(moment: Moment | null, layout: Layout, board: Board, tick: number): Map<number, Act> {
  const acts = new Map<number, Act>();
  if (!moment) return acts;
  const { beat, view, hold, forward } = moment;
  const place = (uid: number | undefined): Place | undefined => placeOf(layout, uid);
  /** The way from one card to another, up to where their edges meet. */
  const towards = (from: number, to: number | undefined): { x: number; y: number } => {
    const [a, b] = [place(from), place(to)];
    if (!a || !b) return { x: 0, y: 0 };
    const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const part = Math.max(0.2, (length - layout.frame.h * 0.72) / length);
    return { x: (b.x - a.x) * part, y: (b.y - a.y) * part };
  };
  if (beat.t === 'attack')
    acts.set(beat.attacker, { kind: 'aim', tick, ...towards(beat.attacker, beat.targets[0]) });
  if (beat.t === 'outcome') {
    const [first] = beat.blocked;
    const way = towards(beat.attacker, beat.hits[0] ?? first);
    const kind = beat.hits.length
      ? 'lunge'
      : first !== undefined && board.isDefended(first)
        ? 'rebound'
        : 'falter';
    // A ward throws it back harder than any guardian could.
    acts.set(beat.attacker, {
      kind,
      tick,
      ...way,
      force: first !== undefined && board.isSafe(first) ? 1.6 : 1,
    });
    for (const uid of beat.hits) acts.set(uid, { kind: 'struck', tick, ...towards(beat.attacker, uid) });
    if (kind === 'rebound')
      for (const uid of [...beat.blocked, ...view.sides.flatMap((s) => s.gc)])
        acts.set(uid, { kind: 'held', tick, ...towards(beat.attacker, uid) });
  }
  if (beat.t === 'move' && beat.why === 'retire')
    for (const { uid, from } of beat.cards) if (from.zone === 'circle') acts.set(uid, { kind: 'burn', tick });
  if (beat.t === 'standUp')
    for (const { circles } of view.sides)
      if (circles.V !== null) acts.set(circles.V, { kind: 'stand', tick });
  if (beat.t === 'ability') acts.set(beat.uid, { kind: 'glow', tick });
  if (beat.t === 'boon') for (const uid of beat.uids) acts.set(uid, { kind: 'gain', tick });
  if (beat.t === 'persona')
    for (const uid of forward)
      acts.set(uid, {
        kind: 'rise',
        tick,
        hold,
        force: uid === view.sides[beat.side].circles.V ? 1.32 : 1.1,
      });
  if (beat.t === 'safe')
    for (const uid of beat.uids) acts.set(uid, { kind: 'rise', tick, hold, force: 1.12 });
  if (beat.t === 'over' && beat.reason === 'damage') {
    const loser = board.vanguard(beat.winner === 0 ? 1 : 0);
    if (loser !== null) acts.set(loser, { kind: 'fall', tick });
  }
  return acts;
}

/** While a unit strikes it is above everything on the field. */
const STRIKING = '970';
const DASH = 'cubic-bezier(0.7, 0, 1, 0.6)';
const SETTLE = 'cubic-bezier(0.25, 0.8, 0.25, 1)';

/**
 * Lets a card act: `card` is its place in the stack, `el` what moves, and `turned` by how many degrees it lies on its
 * side.
 */
export function perform(card: HTMLElement, el: HTMLElement, act: Act, turned: number): void {
  const { kind, x = 0, y = 0, force = 1, hold = 0 } = act;
  // The card may lie on its side, so directions on the table have to be turned into its own.
  const angle = (-turned * Math.PI) / 180;
  const dx = x * Math.cos(angle) - y * Math.sin(angle);
  const dy = x * Math.sin(angle) + y * Math.cos(angle);
  const at = (part: number, more = ''): string => `translate(${dx * part}px, ${dy * part}px) ${more}`;
  /** Down the screen, by a part of its own height. */
  const sink = (part: number): string => {
    const way = card.offsetHeight * part;
    return `translate(${-way * Math.sin(angle)}px, ${way * Math.cos(angle)}px)`;
  };
  /** Keyframes by the time at which they are reached. */
  const play = (total: number, frames: [ms: number, transform: string, easing?: string][]): void => {
    el.animate(
      frames.map(([ms, transform, easing = 'ease-out']) => ({ offset: ms / total, transform, easing })),
      { duration: time(total) },
    );
  };
  const { strike, stop, burnt, standUp, gain } = CUES;
  switch (kind) {
    case 'aim':
      play(420, [
        [0, 'none'],
        [130, at(-0.05, 'scale(1.05)'), DASH],
        [230, at(0.08, 'scale(1.03)'), SETTLE],
        [420, 'none'],
      ]);
      break;
    case 'lunge':
    case 'rebound': {
      // Out of the way of everything else, back a little, forward with all its weight, and home.
      const total = strike + stop + 380;
      card.animate([{ zIndex: STRIKING }, { zIndex: STRIKING }], { duration: time(total) });
      const far = kind === 'lunge' ? 1 : 0.78;
      play(total, [
        [0, 'none', SETTLE],
        [strike * 0.52, at(-0.09, 'scale(1.09)'), DASH],
        [strike, at(far, 'scale(1.04)'), 'linear'],
        [strike + stop, at(kind === 'lunge' ? far + 0.02 : far - 0.12 * force, 'scale(1.04)'), SETTLE],
        [
          strike + stop + 130,
          at(kind === 'lunge' ? 0.3 : -0.1 * force, `rotate(${3 - 3 * force}deg)`),
          SETTLE,
        ],
        [total, 'none'],
      ]);
      break;
    }
    case 'falter':
      // It never had the strength to get there.
      play(strike + 460, [
        [0, 'none', SETTLE],
        [strike * 0.5, at(-0.04, 'scale(1.04)'), 'ease-in-out'],
        [strike, at(0.5), 'linear'],
        [strike + 60, at(0.5), SETTLE],
        [strike + 460, 'none'],
      ]);
      break;
    case 'struck': {
      const back = (part: number, turn: number): string => {
        const length = Math.hypot(dx, dy) || 1;
        const push = card.offsetHeight * part;
        return `translate(${(dx / length) * push}px, ${(dy / length) * push}px) rotate(${turn}deg)`;
      };
      play(strike + stop + 460, [
        [0, 'none', 'linear'],
        [strike, 'none', 'linear'],
        [strike + 1, back(0.05, -1.5), 'linear'],
        [strike + stop, back(0.06, -2), SETTLE],
        [strike + stop + 70, back(0.19, -5)],
        [strike + stop + 190, back(-0.05, 2.5)],
        [strike + stop + 310, back(0.02, -1)],
        [strike + stop + 460, 'none'],
      ]);
      break;
    }
    case 'held': {
      const length = Math.hypot(dx, dy) || 1;
      const push = card.offsetHeight * 0.05;
      const back = `translate(${(dx / length) * push}px, ${(dy / length) * push}px) scale(1.05)`;
      play(strike + 420, [
        [0, 'none', 'linear'],
        [strike - 90, 'scale(1.06)', 'linear'],
        [strike, 'scale(1.06)', 'linear'],
        [strike + 50, back, SETTLE],
        [strike + 420, 'none'],
      ]);
      break;
    }
    case 'burn':
      el.animate(
        [
          { opacity: 1, transform: 'none' },
          { opacity: 1, transform: 'scale(1.04)', offset: 0.12 },
          { opacity: 1, transform: 'none', offset: 0.55 },
          { opacity: 0, transform: 'none', offset: 0.62 },
          { opacity: 0, transform: 'none', offset: 0.7 },
          { opacity: 1, transform: 'none' },
        ],
        { duration: time(burnt / 0.66) },
      );
      break;
    case 'stand': {
      // Up off the table, over in the air, and down again. The turn itself is added by `useTurn`.
      const total = standUp + 420;
      card.animate([{ zIndex: STRIKING }, { zIndex: STRIKING }], { duration: time(total) });
      el.animate(
        [
          { transform: 'scale(1)' },
          {
            transform: 'scale(1)',
            offset: (standUp - 330) / total,
            easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)',
          },
          { transform: 'scale(1.42)', offset: standUp / total, easing: 'cubic-bezier(0.6, 0, 0.9, 0.6)' },
          { transform: 'scale(1)', offset: (standUp + 260) / total },
          { transform: 'scale(1)' },
        ],
        { duration: time(total), composite: 'add' },
      );
      break;
    }
    case 'rise':
      play(hold, [
        [0, 'scale(1)', SETTLE],
        [180, `scale(${force})`, 'linear'],
        [hold - 220, `scale(${force * 1.03})`, 'ease-in'],
        [hold, 'scale(1)'],
      ]);
      break;
    case 'glow':
      // Up on its toes, in whichever direction that is for a card that lies on its side.
      play(520, [
        [0, 'none', SETTLE],
        [150, `translate(${8 * Math.sin(angle)}px, ${-8 * Math.cos(angle)}px) scale(1.12)`, 'linear'],
        [300, `translate(${8 * Math.sin(angle)}px, ${-8 * Math.cos(angle)}px) scale(1.12)`, SETTLE],
        [520, 'none'],
      ]);
      break;
    case 'gain':
      play(gain + 260, [
        [0, 'scale(1)', 'linear'],
        [gain, 'scale(1)', SETTLE],
        [gain + 80, 'scale(1.1)', SETTLE],
        [gain + 260, 'scale(1)'],
      ]);
      break;
    case 'fall':
      // It stays that way, for as long as anybody looks at the table.
      el.animate(
        [
          { transform: 'none', filter: 'none', easing: DASH },
          { transform: `${sink(0.05)} rotate(-3deg)`, filter: 'none', offset: 0.18 },
          { transform: `${sink(0.1)} rotate(-5deg)`, filter: 'grayscale(0.4)', offset: 0.45, easing: DASH },
          { transform: `${sink(0.34)} rotate(-19deg) scale(0.92)`, filter: 'grayscale(1) brightness(0.45)' },
        ],
        { duration: time(1150), fill: 'forwards' },
      );
  }
}
