import type { ReactNode } from 'react';
import { Backdrop } from '../world/Backdrop.tsx';
import styles from './MessagePage.module.css';
import { Page } from './Page.tsx';

interface MessagePageProps {
  /** Name of the screen. */
  title: string;
  /** Name of the browser tab, unless that is the title. */
  tab?: string;
  problem: string;
  /** Why, in a sentence or two, unless the problem says it all. */
  children?: ReactNode;
  /** Ways forward: at least one. */
  actions: ReactNode;
}

/** A whole screen that can only say what is wrong and where to go from here. */
export function MessagePage({ title, tab, problem, children, actions }: MessagePageProps) {
  return (
    <Page nation="dragon-empire" title={title} tab={tab} className={styles.page}>
      <Backdrop nation={null} />
      <div className={styles.message} role="alert">
        <h2>{problem}</h2>
        {children}
        <div className={styles.actions}>{actions}</div>
      </div>
    </Page>
  );
}
