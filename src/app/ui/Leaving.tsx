import { type ReactElement, useEffect, useState } from 'react';

interface LeavingProps {
  /**
   * Milliseconds until it has left. No less than its styles take, which know by `[data-leaving]` that it is on its way.
   */
  ms?: number;
  children: ReactElement | null | false;
}

/** Keeps something on screen until it has left the way it came, although its owner has already taken it away. */
export function Leaving({ ms = 180, children }: LeavingProps) {
  const [shown, setShown] = useState(children);
  if (children && shown !== children) setShown(children);
  const gone = !children;
  useEffect(() => {
    if (!gone) return;
    const timer = setTimeout(() => setShown(null), ms);
    return () => clearTimeout(timer);
  }, [gone, ms]);
  const present = children || shown;
  return (
    present && (
      <div style={{ display: 'contents' }} data-leaving={gone || undefined} inert={gone}>
        {present}
      </div>
    )
  );
}
