import { useEffect, useState } from 'react';
import { NumberPlate } from '../../cards/NumberPlate.tsx';
import { classes } from '../../ui/classes.ts';
import { CriticalIcon } from '../../ui/icons.tsx';
import { isCalm } from '../../ui/motion.ts';
import { amount, brief } from '../../ui/numbers.ts';
import { CUES } from '../core/cues.ts';
import { time } from '../state/timing.ts';
import styles from './Plate.module.css';

export interface PlateProps {
  value: number;
  /** `attack` and `defence` are the totals of a battle, `shield` what the card adds as a guardian. */
  kind: 'power' | 'shield' | 'attack' | 'defence';
  /** Above or below what is printed on the card. */
  change?: 'up' | 'down';
  /** Shown when it is not the usual 1. */
  critical?: number;
  /** Other cards cover all but the left edge: `left` still fits the number there, `brief` only a short form. */
  squeezed?: 'left' | 'brief';
  /** Milliseconds until whatever changes the number has got here. Until then it stays, and then it counts. */
  arrives?: number;
}

/** What a card is worth right now. It lies over the printed rules and stays upright when the card is turned. */
export function Plate({ value, kind, change, critical, squeezed, arrives = 0 }: PlateProps) {
  const total = kind === 'attack' || kind === 'defence';
  const { shown, goal } = useCount(value, arrives);
  const stars = useCount(critical ?? 1, arrives && arrives + CUES.criticalLater).shown;
  return (
    <span className={classes(styles.place, squeezed && styles.left, total && styles.total)}>
      {/* A new key restarts the little jump that shows the number has changed. */}
      <NumberPlate key={goal} kind={kind} change={change} className={styles.jump}>
        {squeezed === 'brief' ? brief(shown) : amount(shown)}
        {critical !== undefined && stars !== 1 && (
          <span key={stars} className={styles.critical}>
            <CriticalIcon title="Critical" />
            {stars}
          </span>
        )}
      </NumberPlate>
    </span>
  );
}

const STEPS = 8;
const STEP = 30;

/** The number as it is to be seen, and the one it is on its way to. */
function useCount(value: number, arrives: number): { shown: number; goal: number } {
  const [count, setCount] = useState({ shown: value, goal: value });
  const waits = arrives > 0 && !isCalm();
  if (!waits && count.shown !== value) setCount({ shown: value, goal: value });
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new value starts counting from wherever the last one got to, and somebody in a hurry stops it
  useEffect(() => {
    if (!waits || count.goal === value) return;
    const from = count.shown;
    // Small numbers have nothing between them, and large ones are counted in thousands.
    const between = (part: number): number =>
      Math.abs(value - from) < 1000 ? value : Math.round((from + (value - from) * part) / 1000) * 1000;
    let step = 0;
    let timer = setTimeout(function next() {
      step += 1;
      setCount({ shown: step < STEPS ? between(step / STEPS) : value, goal: value });
      if (step < STEPS) timer = setTimeout(next, time(STEP));
    }, time(arrives));
    return () => clearTimeout(timer);
  }, [value, waits]);
  return count;
}
