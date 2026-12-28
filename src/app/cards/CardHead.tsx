import type { CardDef } from '#engine/types.ts';
import { CardFace } from './CardFace.tsx';
import styles from './CardHead.module.css';
import { NamePlate } from './NamePlate.tsx';

/**
 * What a text about a card begins with where there is no room for all of the card: a strip of its picture and its name.
 */
export function CardHead({ card }: { card: CardDef }) {
  return (
    <header className={styles.head}>
      <span className={styles.strip}>
        <CardFace card={card} variant="art" />
      </span>
      <NamePlate of={card} className={styles.name} />
    </header>
  );
}
