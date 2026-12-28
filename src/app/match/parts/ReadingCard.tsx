import { findCard } from '#cards/pool.ts';
import { CardFace } from '../../cards/CardFace.tsx';
import { RulesText } from '../../cards/RulesText.tsx';
import { abilityText } from '../core/board.ts';
import type { Reading } from '../modes/index.ts';
import { useUi } from '../state/context.ts';
import styles from './ReadingCard.module.css';

/** The card whose ability is asking, with the very paragraph that is responsible. */
export function ReadingCard({ reading }: { reading: Reading }) {
  const ui = useUi();
  const card = findCard(reading.def);
  if (!card) return null;
  const text = abilityText(reading);
  return (
    <div className={styles.reading}>
      <button
        type="button"
        className={styles.card}
        aria-label={`Read ${card.name}`}
        data-read={card.id}
        data-ability={reading.text ?? undefined}
        onClick={() => ui.setState({ inspected: { def: card.id, ability: reading.text } })}
      >
        <CardFace card={card} variant="unit" />
      </button>
      {text && (
        <div className={styles.text}>
          <RulesText text={text} />
        </div>
      )}
    </div>
  );
}
