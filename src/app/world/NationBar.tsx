import type { Nation } from '#engine/types.ts';
import { classes } from '../ui/classes.ts';
import { Emblem } from './Emblem.tsx';
import styles from './NationBar.module.css';
import { NATION_INFO } from './nations.ts';

/** A nation's name on a bar in its colour, as printed on its cards. Its size is the font size. */
export function NationBar({ nation, className }: { nation: Nation; className?: string }) {
  return (
    <span className={classes(styles.bar, className)} data-nation={nation}>
      <span className={styles.emblem}>
        <Emblem nation={nation} />
      </span>
      <span className={styles.name}>{NATION_INFO[nation].title}</span>
    </span>
  );
}
