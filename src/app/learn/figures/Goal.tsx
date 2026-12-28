import { useState } from 'react';
import { CardFace } from '../../cards/CardFace.tsx';
import { findCard } from '../../state/pool.ts';
import { Button } from '../../ui/Button.tsx';
import { classes } from '../../ui/classes.ts';
import { Backdrop } from '../../world/Backdrop.tsx';
import { Ring } from '../../world/Ring.tsx';
import { THEIRS } from './cast.ts';
import shared from './figures.module.css';
import styles from './Goal.module.css';

const DAMAGE = [THEIRS.grade2, THEIRS.booster, THEIRS.draw, THEIRS.other, THEIRS.heal, THEIRS.critical];
const LIMIT = DAMAGE.length;

/** Six hits on the other vanguard, one tap each. */
export function Goal() {
  const [taken, setTaken] = useState(0);
  return (
    <div className={shared.figure}>
      <div className={`${shared.stage} ${styles.stage}`} data-nation="dragon-empire">
        <Backdrop nation="dragon-empire" variant="ground" />
        <div className={styles.target}>
          <span className={styles.ring}>
            <Ring vanguard="dragon-empire" state={taken === LIMIT ? 'dim' : 'target'} />
          </span>
          <div key={taken} className={classes(styles.vanguard, taken > 0 && styles.struck)}>
            <CardFace card={findCard(THEIRS.vanguard)!} variant="unit" />
          </div>
        </div>
        <ol className={styles.zone} aria-label="Damage zone">
          {DAMAGE.map((id, i) => (
            <li key={id} className={styles.slot}>
              {i < taken ? (
                <span className={styles.damage}>
                  <CardFace card={findCard(id)!} variant="unit" />
                </span>
              ) : (
                <span className="num">{i + 1}</span>
              )}
            </li>
          ))}
        </ol>
      </div>
      <div className={shared.controls}>
        <Button look="primary" onClick={() => setTaken(taken === LIMIT ? 0 : taken + 1)}>
          {taken === LIMIT ? 'Again' : 'Attack'}
        </Button>
        <p className={shared.say} role="status">
          {taken === LIMIT ? 'Six damage. You win.' : `${taken} damage`}
        </p>
      </div>
    </div>
  );
}
