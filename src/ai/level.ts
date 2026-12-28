/**
 * How well the computer plays. A file of its own, so that a screen can offer the choice without loading the computer.
 */
export const LEVELS = ['easy', 'normal', 'hard'] as const;
export type Level = (typeof LEVELS)[number];
