import type { Nation } from '#engine/types.ts';
import { PARTS, partOf } from '../state/pages.ts';
import { href, useRoute } from '../state/router.ts';
import { Ring } from '../world/Ring.tsx';
import styles from './Tabs.module.css';

/**
 * The way around on a phone, along the bottom edge. It is laid out like the table: the vanguard's circle stands in the
 * middle and is where one plays, with plates of steel at both sides.
 */
export function Tabs({ nation }: { nation: Nation }) {
  const part = partOf(useRoute());
  return (
    <nav className={styles.tabs} aria-label="Main">
      {(['decks', 'cards', 'home', 'learn', 'settings'] as const).map((screen) => {
        const isCircle = screen === 'home';
        const here = screen === part || (isCircle && part === 'play');
        return (
          <a
            key={screen}
            href={href({ screen })}
            className={isCircle ? styles.circle : styles.plate}
            aria-current={here ? 'page' : undefined}
          >
            {isCircle && <Ring vanguard={nation} state={here ? 'usable' : 'rest'} />}
            <span>{PARTS[screen]}</span>
          </a>
        );
      })}
    </nav>
  );
}
