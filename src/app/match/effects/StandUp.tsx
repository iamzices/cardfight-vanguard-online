import type { Frame } from '../core/frame.ts';
import styles from './Effects.module.css';

/** The words with which every match begins, said by both players at once. */
export function StandUp({ frame }: { frame: Frame }) {
  return (
    <p className={styles.standUp} style={{ left: frame.cx, top: frame.cy }} aria-hidden="true">
      <span>Stand up,</span>
      <span>the Vanguard!</span>
    </p>
  );
}
