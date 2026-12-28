import { DeckCover } from '../cards/DeckCover.tsx';
import { NamePlate } from '../cards/NamePlate.tsx';
import { DeckTraits } from '../decks/DeckTraits.tsx';
import { easyDecks } from '../state/decks.ts';
import { href } from '../state/router.ts';
import { ButtonLink } from '../ui/Button.tsx';
import { Backdrop } from '../world/Backdrop.tsx';
import styles from './EasyDecks.module.css';
import { nth } from './nth.ts';

/** For whoever has yet to play a match: the deck they have learnt with, and two more easy ones. */
export function EasyDecks() {
  return (
    <section className={styles.easy}>
      <h2 className={styles.title}>Easy to play</h2>
      <ul className={styles.decks} data-arrows>
        {easyDecks().map((deck, i) => (
          <li key={deck.id} className={styles.deck} data-nation={deck.nation} style={nth(i)}>
            <Backdrop nation={deck.nation} variant="ground" />
            <a className={styles.cover} href={href({ screen: 'deck', id: deck.id })} aria-label={deck.name}>
              <DeckCover deck={deck} />
            </a>
            <div className={styles.about}>
              <h3 className={styles.name}>
                <NamePlate of={deck} />
              </h3>
              <DeckTraits deck={deck} brief />
              <ButtonLink
                look={i === 0 ? 'primary' : 'plain'}
                first={i === 0}
                className={styles.play}
                to={{ screen: 'versus', id: deck.id }}
                aria-label={`Play ${deck.name}`}
              >
                Play
              </ButtonLink>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
