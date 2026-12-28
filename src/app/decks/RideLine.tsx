import type { ReactNode } from 'react';
import type { DeckList } from '#engine/deck.ts';
import { CardFace } from '../cards/CardFace.tsx';
import { GradeBadge } from '../cards/GradeBadge.tsx';
import { Travels } from '../cards/Travels.tsx';
import styles from './RideLine.module.css';
import { rideCard } from './stats.ts';

const GRADES = [0, 1, 2, 3];

interface RideLineProps {
  deck: DeckList;
  /** Makes every card a button. */
  onCard?: (id: string) => void;
  /** What to show in a place without a card, instead of its grade alone. */
  empty?: (grade: number) => ReactNode;
  /** The id of the deck, if its vanguard is to move on to the next page that shows it. */
  travels?: string;
  /** Extra attributes for the place of each grade. */
  place?: (grade: number) => Record<`data-${string}`, string | true | undefined>;
}

/**
 * The four units a deck rides, one step taller each, from grade 0 to its vanguard: the shape of the logo,
 * drawn with cards. Fills the width it is given.
 */
export function RideLine({ deck, onCard, empty, travels, place }: RideLineProps) {
  return (
    <ol className={styles.line} data-arrows>
      {GRADES.map((grade) => {
        const card = rideCard(deck, grade);
        const face = card && <CardFace card={card} variant="unit" />;
        const picture = grade === 3 && travels ? <Travels deck={travels}>{face}</Travels> : face;
        return (
          <li key={grade} className={styles.step} {...place?.(grade)}>
            {!card ? (
              (empty?.(grade) ?? (
                <span className={styles.empty}>
                  <GradeBadge nation={deck.nation} grade={grade} className={styles.badge} />
                </span>
              ))
            ) : onCard ? (
              <button
                type="button"
                className={styles.card}
                onClick={() => onCard(card.id)}
                aria-label={`${card.name}, grade ${card.grade}`}
              >
                {picture}
              </button>
            ) : (
              <div className={styles.card}>{picture}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
