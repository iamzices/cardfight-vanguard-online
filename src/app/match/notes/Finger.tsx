import { type CSSProperties, useEffect, useState } from 'react';
import { classes } from '../../ui/classes.ts';
import { useMedia } from '../../ui/useMedia.ts';
import type { Rect } from '../core/frame.ts';
import { LONG_PRESS } from '../core/presses.ts';
import styles from './Finger.module.css';

/** The player has a mouse, or something else that can rest on a card without pressing it. */
export const HOVERS = '(hover: hover)';

interface FingerProps {
  /** It touches this once, takes it somewhere, or stays on it. */
  how: 'tap' | 'drag' | 'hold';
  from: Rect;
  to?: Rect;
}

const middle = ({ x, y, w, h }: Rect) => [x + w / 2, y + h / 2] as const;

/** Shows what to do again and again: a finger, or the pointer of a mouse for whoever has one. */
export function Finger({ how, from, to = from }: FingerProps) {
  const hovers = useMedia(HOVERS);
  const [[x, y], [a, b]] = [middle(from), middle(to)];
  return (
    <div
      className={classes(styles.finger, styles[how])}
      style={{ '--x': `${x}px`, '--y': `${y}px`, '--to-x': `${a}px`, '--to-y': `${b}px` } as CSSProperties}
    >
      <i className={styles.touch} />
      {hovers ? (
        <svg className={styles.arrow} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 1.6v17.6l4.4-4.1 2.8 6.6 3.3-1.4-2.8-6.5h6.1z" />
        </svg>
      ) : (
        <svg className={styles.hand} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M9.4 1.4c-1.1 0-2 .9-2 2v9.8l-1.6-1.5c-.8-.8-2.1-.8-2.9 0-.7.8-.7 2 0 2.8l4.6 5.6c1 1.3 2.6 2 4.2 2h3.7c2.9 0 5.2-2.3 5.2-5.2v-4.6c0-1-.8-1.8-1.8-1.8-.4 0-.8.1-1.1.4-.2-.8-.9-1.4-1.8-1.4-.5 0-1 .2-1.3.5-.3-.7-1-1.2-1.8-1.2-.5 0-.9.1-1.2.4V3.4c0-1.1-.9-2-2-2z" />
        </svg>
      )}
    </div>
  );
}

/** Grows around a finger that rests on the table, for as long as a card needs to open. */
export function Hold() {
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  useEffect(() => {
    const down = (e: PointerEvent): void => {
      if (e.pointerType !== 'mouse') setAt({ x: e.clientX, y: e.clientY });
    };
    const up = (): void => setAt(null);
    window.addEventListener('pointerdown', down);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, []);
  if (!at) return null;
  return (
    <i
      className={styles.held}
      style={{ left: at.x, top: at.y, '--while': `${LONG_PRESS}ms` } as CSSProperties}
    />
  );
}
