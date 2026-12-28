import type { CSSProperties } from 'react';

/** Tells the styles how many are before it, for things that enter one after the other. */
export const nth = (i: number): CSSProperties => ({ '--nth': i }) as CSSProperties;
