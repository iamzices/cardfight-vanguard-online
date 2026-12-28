import type { ReactNode } from 'react';
import type { Nation } from '#engine/types.ts';
import { CardBack, CardFace } from '../../cards/CardFace.tsx';
import { findCard } from '../../state/pool.ts';
import { classes } from '../../ui/classes.ts';
import { Backdrop } from '../../world/Backdrop.tsx';
import { Ring } from '../../world/Ring.tsx';
import styles from './MiniTable.module.css';

/** Centres of every place, in hundredths of the table's width. They match the table of a real match. */
export const SPOTS = {
  FL: [32, 13],
  V: [50, 13],
  FR: [68, 13],
  BL: [32, 35],
  BC: [50, 35],
  BR: [68, 35],
  ride: [90, 9],
  deck: [90, 24.5],
  drop: [90, 40],
  soul: [50, 15.5],
  hand1: [22, 61],
  hand2: [36, 60],
  hand3: [50, 59.5],
  hand4: [64, 60],
  hand5: [78, 61],
  damage1: [10, 8],
  damage2: [10, 15],
  damage3: [10, 22],
  damage4: [10, 29],
} as const satisfies Record<string, readonly [number, number]>;
export type Spot = keyof typeof SPOTS;

export interface Piece {
  /** Stays the same while the card moves, so that it travels instead of jumping. */
  key: string;
  card: string;
  at: Spot;
  /** Lies on its side. */
  rest?: boolean;
  /** Face down. */
  down?: boolean;
  /** Outlined, because it is what just changed. */
  lit?: boolean;
}

interface MiniTableProps {
  nation: Nation;
  pieces: Piece[];
  /** What can be seen, for people who cannot see it. */
  label: string;
  children?: ReactNode;
}

const PILES: readonly Spot[] = ['ride', 'deck', 'drop', 'damage1', 'damage2', 'damage3', 'damage4'];
const CIRCLES = ['FL', 'V', 'FR', 'BL', 'BC', 'BR'] as const;

const place = (spot: Spot): string => {
  const [x, y] = SPOTS[spot];
  return `translate(${x}cqw, ${y}cqw) translate(-50%, -50%)`;
};

/** Your half of the table in small, with cards that travel when their places change. */
export function MiniTable({ nation, pieces, label, children }: MiniTableProps) {
  return (
    <div className={styles.table} data-nation={nation}>
      <Backdrop nation={nation} variant="ground" />
      <div role="img" aria-label={label}>
        {CIRCLES.map((circle) => (
          <span key={circle} className={styles.circle} style={{ transform: place(circle) }}>
            <Ring vanguard={circle === 'V' ? nation : undefined} />
          </span>
        ))}
        {pieces.map(({ key, card, at, rest, down, lit }, i) => {
          const def = findCard(card);
          const lying = rest || at.startsWith('damage');
          return (
            <span
              key={key}
              className={classes(styles.piece, PILES.includes(at) && styles.pile, lit && styles.lit)}
              style={{
                transform: `${place(at)} rotate(${lying ? 90 : 0}deg)`,
                zIndex: at === 'soul' ? 1 : 2 + i,
              }}
            >
              {down || !def ? <CardBack /> : <CardFace card={def} variant="unit" />}
            </span>
          );
        })}
      </div>
      {children}
    </div>
  );
}
