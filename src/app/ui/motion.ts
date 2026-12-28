/** What is moved by script instead of by styles. */

const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
/** Whether the player has asked the system for as little motion as possible. */
export const isCalm = (): boolean => calm.matches;

/** The same as `--ease-out`. */
export const EASE_OUT = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
