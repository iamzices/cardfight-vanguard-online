import type { CSSProperties } from 'react';
import styles from './Embers.module.css';

/** Its place in percent, its size in pixels, the seconds it takes and has had already, and where it drifts to. */
const ember = (left: number, width: number, time: number, had: number, sway: number, bright: number) =>
  ({
    left: `${left}%`,
    width,
    animationDuration: `${time}s`,
    animationDelay: `${-had}s`,
    '--sway': `${sway}vw`,
    '--bright': bright,
  }) as CSSProperties;
/** No two of them alike. */
const EMBERS = [
  ember(33, 2, 12.9, 0.9, 5.8, 0.41),
  ember(58, 4, 11.1, 1.6, -1.5, 0.49),
  ember(55, 2, 17.3, 2.4, -5, 0.73),
  ember(93, 4, 14.9, 0.9, -5, 0.68),
  ember(15, 3, 10.4, 2.2, -3.4, 0.84),
  ember(19, 4, 14.7, 3.6, -7.2, 0.78),
  ember(56, 4, 11.1, 12.9, -1.3, 0.54),
  ember(58, 3, 12.6, 4.7, -5.8, 0.82),
  ember(10, 3, 14.3, 16.6, 4.1, 0.52),
  ember(96, 2, 14.1, 3.1, -2.8, 0.91),
  ember(42, 5, 9.8, 10.6, 5.2, 0.84),
  ember(35, 3, 14.9, 11, -0.8, 0.85),
  ember(93, 3, 16, 1.2, 4.2, 0.54),
  ember(57, 5, 17.2, 5.4, -2.1, 0.75),
  ember(4, 3, 12.6, 11.6, -0.1, 0.48),
  ember(30, 5, 11.5, 7.4, 6.7, 0.4),
];

/**
 * Glowing dust that rises through the dark, in the light of the nearest nation. Costs no more than a few moving layers.
 */
export function Embers() {
  return (
    <div className={styles.embers} aria-hidden="true">
      {EMBERS.map((style, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: they never change places
        <i key={i} style={style} />
      ))}
    </div>
  );
}
