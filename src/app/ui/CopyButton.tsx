import { useEffect, useRef, useState } from 'react';
import { Button, type ButtonProps } from './Button.tsx';
import styles from './CopyButton.module.css';
import field from './field.module.css';
import { CheckIcon, CopyIcon } from './icons.tsx';

interface CopyButtonProps extends Omit<ButtonProps, 'onClick' | 'icon'> {
  text: string;
}

/** Copies text and says so in place. Where the browser forbids that, it lays the text out ready to be copied. */
export function CopyButton({ text, children, ...rest }: CopyButtonProps) {
  const [state, setState] = useState<'idle' | 'copied' | 'refused'>('idle');
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (state === 'refused') input.current?.select();
    if (state !== 'copied') return;
    const timer = setTimeout(() => setState('idle'), 2000);
    return () => clearTimeout(timer);
  }, [state]);
  if (state === 'refused')
    return (
      <span className={field.box}>
        <input
          ref={input}
          className={field.input}
          value={text}
          readOnly
          aria-label="Text to copy"
          onFocus={(e) => e.target.select()}
        />
      </span>
    );
  const isCopied = state === 'copied';
  const copy = (): void => {
    // Older browsers and pages without https have no clipboard to write to.
    (navigator.clipboard?.writeText(text) ?? Promise.reject()).then(
      () => setState('copied'),
      () => setState('refused'),
    );
  };
  return (
    <Button
      {...rest}
      onClick={copy}
      icon={isCopied ? <CheckIcon /> : <CopyIcon />}
      aria-live="polite"
      aria-label={isCopied ? 'Copied' : rest['aria-label']}
    >
      {children && (
        <span className={styles.words}>
          <span hidden={isCopied}>{children}</span>
          <span hidden={!isCopied}>Copied</span>
        </span>
      )}
    </Button>
  );
}
