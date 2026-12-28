import { useState } from 'react';
import { TRIGGER_RATE } from '#engine/deck.ts';
import { CardFace } from '../../cards/CardFace.tsx';
import { NumberPlate } from '../../cards/NumberPlate.tsx';
import { findCard } from '../../state/pool.ts';
import { Button } from '../../ui/Button.tsx';
import { classes } from '../../ui/classes.ts';
import { PowerIcon, ShieldIcon, TriggerIcon } from '../../ui/icons.tsx';
import { amount } from '../../ui/numbers.ts';
import { Backdrop } from '../../world/Backdrop.tsx';
import { THEIRS, YOURS } from './cast.ts';
import shared from './figures.module.css';
import styles from './Guarding.module.css';

const HAND = [YOURS.booster, YOURS.grade1, YOURS.heal, YOURS.draw, YOURS.sentinel];
const TRIGGER = 10_000;

const powerOf = (id: string): number => findCard(id)?.power ?? 0;
const shieldOf = (id: string): number => findCard(id)?.shield ?? 0;
const sum = (parts: number[]): number => parts.reduce((a, b) => a + b, 0);

/** What the longest bar stands for: every shield in hand on top of the vanguard. */
const LONGEST = sum([powerOf(YOURS.grade3), ...HAND.map(shieldOf)]);

/** An attack to stop: choose what to guard with, watch the sum, then let the drive checks happen. */
export function Guarding() {
  const [guards, setGuards] = useState<string[]>([]);
  /** Whether each of their two drive checks found a trigger, once the attack has gone through. */
  const [checks, setChecks] = useState<boolean[] | null>(null);

  const perfect = guards.includes(YOURS.sentinel);
  const attackers = [THEIRS.vanguard, THEIRS.booster].map(powerOf);
  const triggers = (checks ?? []).filter(Boolean).map(() => TRIGGER);
  const attack = [...attackers, ...triggers];
  const defence = [powerOf(YOURS.grade3), ...guards.map(shieldOf)];
  const ahead = sum(defence) - sum(attack);
  const hits = !perfect && ahead <= 0;

  return (
    <div className={shared.figure}>
      <div className={`${shared.stage} ${styles.stage}`}>
        <div className={styles.half} data-nation="dragon-empire">
          <Backdrop nation="dragon-empire" variant="ground" />
          <div className={styles.fighters}>
            {[THEIRS.vanguard, THEIRS.booster].map((id) => (
              <div key={id} className={styles.fighter}>
                <span className={shared.card}>
                  <CardFace card={findCard(id)!} variant="unit" />
                </span>
                <NumberPlate kind="power" className={shared.plate}>
                  {amount(powerOf(id))}
                </NumberPlate>
              </div>
            ))}
            {checks && (
              <ul className={styles.checks} aria-label="Drive checks">
                {checks.map((found, i) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: the first and the second check
                  <li key={i} className={found ? styles.found : ''}>
                    {found ? <TriggerIcon kind="front" title="Trigger" /> : null}
                    <span className="num">{found ? `+${amount(TRIGGER)}` : '–'}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <Bar parts={attack} side="attack" />
        </div>
        <div className={styles.half} data-nation="keter-sanctuary">
          <Backdrop nation="keter-sanctuary" variant="ground" />
          <Bar parts={defence} side="guard" endless={perfect} />
          <ul className={styles.hand} aria-label="Your hand">
            {HAND.map((id) => {
              const card = findCard(id)!;
              const on = guards.includes(id);
              return (
                <li key={id}>
                  <button
                    type="button"
                    className={styles.guard}
                    aria-pressed={on}
                    disabled={checks !== null}
                    onClick={() => setGuards(on ? guards.filter((g) => g !== id) : [...guards, id])}
                  >
                    <span className={shared.card}>
                      <CardFace card={card} variant="unit" />
                    </span>
                    <NumberPlate kind={on ? 'defence' : 'shield'} className={shared.plate}>
                      {card.sentinel ? '∞' : amount(shieldOf(id))}
                    </NumberPlate>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      <div className={shared.controls}>
        {checks ? (
          <Button
            look="primary"
            onClick={() => {
              setChecks(null);
              setGuards([]);
            }}
          >
            Again
          </Button>
        ) : (
          <Button
            look="primary"
            onClick={() => setChecks([Math.random() < TRIGGER_RATE, Math.random() < TRIGGER_RATE])}
          >
            {guards.length ? 'Guard' : 'No guard'}
          </Button>
        )}
        <p className={shared.say} role="status">
          {hits
            ? ahead === 0
              ? 'Hit. A tie goes to the attacker.'
              : checks
                ? 'Hit. You take damage.'
                : 'This would hit.'
            : checks
              ? 'Stopped.'
              : perfect
                ? 'Stopped, whatever they check.'
                : ahead <= TRIGGER
                  ? 'Stopped, unless they check a trigger.'
                  : ahead <= 2 * TRIGGER
                    ? 'Stopped, unless they check two triggers or an over trigger.'
                    : 'Stopped, unless they check an over trigger.'}
        </p>
      </div>
    </div>
  );
}

interface BarProps {
  parts: number[];
  side: 'attack' | 'guard';
  /** Beyond any number. */
  endless?: boolean;
}

/** A total made of its parts, so that both sides of a battle can be compared at a glance. */
function Bar({ parts, side, endless = false }: BarProps) {
  const total = sum(parts);
  return (
    <div className={classes(styles.bar, styles[side])}>
      <NumberPlate kind={side === 'attack' ? 'attack' : 'defence'} className={styles.total}>
        {side === 'attack' ? <PowerIcon title="Attack" /> : <ShieldIcon title="Defence" />}
        {endless ? '∞' : amount(total)}
      </NumberPlate>
      <div className={styles.track} aria-hidden="true">
        {parts.map((size, i) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: parts only ever join or leave at the end
            key={i}
            style={{ width: `${(size / LONGEST) * 100}%` }}
          />
        ))}
      </div>
    </div>
  );
}
