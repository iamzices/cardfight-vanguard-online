import type { Nation } from '#engine/types.ts';
import { GradeBadge } from '../cards/GradeBadge.tsx';
import { TRIGGER_KINDS } from '../cards/names.ts';
import { classes } from '../ui/classes.ts';
import { OrderIcon, TriggerIcon } from '../ui/icons.tsx';
import styles from './DeckFigures.module.css';
import type { DeckStats } from './stats.ts';

/** Shown even when a deck has none of them. */
const GRADES = [1, 2, 3];

interface CurveProps {
  nation: Nation;
  stats: DeckStats;
  /** Height of the highest bar in pixels. */
  tallest?: number;
  /** For narrow places: smaller signs, and one for orders in place of the word. */
  small?: boolean;
}

/** How many cards of each grade a deck has. Every value is written out, so that it need not be seen. */
export function Curve({ nation, stats, tallest = 96, small = false }: CurveProps) {
  const columns = [
    ...stats.byGrade
      .map((n, grade) => ({ grade, n }))
      .filter(({ grade, n }) => n > 0 || GRADES.includes(grade)),
    ...(stats.orders > 0 ? [{ grade: null, n: stats.orders }] : []),
  ];
  const most = Math.max(1, ...columns.map(({ n }) => n));
  return (
    <dl className={classes(styles.curve, small && styles.small)}>
      {columns.map(({ grade, n }) => (
        <div key={grade} className={styles.column}>
          <dt className={styles.grade}>
            {grade !== null ? (
              <GradeBadge nation={nation} grade={grade} className={styles.badge} />
            ) : small ? (
              <OrderIcon title="Orders" className={styles.badge} />
            ) : (
              'Orders'
            )}
          </dt>
          <dd className={`${styles.value} num`}>
            {n}
            <span
              aria-hidden="true"
              className={styles.bar}
              style={{ height: Math.max(2, Math.round((n / most) * tallest)) }}
            />
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** The grade curve and the trigger mix of a deck. */
export function DeckFigures({ nation, stats }: { nation: Nation; stats: DeckStats }) {
  return (
    <div className={styles.figures}>
      <figure>
        <figcaption className={`${styles.caption} label`}>Grades</figcaption>
        <Curve nation={nation} stats={stats} />
      </figure>
      <figure>
        <figcaption className={`${styles.caption} label`}>Triggers</figcaption>
        <dl className={styles.mix}>
          {TRIGGER_KINDS.filter((kind) => stats.byTrigger[kind] > 0).map((kind) => (
            <div key={kind} className={styles.row}>
              <dt className={styles.kind}>{kind}</dt>
              <dd className={styles.run}>
                <span className={styles.icons} aria-hidden="true">
                  {Array.from({ length: stats.byTrigger[kind] }, (_, i) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: identical marks in a row
                    <TriggerIcon key={i} kind={kind} />
                  ))}
                </span>
                <span className="num">{stats.byTrigger[kind]}</span>
              </dd>
            </div>
          ))}
        </dl>
      </figure>
    </div>
  );
}
