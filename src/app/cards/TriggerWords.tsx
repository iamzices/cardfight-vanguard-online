import type { CardDef } from '#engine';
import { TriggerIcon } from '../ui/icons.tsx';
import { lookUp } from './glossary.ts';
import styles from './TriggerWords.module.css';

/** Whether the card says in print what its trigger does. */
const saysIt = ({ text }: CardDef): boolean =>
  text.some((entry) => /when revealed as a trigger/i.test(entry));

/** What a trigger does, for the many cards that only bear its sign. */
export function TriggerWords({ card }: { card: CardDef }) {
  if (!card.trigger || saysIt(card)) return null;
  return (
    <p className={styles.words}>
      <TriggerIcon kind={card.trigger} />
      {lookUp(`${card.trigger} trigger`)?.meaning}
    </p>
  );
}
