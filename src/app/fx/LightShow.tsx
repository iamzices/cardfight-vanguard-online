import { useEffect, useRef } from 'react';
import { useSettings } from '../state/settings.ts';
import { isCalm } from '../ui/motion.ts';
import { FxCanvas, type Stage } from './canvas.ts';
import styles from './LightShow.module.css';

interface LightShowProps {
  /** Puts the light on its stage. The canvas has its size by then. */
  begin: (stage: Stage, canvas: HTMLCanvasElement) => void;
}

/** Light all over whatever it stands in, played once. People who want no motion get none. */
export function LightShow({ begin }: LightShowProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: it begins once
  useEffect(() => {
    if (isCalm()) return;
    const el = canvas.current!;
    const fx = new FxCanvas(el, () => useSettings.getState().speed);
    // The canvas has to have been laid out first.
    const frame = requestAnimationFrame(() => begin(fx, el));
    return () => {
      cancelAnimationFrame(frame);
      fx.dispose();
    };
  }, []);
  return (
    <div className={styles.show} aria-hidden="true">
      <canvas ref={canvas} />
    </div>
  );
}
