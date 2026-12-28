import styles from './Ward.module.css';

/** Half the width of one hexagon. All of them stand upright, with two sides on the left and the right. */
const HALF = 10;
const LONG = HALF * 1.1547;
const cell = (x: number, y: number): string =>
  `M${x} ${y - LONG}l${HALF} ${LONG / 2}v${LONG}l${-HALF} ${LONG / 2}l${-HALF} ${-LONG / 2}v${-LONG}z`;
/** One in the middle and six around it, as they close in the light of a perfect guard. */
const WALL = [
  [0, 0],
  ...[0, 1, 2, 3, 4, 5].map((i) => {
    const angle = (i * Math.PI) / 3;
    return [Math.cos(angle) * 2 * HALF, Math.sin(angle) * 2 * HALF];
  }),
]
  .map(([x, y]) => cell(x!, y!))
  .join('');

/** Stands before a unit that nothing can hit, for as long as the battle lasts. */
export function Ward() {
  return (
    <svg className={styles.ward} viewBox="-32 -32 64 64" aria-hidden="true">
      <path d={WALL} />
    </svg>
  );
}
