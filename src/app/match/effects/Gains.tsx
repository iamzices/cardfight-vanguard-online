import { useLayoutEffect, useRef, useState } from 'react';
import { NumberPlate } from '../../cards/NumberPlate.tsx';
import { CriticalIcon, ShieldIcon, TwinDriveIcon } from '../../ui/icons.tsx';
import { signed } from '../../ui/numbers.ts';
import type { Board } from '../core/board.ts';
import { CUES } from '../core/cues.ts';
import type { Point, Pose } from '../core/frame.ts';
import { type Layout, placeOf } from '../core/layout.ts';
import type { Moment } from '../core/pace.ts';
import { useMatchState } from '../state/context.ts';
import { time } from '../state/timing.ts';
import type { Mover } from '../table/mover.ts';
import styles from './Effects.module.css';

interface Gain {
  id: string;
  /** The number on the card that this changes. */
  at: Point;
  /** The card it comes from. `null` for one that a unit gives itself. */
  from: Point | null;
  kind: 'power' | 'critical' | 'drive' | 'shield';
  value: number;
}

interface GainsProps {
  layout: Layout;
  board: Board;
  moment: Moment | null;
  tick: number;
  movers: Map<number, Mover>;
}

/**
 * What units gain and lose. It flies over from the card that gives it and is swallowed by the number it changes. A loss
 * falls off. These outlast the moment that caused them.
 */
export function Gains({ layout, board, moment, tick, movers }: GainsProps) {
  const sender = useMatchState((s) => s.cause?.uid ?? null);
  const [state, setState] = useState<{ tick: number; gains: Gain[] }>({ tick: 0, gains: [] });
  if (state.tick !== tick) {
    const source = board.mine.trigger[0] ?? board.theirs.trigger[0] ?? sender;
    const from = source === null ? undefined : movers.get(source)?.pose;
    setState({ tick, gains: [...state.gains, ...gainsFrom(moment, layout, tick, source, from)].slice(-16) });
  }
  const remove = (id: string): void =>
    setState((s) => ({ ...s, gains: s.gains.filter((gain) => gain.id !== id) }));
  return state.gains.map((gain) => <Flying key={gain.id} gain={gain} onGone={remove} />);
}

function Flying({ gain, onGone }: { gain: Gain; onGone: (id: string) => void }) {
  const el = useRef<HTMLDivElement>(null);
  const { id, at, from, kind, value } = gain;
  // biome-ignore lint/correctness/useExhaustiveDependencies: it is thrown once
  useLayoutEffect(() => {
    const animation = el.current!.animate(from && value > 0 ? arc(from, at) : pop(value > 0), {
      duration: time(from && value > 0 ? CUES.gain / ARRIVED : CUES.gain * 2.4),
      delay: time(kind === 'power' ? 0 : CUES.criticalLater),
      fill: 'both',
    });
    animation.finished.then(() => onGone(id)).catch(() => {});
    return () => animation.cancel();
  }, []);
  return (
    <div ref={el} className={styles.gain} style={{ left: at.x, top: at.y }} aria-hidden="true">
      <NumberPlate
        kind={kind === 'power' ? 'power' : 'shield'}
        change={value < 0 ? 'down' : kind === 'power' ? 'up' : undefined}
      >
        {kind === 'critical' && <CriticalIcon />}
        {kind === 'drive' && <TwinDriveIcon />}
        {kind === 'shield' && <ShieldIcon />}
        {signed(value)}
      </NumberPlate>
    </div>
  );
}

const move = (x: number, y: number, scale: number): string =>
  `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(${scale})`;
/** The part of its time after which it has arrived. The rest is being swallowed. */
const ARRIVED = 0.8;
/** The part in which it comes out of the card. */
const OUT = 0.15;
const POINTS = 7;

/** Out of one card, in an arc through the air, faster and faster, and into the number on the other. */
function arc(from: Point, to: Point): Keyframe[] {
  const [dx, dy] = [from.x - to.x, from.y - to.y];
  const high = Math.hypot(dx, dy) / 4;
  const way = Array.from({ length: POINTS + 1 }, (_, i): Keyframe => {
    const part = (i / POINTS) ** 1.7;
    const lift = 4 * part * (1 - part) * high;
    return {
      offset: OUT + (ARRIVED - OUT) * (i / POINTS),
      opacity: 1,
      transform: move(dx * (1 - part), dy * (1 - part) - lift, 1),
    };
  });
  return [
    { offset: 0, opacity: 0, transform: move(dx, dy, 0.6) },
    ...way,
    { offset: 1, opacity: 0, transform: move(0, 0, 0.5) },
  ];
}
/** Rises out of the number and sinks back into it, or falls off for good. */
const pop = (up: boolean): Keyframe[] =>
  up
    ? [
        { opacity: 0, transform: move(0, 0, 0.6), easing: 'ease-out' },
        { offset: 0.2, opacity: 1, transform: move(0, -34, 1.1) },
        { offset: 0.34, opacity: 1, transform: move(0, -30, 1), easing: 'ease-in' },
        { offset: 1 / 2.4, opacity: 0, transform: move(0, 0, 0.5) },
        { opacity: 0, transform: move(0, 0, 0.5) },
      ]
    : [
        { opacity: 0, transform: move(0, 0, 1), easing: 'ease-out' },
        { offset: 0.14, opacity: 1, transform: move(0, -14, 1.1), easing: 'ease-in' },
        { opacity: 0, transform: move(0, 46, 0.9) },
      ];

/** Numbers stand below the middle of a card, as seen by its owner, and beside it once it is rested. */
function numberOf({ x, y, w, r }: Pose): Point {
  const turn = (r * Math.PI) / 180;
  return { x: x - Math.sin(turn) * w * 0.41, y: y + Math.cos(turn) * w * 0.41 };
}

const KINDS = ['power', 'critical', 'drive', 'shield'] as const;

function gainsFrom(
  moment: Moment | null,
  layout: Layout,
  tick: number,
  source: number | null,
  from: Pose | undefined,
): Gain[] {
  const beat = moment?.beat;
  if (beat?.t !== 'boon') return [];
  const { stats } = beat;
  return beat.uids.flatMap((uid) => {
    const spot = placeOf(layout, uid);
    if (!spot) return [];
    const at = spot.role === 'unit' ? numberOf(spot) : spot;
    return KINDS.flatMap((kind): Gain[] => {
      const value = stats[kind] ?? 0;
      return value
        ? [{ id: `${tick} ${uid} ${kind}`, at, from: from && uid !== source ? from : null, kind, value }]
        : [];
    });
  });
}
