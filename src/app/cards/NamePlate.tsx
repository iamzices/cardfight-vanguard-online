import type { CSSProperties } from 'react';
import type { Nation } from '#engine/types.ts';
import { classes } from '../ui/classes.ts';
import styles from './NamePlate.module.css';

export interface NamePlateProps {
  /** The card or the deck whose name it is. */
  of: { name: string; nation: Nation | null };
  className?: string;
}

/**
 * A name as it is printed on a card: black on white, framed in the nation's colour. Its size is the font size. To fill
 * a space with it, whatever its length, divide the width of that space by `--ems`.
 */
export function NamePlate({ of: { name, nation }, className }: NamePlateProps) {
  // Letters of the display type are up to 0.49em wide on average in any name; the ends of the plate take 2.8em.
  const style = { '--ems': name.length * 0.49 + 2.8 } as CSSProperties;
  return (
    <span className={classes(styles.plate, className)} data-nation={nation ?? undefined} style={style}>
      <span className={styles.name}>{name}</span>
    </span>
  );
}
