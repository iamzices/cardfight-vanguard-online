import type { ReactNode } from 'react';
import { classes } from '../ui/classes.ts';
import styles from './symbols.module.css';

/*
 * The coloured signs that only occur inside the rules text, in the size of the text around them. All of them are
 * words to a screen reader.
 */

/** The three kinds of ability, each on its own colour. */
export type AbilityType = 'AUTO' | 'ACT' | 'CONT';
export const AbilityLabel = ({ type }: { type: AbilityType }) => (
  <span className={classes(styles.label, styles[type])}>{type}</span>
);

export const TurnLimit = ({ n }: { n: string }) => (
  <span className={`${styles.label} ${styles.turn}`}>
    <span aria-hidden="true">{n}/Turn</span>
    <span className="visually-hidden">{n === '1' ? 'once' : `${n} times`} a turn</span>
  </span>
);

/** How many G units have to be face up. */
export const GenerationBreak = ({ n }: { n: string }) => (
  <span className={styles.strides}>
    <span className="visually-hidden">Generation Break {n}</span>
    <span className={styles.gb} aria-hidden="true">
      GB
    </span>
    <span className={styles.plate} aria-hidden="true">
      {n}
    </span>
  </span>
);

/** The upright plate in front of everything that has to be paid. */
export const CostSign = () => (
  <span className={styles.cost}>
    <span>COST</span>
  </span>
);

export type CircleLetter = 'V' | 'R' | 'G';
export const CIRCLE_NAMES: Record<CircleLetter, string> = {
  V: 'Vanguard circle',
  R: 'Rear-guard circle',
  G: 'Guardian circle',
};

const CIRCLES = {
  // A six-pointed gear.
  V: (
    <>
      <path
        d="M12 .4L15.7 5.3 22.1 6.2 19.7 12 22.1 17.8 15.7 18.7 12 23.6 8.3 18.7 1.9 17.8 4.3 12 1.9 6.2 8.3 5.3z"
        fill="#f7b52b"
        stroke="#4a1d00"
        strokeWidth=".8"
      />
      <path d="M12 4.2L18.8 8.1V15.9L12 19.8 5.2 15.9V8.1z" fill="#d9541e" />
      <path d="M12 5.7L17.5 8.8V15.2L12 18.3 6.5 15.2V8.8z" fill="#120a06" />
    </>
  ),
  // A round shield with a point to each side.
  R: (
    <>
      <circle cx="12" cy="12" r="9.2" fill="#3f8f22" stroke="#12300a" strokeWidth=".9" />
      <path
        d="M12 .4L15.8 8.2 23.6 12 15.8 15.8 12 23.6 8.2 15.8 .4 12 8.2 8.2z"
        fill="#f3cf3c"
        stroke="#3d2f00"
        strokeWidth=".7"
      />
      <path d="M12 4.3L18.3 7.9 19.7 12 18.3 16.1 12 19.7 5.7 16.1 4.3 12 5.7 7.9z" fill="#0d0f06" />
    </>
  ),
  // Three arms that close around the letter.
  G: (
    <>
      <circle cx="12" cy="11.4" r="9.2" fill="#2b2146" stroke="#8c7fc0" strokeWidth=".9" />
      <path
        d="M.4 3.8H23.6L19 8 14.6 16.5 12 23.8 9.4 16.5 5 8z"
        fill="#ecc93a"
        stroke="#3d2f00"
        strokeWidth=".7"
      />
      <path d="M5.4 6.2H18.6L17.2 11.8 12 18.8 6.8 11.8z" fill="#0c0a12" />
    </>
  ),
} satisfies Record<CircleLetter, ReactNode>;

export const CircleSign = ({ letter }: { letter: CircleLetter }) => (
  <svg viewBox="0 0 24 24" className={styles.circle} role="img" aria-label={CIRCLE_NAMES[letter]}>
    {CIRCLES[letter]}
    <text x="12" y={letter === 'G' ? 14.6 : 16.1}>
      {letter}
    </text>
  </svg>
);

export type Resource = 'Counter' | 'Soul' | 'Energy';

/** `Counter-Blast 1` and its kin: the letter in its frame, what is done with it, and how many. */
export function ResourceSign({
  resource,
  verb,
  n,
}: {
  resource: Resource;
  verb: 'Blast' | 'Charge';
  n?: string;
}) {
  return (
    <span className={classes(styles.resource, styles[resource], styles[verb])}>
      <span className="visually-hidden">
        {resource}-{verb} {n}
      </span>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {resource === 'Soul' ? (
          <circle cx="12" cy="12" r="10.4" />
        ) : (
          <path d="M12 1L21.5 6.5V17.5L12 23 2.5 17.5V6.5z" />
        )}
        <text x="12" y="17.3">
          {resource[0]}
        </text>
      </svg>
      <span className={styles.verb} aria-hidden="true">
        {verb}
      </span>
      {n && (
        <span className={styles.count} aria-hidden="true">
          {n}
        </span>
      )}
    </span>
  );
}
