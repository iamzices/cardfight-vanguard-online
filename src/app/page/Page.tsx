import type { ReactNode } from 'react';
import type { Nation } from '#engine/types.ts';
import { goBack, type Route } from '../state/router.ts';
import { Button } from '../ui/Button.tsx';
import { classes } from '../ui/classes.ts';
import { BackIcon } from '../ui/icons.tsx';
import { Navigation } from './Navigation.tsx';
import styles from './Page.module.css';
import { Tabs } from './Tabs.tsx';
import { Title } from './Title.tsx';

interface PageProps {
  /** Whose colours the page is in. */
  nation: Nation;
  /** Name of the screen, in the bar at the top. The start page has the logo instead. */
  title?: string;
  /** Name of the browser tab, unless that is the title. */
  tab?: string;
  /**
   * Where Back leads on phones for whoever has come from outside of the site. Phones leave out the navigation where a
   * single task needs the whole screen.
   */
  back?: Route;
  /** Turned off where the screen itself shows the logo. */
  logo?: boolean;
  className?: string;
  children: ReactNode;
}

/** The outer frame of every screen except the match. */
export function Page({ nation, title, tab = title, back, logo, className, children }: PageProps) {
  return (
    <div
      className={classes(styles.page, back && styles.focused, title && styles.titled)}
      data-nation={nation}
    >
      <header className={styles.bar}>
        {back && (
          <Button
            look="quiet"
            className={styles.back}
            icon={<BackIcon />}
            onClick={() => goBack(back)}
            aria-label="Back"
          />
        )}
        <Navigation logo={logo} />
        {title && (
          <Title tab={tab} className={styles.title}>
            {title}
          </Title>
        )}
      </header>
      {/* The focus may start in the middle of it. A screen reader then says first where that is. */}
      <main className={className} aria-label={tab}>
        {children}
      </main>
      <Tabs nation={nation} />
    </div>
  );
}
