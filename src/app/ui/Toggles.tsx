import type { ReactNode } from 'react';
import { Button } from './Button.tsx';
import styles from './Toggles.module.css';

/** Switches that belong together. */
export function Toggles({ label, children }: { label: string; children: ReactNode }) {
  return (
    <fieldset className={styles.toggles}>
      <legend className="visually-hidden">{label}</legend>
      {children}
    </fieldset>
  );
}

interface ToggleProps {
  on: boolean;
  /** Needed when the content is not a word. */
  label?: string;
  onClick: () => void;
  children: ReactNode;
}

export function Toggle({ on, label, onClick, children }: ToggleProps) {
  return (
    <Button
      size="s"
      className={styles.toggle}
      aria-pressed={on}
      aria-label={label}
      title={label}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}
