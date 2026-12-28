import type { CSSProperties } from 'react';
import { classes } from '../../ui/classes.ts';
import type { Board } from '../core/board.ts';
import type { Frame } from '../core/frame.ts';
import { PHASES } from '../core/words.ts';
import styles from './Rail.module.css';

/** The phases of a turn along the line where the two halves meet, and a plate that slides from one to the next. */
export function Rail({ frame, board }: { frame: Frame; board: Board }) {
  const { x, y, w, h } = frame.rail;
  const { phase, active } = board.view;
  const now = PHASES.findIndex((p) => p.phase === phase);
  if (now < 0) return null;
  const whose = active === board.you ? 'Your' : `${board.players[active].name}’s`;
  return (
    <ol
      className={styles.rail}
      style={
        {
          width: w,
          height: h,
          fontSize: Math.min(frame.portrait ? 12 : 14, w / 24),
          transform: `translate(${x}px, ${y}px)`,
          '--now': now,
          '--of': PHASES.length,
        } as CSSProperties
      }
      data-nation={board.players[active].nation}
      aria-label={`${whose} turn, ${PHASES[now]!.label} phase`}
    >
      <li className={styles.marker} aria-hidden="true" />
      {PHASES.map(({ phase: id, label }, i) => (
        <li key={id} className={classes('label', styles.phase, i === now && styles.now)} aria-hidden="true">
          <span>{label}</span>
        </li>
      ))}
    </ol>
  );
}
