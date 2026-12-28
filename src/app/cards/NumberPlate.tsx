import type { ReactNode } from 'react';
import { classes } from '../ui/classes.ts';
import styles from './NumberPlate.module.css';

interface NumberPlateProps {
  /** `power`, `critical` and `shield` as printed on cards; `attack` and `defence` are the two sums of a battle. */
  kind: 'power' | 'critical' | 'shield' | 'attack' | 'defence';
  /** Above or below what is printed. */
  change?: 'up' | 'down';
  children: ReactNode;
  className?: string;
}

/** The number display of a card. Its size is the font size, so it also scales with container units. */
export function NumberPlate({ kind, change, children, className }: NumberPlateProps) {
  return (
    <span className={classes(styles.plate, styles[kind], change && styles[change], className)}>
      {children}
    </span>
  );
}
