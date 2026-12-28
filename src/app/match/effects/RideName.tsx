import type { CardDef } from '#engine';
import { NamePlate } from '../../cards/NamePlate.tsx';
import { TwinDriveIcon } from '../../ui/icons.tsx';
import { heightOf } from '../core/frame.ts';
import type { Place } from '../core/layout.ts';
import { DRIVE_NAMES } from '../core/words.ts';
import styles from './RideName.module.css';

/**
 * The name of the unit that is about to become the vanguard, below its card, and how often it will check from now on.
 */
export function RideName({ card, at }: { card: CardDef; at: Place }) {
  const drive = DRIVE_NAMES[card.drive ?? 1];
  return (
    <div
      className={styles.below}
      style={{ left: at.x, top: at.y + heightOf(at.w) / 2 + 12 }}
      aria-hidden="true"
    >
      <NamePlate of={card} className={styles.name} />
      {drive && (
        <span className={styles.drive}>
          <TwinDriveIcon />
          {drive}
        </span>
      )}
    </div>
  );
}
