import type { Nation } from '#engine/types.ts';
import { classes } from '../ui/classes.ts';
import { FIGURES } from './figures.tsx';
import styles from './Ring.module.css';

interface RingProps {
  /**
   * Whose vanguard stands in it: the circle carries the figure of that nation, or a plain star for `null`, as long as
   * nobody knows. Rear-guard circles leave it out.
   */
  vanguard?: Nation | null;
  /**
   * `rest` when nothing is asked of it, `usable` when it can be picked, `chosen` once it has been, `target` when it is
   * attacked, `dim` when it is not involved.
   */
  state?: 'rest' | 'usable' | 'chosen' | 'target' | 'dim';
  className?: string;
}

/** A circle of the table, lit in the colour of the nearest `data-nation`. It fills its box. */
export function Ring({ vanguard, state = 'rest', className }: RingProps) {
  return (
    <svg className={classes(styles.ring, styles[state], className)} viewBox="0 0 200 200" aria-hidden="true">
      {vanguard === undefined ? (
        <g fill="none" stroke="currentColor">
          <circle cx="100" cy="100" r="97" strokeWidth="1.6" />
          <circle
            cx="100"
            cy="100"
            r="91"
            strokeWidth="5"
            strokeDasharray="112.94 30"
            strokeDashoffset="-15"
            opacity=".85"
          />
          <circle cx="100" cy="100" r="84" strokeWidth="1" opacity=".7" />
          <path
            d="m100 3 6 9-6 9-6-9ZM197 100l-9 6-9-6 9-6ZM100 197l-6-9 6-9 6 9ZM3 100l9-6 9 6-9 6Z"
            fill="currentColor"
            stroke="none"
          />
        </g>
      ) : (
        <g fill="none" stroke="currentColor">
          <circle cx="100" cy="100" r="98" strokeWidth="2.4" />
          <circle cx="100" cy="100" r="86" strokeWidth="1.6" />
          {FIGURES[vanguard ?? 'any']}
        </g>
      )}
    </svg>
  );
}
