import type { Beat } from '#engine';
import { DamageIcon } from '../../ui/icons.tsx';
import { type Layout, placeOf } from '../core/layout.ts';
import styles from './Effects.module.css';

type OutcomeBeat = Extract<Beat, { t: 'outcome' }>;

/** The damage an attack does, at the instant it lands. Everything else about it is light and motion. */
export function Outcome({ layout, beat }: { layout: Layout; beat: OutcomeBeat }) {
  if (!beat.damage) return null;
  return beat.hits.map((uid) => {
    const at = placeOf(layout, uid);
    return (
      at && (
        <span
          key={uid}
          className={`num ${styles.force}`}
          style={{ left: at.x, top: at.y }}
          aria-hidden="true"
        >
          <DamageIcon />
          {beat.damage}
        </span>
      )
    );
  });
}
