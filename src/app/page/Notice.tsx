import type { ReactNode } from 'react';
import { WarningIcon } from '../ui/icons.tsx';
import styles from './Notice.module.css';

interface NoticeProps {
  title: string;
  /** What happened and what to do about it, where the title does not say it all. */
  children?: ReactNode;
  /** Ways forward: at least one. */
  actions: ReactNode;
}

/** Something went wrong or is missing: what, and what to do next. */
export function Notice({ title, children, actions }: NoticeProps) {
  return (
    <div className={styles.notice} role="alert">
      <WarningIcon className={styles.icon} />
      <div className={styles.text}>
        <h2 className={styles.title}>{title}</h2>
        {children}
      </div>
      <div className={styles.actions}>{actions}</div>
    </div>
  );
}
