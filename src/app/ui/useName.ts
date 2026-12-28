import { useState } from 'react';

/** For a field that a name is typed in. It may stand empty for a moment, but an empty name is never handed on. */
export function useName(name: string, onChange: (name: string) => void) {
  const [typed, setTyped] = useState<string | null>(null);
  return {
    value: typed ?? name,
    onChange: (text: string): void => {
      setTyped(text);
      if (text.trim()) onChange(text.trim());
    },
    onBlur: (): void => setTyped(null),
  };
}
