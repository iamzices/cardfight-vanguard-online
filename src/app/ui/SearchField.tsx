import { useEffect, useLayoutEffect, useRef } from 'react';
import { Button } from './Button.tsx';
import field from './field.module.css';
import { CloseIcon, SearchIcon } from './icons.tsx';
import styles from './SearchField.module.css';

interface SearchFieldProps {
  /** Names the field, for screen readers. */
  label: string;
  value: string;
  onChange: (value: string) => void;
}

/**
 * A search box that answers with every letter typed. The text belongs to the field, and is only written to when
 * something else has changed it. A field that shows whatever the page was last drawn with loses letters: a long list
 * may be put on the page a moment late, together with the text from before the last keys. The slash key leads to it.
 */
export function SearchField({ label, value, onChange }: SearchFieldProps) {
  const input = useRef<HTMLInputElement>(null);
  const typed = useRef(value);
  useLayoutEffect(() => {
    if (value === typed.current) return;
    typed.current = value;
    input.current!.value = value;
  }, [value]);
  useEffect(() => {
    const jump = (event: KeyboardEvent): void => {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
      if (document.activeElement?.matches(':read-write')) return;
      event.preventDefault();
      input.current!.focus();
    };
    window.addEventListener('keydown', jump);
    return () => window.removeEventListener('keydown', jump);
  }, []);
  return (
    <div className={field.box}>
      <SearchIcon className={styles.icon} />
      <input
        ref={input}
        type="search"
        className={`${field.input} ${styles.input}`}
        aria-label={label}
        aria-keyshortcuts="/"
        defaultValue={value}
        onChange={(e) => {
          typed.current = e.target.value;
          onChange(e.target.value);
        }}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="search"
      />
      {value && (
        <Button
          look="quiet"
          icon={<CloseIcon />}
          onClick={() => {
            onChange('');
            input.current?.focus();
          }}
          aria-label="Clear search"
        />
      )}
    </div>
  );
}
