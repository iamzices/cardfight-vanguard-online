import { useState } from 'react';
import { lookUp } from '../../cards/glossary.ts';
import { Button } from '../../ui/Button.tsx';
import { YOURS } from './cast.ts';
import shared from './figures.module.css';
import { MiniTable, type Piece, SPOTS, type Spot } from './MiniTable.tsx';
import styles from './TheTable.module.css';

const PIECES: Piece[] = [
  { key: 'soul', card: YOURS.grade2, at: 'soul' },
  { key: 'v', card: YOURS.grade3, at: 'V' },
  { key: 'fl', card: YOURS.attacker, at: 'FL' },
  { key: 'fr', card: YOURS.grade2, at: 'FR' },
  { key: 'bl', card: YOURS.grade1, at: 'BL' },
  { key: 'bc', card: YOURS.booster, at: 'BC' },
  { key: 'br', card: YOURS.second, at: 'BR' },
  { key: 'd1', card: YOURS.draw, at: 'damage1' },
  { key: 'd2', card: YOURS.grade1, at: 'damage2' },
  { key: 'd3', card: YOURS.attacker, at: 'damage3' },
  { key: 'ride', card: YOURS.grade3, at: 'ride', down: true },
  { key: 'deck', card: YOURS.grade3, at: 'deck', down: true },
  { key: 'drop', card: YOURS.grade0, at: 'drop' },
  { key: 'h1', card: YOURS.heal, at: 'hand2' },
  { key: 'h2', card: YOURS.sentinel, at: 'hand3' },
  { key: 'h3', card: YOURS.grade1, at: 'hand4' },
];

/** Places that can be tapped, from one spot to another, each explained by the glossary. */
const PLACES: { term: string; label: string; from: Spot; to: Spot }[] = [
  { term: 'Vanguard', label: 'Vanguard', from: 'V', to: 'V' },
  { term: 'Front row', label: 'Front row, left', from: 'FL', to: 'FL' },
  { term: 'Front row', label: 'Front row, right', from: 'FR', to: 'FR' },
  { term: 'Back row', label: 'Back row', from: 'BL', to: 'BR' },
  { term: 'Damage zone', label: 'Damage zone', from: 'damage1', to: 'damage4' },
  { term: 'Ride deck', label: 'Ride deck', from: 'ride', to: 'ride' },
  { term: 'Main deck', label: 'Main deck', from: 'deck', to: 'deck' },
  { term: 'Drop', label: 'Drop', from: 'drop', to: 'drop' },
  { term: 'Hand', label: 'Hand', from: 'hand2', to: 'hand4' },
];
/** Places that have no card of their own in the picture. */
const OTHERS = ['Soul', 'Guardian circle', 'Order zone', 'Crest zone'];

/** Every place on the table. Tapping one says what it is for. */
export function TheTable() {
  const [term, setTerm] = useState('Vanguard');
  const entry = lookUp(term);
  return (
    <div className={shared.figure}>
      <MiniTable nation="keter-sanctuary" pieces={PIECES} label="Your half of the table">
        {PLACES.map(({ term: each, label, from, to }) => {
          const [x1, y1] = SPOTS[from];
          const [x2, y2] = SPOTS[to];
          const [dx, dy] = from === 'ride' || from === 'deck' || from === 'drop' ? [6, 7.4] : [8, 10.4];
          return (
            <button
              key={label}
              type="button"
              className={styles.place}
              aria-label={label}
              aria-pressed={each === term}
              style={{
                left: `${x1 - dx}cqw`,
                top: `${y1 - dy}cqw`,
                width: `${x2 - x1 + 2 * dx}cqw`,
                height: `${y2 - y1 + 2 * dy}cqw`,
              }}
              onClick={() => setTerm(each)}
            />
          );
        })}
      </MiniTable>
      <div className={styles.others}>
        {OTHERS.map((other) => (
          <Button key={other} size="s" aria-pressed={other === term} onClick={() => setTerm(other)}>
            {other}
          </Button>
        ))}
      </div>
      <p className={styles.meaning} role="status">
        <b>{entry?.term}</b> {entry?.meaning}
      </p>
    </div>
  );
}
