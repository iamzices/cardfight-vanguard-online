import type { Nation } from '#engine/types.ts';
import { classes } from '../ui/classes.ts';
import { Emblem } from '../world/Emblem.tsx';
import styles from './GradeBadge.module.css';

/** The heavy upright numerals of the printed badge, on the emblem's own 72-unit grid. */
const DIGITS = [
  'M36 16.5c6.7 0 10.3 3.8 10.3 10.6v18.3C46.3 52.2 42.7 56 36 56s-10.3-3.8-10.3-10.6V27.1c0-6.8 3.6-10.6 10.3-10.6zm0 7.2c-1.7 0-2.5 1-2.5 2.9v19.3c0 1.9.8 2.9 2.5 2.9s2.5-1 2.5-2.9V26.6c0-1.9-.8-2.9-2.5-2.9z',
  'M36.8 16.5h6V56h-7.9V28.2h-6.6v-6.4c4.2-.3 7-1.9 8.5-5.3z',
  'M25.7 30.5v-4.3c0-6.2 3.9-9.7 10.3-9.7 6.5 0 10.3 3.5 10.3 9.5 0 4-1.3 7.3-4.2 11.7l-7.3 11h11.5V56H25.6v-6.1l10.8-16.5c1.4-2.2 2.1-4 2.1-6.3v-.8c0-1.7-.8-2.6-2.4-2.6-1.7 0-2.5.9-2.5 2.7v4.1z',
  'M25.8 29.5v-3.7c0-6 3.9-9.3 10.3-9.3s10.2 3.2 10.2 9c0 4.6-1.7 7.6-5 9 3.6 1.3 5.2 4.5 5.2 9.9 0 7.6-3.6 11.6-10.5 11.6S25.5 52.2 25.5 45.7v-3.5h7.7v4c0 1.9.9 2.8 2.7 2.8s2.7-1 2.7-3.1v-3.6c0-2.3-1.1-3.4-3.5-3.4h-2.2v-6.6h2.2c2.2 0 3.3-1 3.3-3.2v-2.8c0-1.9-.9-2.8-2.5-2.8-1.7 0-2.5 1-2.5 2.7v3.3z',
  'M33.8 16.5h9.3v24.7h3.5v6.7h-3.5V56h-7.6v-8.1H24.7v-6.3zm1.7 24.7V25.8l-4.8 15.4z',
  'M26.4 17h18.9v6.9H33.6l-.4 7.2c1.2-.9 2.6-1.3 4.2-1.3 6 0 8.9 3.6 8.9 10.3v5.3c0 6.9-3.7 10.6-10.4 10.6s-10.3-3.6-10.3-10v-3.6h7.7v3.8c0 1.9.9 2.9 2.6 2.9s2.6-1 2.6-2.9v-6c0-2.1-.9-3.1-2.6-3.1-1.4 0-2.3.6-2.8 1.9h-7.6z',
];
/** Two of them side by side are smaller, to fit on the emblem. */
const placed = (i: number, { length }: string): string | undefined =>
  length > 1 ? `translate(${36 + (i - (length - 1) / 2) * 17} 36) scale(.78) translate(-36 -36)` : undefined;

interface GradeBadgeProps {
  nation: Nation | null;
  grade: number;
  className?: string;
}

/** A grade as it is printed on a card: the nation's emblem with the number on it. Square; fills its box. */
export function GradeBadge({ nation, grade, className }: GradeBadgeProps) {
  return (
    <span className={classes(styles.badge, className)} role="img" aria-label={`Grade ${grade}`}>
      <Emblem nation={nation} />
      <svg viewBox="0 0 72 72" aria-hidden="true">
        <g>
          {[...`${grade}`].map((digit, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: the places of a number stay what they are
            <path key={i} d={DIGITS[Number(digit)]} transform={placed(i, `${grade}`)} />
          ))}
        </g>
      </svg>
    </span>
  );
}
