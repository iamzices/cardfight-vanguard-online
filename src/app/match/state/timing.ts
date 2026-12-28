import { useSettings } from '../../state/settings.ts';
import { isCalm } from '../../ui/motion.ts';

/** Milliseconds for a motion: shorter at higher speed, and next to nothing for people who want no motion. */
export const time = (ms: number): number => (isCalm() ? 1 : ms / useSettings.getState().speed);
