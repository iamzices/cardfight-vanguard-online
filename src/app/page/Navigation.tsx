import { NAME } from '../name.ts';
import { PARTS, partOf } from '../state/pages.ts';
import { href, useRoute } from '../state/router.ts';
import { SettingsIcon } from '../ui/icons.tsx';
import { Logo } from '../world/Logo.tsx';
import styles from './Navigation.module.css';

/** The way around: a line of links along the top. Phones have `Tabs` instead. */
export function Navigation({ logo = true }: { logo?: boolean }) {
  const part = partOf(useRoute());
  return (
    <nav className={styles.nav} aria-label="Main">
      {logo && (
        <a href={href({ screen: 'home' })} className={styles.logo} aria-label={`${NAME}, home`}>
          <Logo />
        </a>
      )}
      <div className={styles.places}>
        {(['play', 'learn', 'cards', 'decks', 'about'] as const).map((screen) => (
          <a
            key={screen}
            href={href({ screen })}
            className={styles.place}
            aria-current={screen === part ? 'page' : undefined}
          >
            {PARTS[screen]}
          </a>
        ))}
      </div>
      <a
        href={href({ screen: 'settings' })}
        className={`${styles.place} ${styles.settings}`}
        aria-current={part === 'settings' ? 'page' : undefined}
        aria-label={PARTS.settings}
      >
        <SettingsIcon className={styles.icon} />
      </a>
    </nav>
  );
}
