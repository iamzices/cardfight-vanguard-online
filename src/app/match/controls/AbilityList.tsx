import { findCard } from '#cards/pool.ts';
import { CardFace } from '../../cards/CardFace.tsx';
import { RulesText } from '../../cards/RulesText.tsx';
import { abilityText } from '../core/board.ts';
import type { Ability } from '../modes/types.ts';
import { useShownMatch } from '../state/context.ts';
import styles from './Lists.module.css';

interface AbilityListProps {
  abilities: Ability[];
  live: boolean;
  /** Shows whose abilities they are, where the table does not. */
  pictured: boolean;
}

/** Abilities to choose from. Each of them is a button with its text, and counts at once. */
export function AbilityList({ abilities, live, pictured }: AbilityListProps) {
  const match = useShownMatch();
  return (
    <ul className={styles.list}>
      {abilities.map((ability, i) => {
        const card = findCard(ability.def);
        const text = abilityText(ability);
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: the same ability can wait twice
          <li key={i}>
            <button
              type="button"
              className={styles.row}
              disabled={!live}
              data-choice
              onClick={() => match.press(ability)}
            >
              {pictured && (
                <span className={styles.thumb}>{card && <CardFace card={card} variant="unit" />}</span>
              )}
              <span className={styles.text}>{text ? <RulesText text={text} /> : card?.name}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
