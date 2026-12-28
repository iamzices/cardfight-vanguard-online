import type { InputHTMLAttributes } from 'react';
import styles from './field.module.css';

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  label: string;
  onChange: (value: string) => void;
}

/** One line of text with its label above it. */
export function TextField({ label, onChange, ...rest }: TextFieldProps) {
  return (
    <label className={styles.label}>
      {label}
      <span className={styles.box}>
        <input className={styles.input} onChange={(e) => onChange(e.target.value)} {...rest} />
      </span>
    </label>
  );
}
