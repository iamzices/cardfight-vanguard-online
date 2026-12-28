import type { ReactNode } from 'react';
import type { Nation } from '#engine/types.ts';
import { NationBar } from '../world/NationBar.tsx';
import { NATION_INFO } from '../world/nations.ts';
import styles from './NationRow.module.css';
import tiles from './tiles.module.css';

/** A nation's bar with its decks or vanguards lined up under it. */
export function NationRow({ nation, children }: { nation: Nation; children: ReactNode }) {
  return (
    <section className={styles.row} data-nation={nation} aria-label={NATION_INFO[nation].title}>
      <h2 className={styles.title}>
        <NationBar nation={nation} />
      </h2>
      <ul className={tiles.tiles} data-arrows>
        {children}
      </ul>
    </section>
  );
}
