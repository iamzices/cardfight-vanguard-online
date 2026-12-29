import { type CSSProperties, useState } from 'react';
import { NumberPlate } from '../../cards/NumberPlate.tsx';
import { classes } from '../../ui/classes.ts';
import { CheckIcon, SentinelIcon, ShieldIcon, TriggerIcon } from '../../ui/icons.tsx';
import { amount } from '../../ui/numbers.ts';
import { type GuardSum, odds, scaleFor } from '../core/guard.ts';
import { useGuardHelp } from '../state/context.ts';
import styles from './Meter.module.css';

/** Closer together than this, the odds would run into each other. */
const LEGIBLE = 0.16;

/**
 * Attack against defence. The bar is the defence and has to grow past the attack; behind that stand the marks
 * the attack would reach with one trigger, two triggers and so on, each with its odds, and at the very end an over
 * trigger, which no shield keeps up with. What is still missing and how safe it would be can be seen without
 * calculating anything. Without guard help nothing is said about how likely any trigger is.
 */
export function Meter({ sum }: { sum: GuardSum }) {
  const [explained, setExplained] = useState(false);
  const helped = useGuardHelp();
  const { attack, defence, total, missing, checks, triggerPower, unseen, untouchable } = sum;
  const over = helped ? sum.over : 0;
  const scale = scaleFor({ ...sum, over });
  const at = (value: number): string => `${scale.at(value) * 100}%`;
  const stopped = untouchable || missing === 0;
  const gap = stopped || missing === Number.POSITIVE_INFINITY ? '' : amount(missing);
  // How long the line is, measured in its own font size, so that it always fits the panel.
  const digits = (text: string): number => text.length * 0.47;
  const plate = (n: number): number => Math.max(3, 0.8 + digits(amount(n)));
  const length = plate(attack) + plate(total) + 0.68 * (1.1 + digits(gap)) + 0.6;
  const hasOdds = helped && checks > 0 && !untouchable && scale.spread > LEGIBLE;
  const isOpen = hasOdds || over > 0;
  return (
    <div className={classes(styles.meter, isOpen && explained && styles.explained)}>
      <div className={styles.sum} style={{ '--length': length } as CSSProperties}>
        <NumberPlate kind="attack" key={`attack ${attack}`} className={styles.count}>
          {amount(attack)}
        </NumberPlate>
        <span className={classes('num', styles.gap, stopped && styles.closed)}>
          {stopped && <CheckIcon title="Stopped" />}
          {!stopped && !gap && <SentinelIcon title="Only a perfect guard stops it" />}
          {gap && <ShieldIcon title="Shield still missing" />}
          {gap}
        </span>
        <NumberPlate kind="defence" key={`defence ${total} ${untouchable}`} className={styles.count}>
          {untouchable ? <SentinelIcon title="Cannot be hit" /> : amount(total)}
        </NumberPlate>
      </div>
      <div className={styles.scale} aria-hidden="true">
        <div className={styles.track}>
          <div className={styles.base} style={{ width: untouchable ? '100%' : at(defence) }} />
          {!untouchable && (
            <div
              className={styles.added}
              style={{ left: at(defence), right: `${(1 - scale.at(total)) * 100}%` }}
            />
          )}
        </div>
        {Array.from({ length: checks + 1 }, (_, triggers) => {
          const value = attack + triggers * triggerPower;
          const beaten = untouchable || total > value;
          return (
            <div
              key={value}
              className={classes(styles.mark, beaten && styles.beaten)}
              style={{ left: at(value) }}
            >
              {triggers > 0 && hasOdds && (
                <span className={`num ${styles.odds}`}>{odds(unseen, checks, triggers)}%</span>
              )}
            </div>
          );
        })}
        {over > 0 && (
          <div className={classes(styles.mark, styles.end)}>
            <span className={`num ${styles.odds}`}>
              <TriggerIcon kind="over" />
              {over}%
            </span>
          </div>
        )}
        {isOpen && (
          <span className={`num ${styles.odds} ${styles.unseen}`}>
            <TriggerIcon kind="critical" />
            {unseen.triggers}/{unseen.cards}
          </span>
        )}
      </div>
      {isOpen && (
        <>
          <p className={styles.meaning} aria-live="polite">
            {explained &&
              `${unseen.triggers} of their ${unseen.cards} unseen cards are triggers. The odds are for that many in their drive check. At a red mark the attack gets through, at a green one it does not.${over ? ' An over trigger gets through any shield.' : ''}`}
          </p>
          <button
            type="button"
            className={styles.cover}
            aria-label="What the percentages mean"
            aria-expanded={explained}
            onClick={() => setExplained(!explained)}
          />
        </>
      )}
    </div>
  );
}
