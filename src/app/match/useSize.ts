import { type RefObject, useLayoutEffect, useState } from 'react';
import type { Size } from './core/frame.ts';

/** The size of the screen area, and how much of it a phone's notch and home bar take away. */
export function useSize(root: RefObject<HTMLElement | null>): Size | null {
  const [size, setSize] = useState<Size | null>(null);
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const measure = (): void => {
      const css = getComputedStyle(el);
      const inset = {
        top: Number.parseFloat(css.getPropertyValue('padding-top')) || 0,
        right: Number.parseFloat(css.getPropertyValue('padding-right')) || 0,
        bottom: Number.parseFloat(css.getPropertyValue('padding-bottom')) || 0,
        left: Number.parseFloat(css.getPropertyValue('padding-left')) || 0,
      };
      setSize({ width: el.clientWidth, height: el.clientHeight, inset });
    };
    measure();
    const watcher = new ResizeObserver(measure);
    watcher.observe(el);
    return () => watcher.disconnect();
  }, [root]);
  return size;
}
