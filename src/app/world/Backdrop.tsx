import type { Nation } from '#engine/types.ts';
import { classes } from '../ui/classes.ts';
import styles from './Backdrop.module.css';
import { Ring } from './Ring.tsx';

interface BackdropProps {
  /** Whose light falls in. `null` for no nation in particular. */
  nation: Nation | null;
  /** `strip` is for anything much wider than it is tall, `ground` for one half of the table. */
  variant?: 'full' | 'strip' | 'ground';
  /** Turned off where the page draws the nation's circle itself, around what it shows. */
  circle?: boolean;
}

/** What lies behind everything else: darkness, lit from below by a nation. Fills its nearest positioned ancestor. */
export function Backdrop({ nation, variant = 'full', circle = variant !== 'ground' }: BackdropProps) {
  return (
    <div
      className={classes(styles.backdrop, styles[variant], !nation && styles.neutral)}
      data-nation={nation ?? undefined}
      aria-hidden="true"
    >
      {circle && <Ring vanguard={nation} className={styles.glyph} />}
    </div>
  );
}
