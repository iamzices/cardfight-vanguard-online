import { useState } from 'react';
import { CardFace } from '../../cards/CardFace.tsx';
import { NumberPlate } from '../../cards/NumberPlate.tsx';
import { findCard } from '../../state/pool.ts';
import { Button } from '../../ui/Button.tsx';
import { classes } from '../../ui/classes.ts';
import { PersonaIcon, SoulIcon } from '../../ui/icons.tsx';
import { Backdrop } from '../../world/Backdrop.tsx';
import { YOURS } from './cast.ts';
import shared from './figures.module.css';
import styles from './Riding.module.css';

const LINE = [YOURS.grade0, YOURS.grade1, YOURS.grade2, YOURS.grade3];
const LAST = LINE.length - 1;
const WORDS = [
  'Your starting vanguard.',
  'The old vanguard goes into the soul.',
  'Now you can call grade 2 units.',
  'Twin drive: two checks for every attack.',
  'Persona ride: draw a card, and your front row gets +10,000.',
];

/** Climbing the ride line, and then riding the same name once more. */
export function Riding() {
  const [at, setAt] = useState(0);
  const persona = at > LAST;
  return (
    <div className={shared.figure}>
      <div className={`${shared.stage} ${styles.stage}`} data-nation="keter-sanctuary">
        <Backdrop nation="keter-sanctuary" variant="ground" />
        <ol className={styles.line}>
          {LINE.map((id, grade) => (
            <li
              key={id}
              className={classes(
                styles.step,
                grade <= at && styles.reached,
                grade === Math.min(at, LAST) && styles.current,
              )}
            >
              <CardFace card={findCard(id)!} variant="unit" />
            </li>
          ))}
        </ol>
        <NumberPlate kind="shield" className={styles.soul}>
          <SoulIcon title="Soul" />
          {at}
        </NumberPlate>
      </div>
      <div className={shared.controls}>
        <Button
          look="primary"
          icon={at === LAST ? <PersonaIcon /> : null}
          onClick={() => setAt((at + 1) % WORDS.length)}
        >
          {persona ? 'Again' : at === LAST ? 'Persona ride' : 'Ride'}
        </Button>
        <p className={shared.say} role="status">
          {WORDS[at]}
        </p>
      </div>
    </div>
  );
}
