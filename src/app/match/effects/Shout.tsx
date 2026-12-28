import type { CSSProperties, ReactNode } from 'react';
import type { Nation } from '#engine';
import { classes } from '../../ui/classes.ts';
import styles from './Shout.module.css';

interface ShoutProps {
  /** Whose light the words are in. */
  nation: Nation;
  /** Where on the screen their middle is, in pixels. */
  x: number;
  y: number;
  /** Milliseconds at normal speed. */
  hold: number;
  /** Across the whole table, for the greatest moments, or as large as a card. */
  wide?: boolean;
  children: ReactNode;
}

/** A few large words of the game, for as long as what they say takes place. */
export function Shout({ nation, x, y, hold, wide = false, children }: ShoutProps) {
  return (
    <div
      className={classes(styles.shout, wide && styles.wide)}
      style={{ left: wide ? 0 : x, top: y, '--hold': `${hold}ms` } as CSSProperties}
      data-nation={nation}
      aria-hidden="true"
    >
      <span className={styles.words}>{children}</span>
    </div>
  );
}
