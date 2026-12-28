import type { ReactNode } from 'react';
import styles from './Switch.module.css';

interface SwitchProps {
  label: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/** Something that is on or off. */
export function Switch({ label, checked, onChange }: SwitchProps) {
  return (
    <label className={styles.switch}>
      <span className={styles.label}>{label}</span>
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
