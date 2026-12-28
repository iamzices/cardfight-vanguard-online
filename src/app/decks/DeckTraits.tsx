import type { StarterDeck } from '#cards/decks/types.ts';
import styles from './DeckTraits.module.css';

const LEVELS = [1, 2, 3];

interface DeckTraitsProps {
  deck: StarterDeck;
  /** Without the difficulty, where that has been said already. */
  brief?: boolean;
}

/** How a ready-made deck plays, and how hard it is to play. */
export function DeckTraits({ deck, brief = false }: DeckTraitsProps) {
  return (
    <dl className={styles.traits}>
      <div>
        <dt className="label">Style</dt>
        <dd>{deck.style}</dd>
      </div>
      {!brief && (
        <div>
          <dt className="label">Difficulty</dt>
          <dd>
            <span className={styles.steps} role="img" aria-label={`${deck.difficulty} of ${LEVELS.length}`}>
              {LEVELS.map((level) => (
                <span key={level} className={level <= deck.difficulty ? styles.lit : ''} />
              ))}
            </span>
          </dd>
        </div>
      )}
    </dl>
  );
}
