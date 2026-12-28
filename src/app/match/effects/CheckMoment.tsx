import type { CSSProperties } from 'react';
import type { Beat } from '#engine';
import { NumberPlate } from '../../cards/NumberPlate.tsx';
import { CriticalIcon, DriveIcon, TriggerIcon } from '../../ui/icons.tsx';
import { signed } from '../../ui/numbers.ts';
import type { Board } from '../core/board.ts';
import { heightOf } from '../core/frame.ts';
import { type Layout, placeOf } from '../core/layout.ts';
import { TRIGGER_NAMES } from '../core/words.ts';
import styles from './Effects.module.css';

type CheckBeat = Extract<Beat, { t: 'check' }>;

/** What the revealed card brings, and which check of how many it is. */
export function CheckMoment({ layout, board, beat }: { layout: Layout; board: Board; beat: CheckBeat }) {
  const place = placeOf(layout, beat.uid);
  if (!place) return null;
  const { trigger, power, of, index, drive, side } = beat;
  const { x, y, w } = place;
  const bottom = y + heightOf(w) / 2;
  return (
    <div data-nation={board.players[side].nation} className={styles.lit}>
      <div className={styles.found} style={{ left: x, top: bottom + 10 }} aria-hidden="true">
        {trigger && (
          <span
            className={`${styles.title} ${styles.late}`}
            style={{ '--light': `var(--${trigger})` } as CSSProperties}
          >
            <TriggerIcon kind={trigger} />
            {TRIGGER_NAMES[trigger]}
          </span>
        )}
        {trigger && (
          <span className={`${styles.bonus} ${styles.late}`}>
            <NumberPlate kind="power">{trigger === 'over' ? '+100M' : signed(power)}</NumberPlate>
            {trigger === 'critical' && (
              <NumberPlate kind="shield">
                <CriticalIcon />
                +1
              </NumberPlate>
            )}
          </span>
        )}
        {drive && of > 1 && (
          <span className={styles.pips}>
            {Array.from({ length: of }, (_, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: checks are only told apart by their number
              <DriveIcon key={i} className={i <= index ? '' : styles.open} />
            ))}
          </span>
        )}
      </div>
    </div>
  );
}
