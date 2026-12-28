import { type ReactNode, useState } from 'react';
import { CardBack, CardFace } from '../../cards/CardFace.tsx';
import { findCard } from '../../state/pool.ts';
import { Button } from '../../ui/Button.tsx';
import { CounterBlastIcon, EnergyIcon, SoulBlastIcon } from '../../ui/icons.tsx';
import styles from './Costs.module.css';
import { YOURS } from './cast.ts';

const DAMAGE = [YOURS.draw, YOURS.grade1, YOURS.attacker, YOURS.second];
const SOUL = [YOURS.grade0, YOURS.grade1, YOURS.grade2];
const MOST_ENERGY = 10;

/** The three things abilities are paid with, each with a way to spend it and a way to get it back. */
export function Costs() {
  const [faceUp, setFaceUp] = useState(DAMAGE.length);
  const [soul, setSoul] = useState(SOUL.length);
  const [energy, setEnergy] = useState(6);
  return (
    <div className={styles.costs}>
      <Purse
        term="Counter-Blast"
        icon={<CounterBlastIcon />}
        spend={{ label: 'Counter-Blast 1', run: () => setFaceUp(faceUp - 1), can: faceUp >= 1 }}
        gain={{ label: 'Counter-Charge 1', run: () => setFaceUp(faceUp + 1), can: faceUp < DAMAGE.length }}
      >
        {DAMAGE.map((id, i) => {
          const shown = i < faceUp;
          return (
            <span key={shown ? id : `${id} face down`} className={`${styles.card} ${styles.lying}`}>
              {shown ? <CardFace card={findCard(id)!} variant="unit" /> : <CardBack />}
            </span>
          );
        })}
      </Purse>
      <Purse
        term="Soul-Blast"
        icon={<SoulBlastIcon />}
        spend={{ label: 'Soul-Blast 1', run: () => setSoul(soul - 1), can: soul >= 1 }}
        gain={{ label: 'Soul-Charge 1', run: () => setSoul(soul + 1), can: soul < SOUL.length }}
      >
        {SOUL.slice(0, soul).map((id) => (
          <span key={id} className={styles.card}>
            <CardFace card={findCard(id)!} variant="unit" />
          </span>
        ))}
      </Purse>
      <Purse
        term="Energy-Blast"
        icon={<EnergyIcon />}
        spend={{ label: 'Energy-Blast 3', run: () => setEnergy(energy - 3), can: energy >= 3 }}
        gain={{
          label: 'Energy-Charge 3',
          run: () => setEnergy(Math.min(MOST_ENERGY, energy + 3)),
          can: energy < MOST_ENERGY,
        }}
      >
        <span className={`${styles.energy} num`} role="status">
          {energy}
        </span>
        <span className={styles.pips} aria-hidden="true">
          {Array.from({ length: MOST_ENERGY }, (_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: ten identical marks
            <span key={i} className={i < energy ? styles.full : ''} />
          ))}
        </span>
      </Purse>
    </div>
  );
}

interface Move {
  label: string;
  run: () => void;
  can: boolean;
}

interface PurseProps {
  term: string;
  icon: ReactNode;
  spend: Move;
  gain: Move;
  children: ReactNode;
}

function Purse({ term, icon, spend, gain, children }: PurseProps) {
  return (
    <section className={styles.purse} aria-label={term}>
      <div className={styles.contents}>{children}</div>
      <Button icon={icon} onClick={spend.run} disabled={!spend.can}>
        {spend.label}
      </Button>
      <Button look="quiet" onClick={gain.run} disabled={!gain.can}>
        {gain.label}
      </Button>
    </section>
  );
}
