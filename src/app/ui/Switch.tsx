import type { ReactNode } from 'react';
import styles from './Switch.module.css';

interface SwitchProps {
  label: ReactNode;
  /** What it is about, where the label does not say it all. */
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/** Something that is on or off. */
export function Switch({ label, hint, checked, onChange }: SwitchProps) {
  return (
    <label className={styles.switch}>
      <span className={styles.label}>
        {label}
        {hint && <span className={styles.hint}>{hint}</span>}
      </span>
      <span className={styles.track}>
        <input
          type="checkbox"
          className="visually-hidden"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span className={styles.thumb} />
      </span>
    </label>
  );
}
