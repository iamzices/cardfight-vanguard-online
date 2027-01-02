import { type ReactNode, useEffect, useState } from 'react';
import { STARTER_DECKS } from '#cards/decks/index.ts';
import type { CardDef } from '#engine';
import { inRideDeck } from '#engine/deck.ts';
import { printOf } from '../cards/art.ts';
import { CardText } from '../cards/CardText.tsx';
import { DeckCover } from '../cards/DeckCover.tsx';
import { FittedName } from '../cards/FittedName.tsx';
import { type GlossaryEntry, lookUp } from '../cards/glossary.ts';
import { HeldCard } from '../cards/HeldCard.tsx';
import { TriggerWords } from '../cards/TriggerWords.tsx';
import { type Deck, useOwnDecks } from '../state/decks.ts';
import { lineTitle } from '../state/pool.ts';
import { href } from '../state/router.ts';
import { Button } from '../ui/Button.tsx';
import { Dialog } from '../ui/Dialog.tsx';
import { BackIcon, ForwardIcon } from '../ui/icons.tsx';
import styles from './CardDetail.module.css';
import { CardFacts } from './CardFacts.tsx';

interface CardDetailProps {
  card: CardDef | null;
  onClose: () => void;
  /** Moves to the next or the previous card of whatever list this one is from. */
  onStep?: (by: 1 | -1) => void;
  /** Extra controls, such as the number of copies while building a deck. */
  children?: ReactNode;
}

/** One card in full: as printed, its rules in readable text, and the decks that use it. */
export function CardDetail({ card, onClose, onStep, children }: CardDetailProps) {
  useEffect(() => {
    if (!card || !onStep) return;
    const step = (event: KeyboardEvent): void => {
      if (event.target instanceof HTMLInputElement) return;
      if (event.key === 'ArrowRight') onStep(1);
      if (event.key === 'ArrowLeft') onStep(-1);
    };
    window.addEventListener('keydown', step);
    return () => window.removeEventListener('keydown', step);
  }, [card, onStep]);
  return (
    <Dialog
      open={card !== null}
      onClose={onClose}
      title={card?.name ?? ''}
      heading={card && <FittedName of={card} />}
      wide
    >
      {card && (
        <div className={styles.detail} data-nation={card.nation ?? undefined}>
          <div className={styles.side}>
            <div className={styles.card}>
              <HeldCard card={card} />
            </div>
            {onStep && (
              <div className={styles.steps}>
                <Button icon={<BackIcon />} onClick={() => onStep(-1)} aria-label="Previous card" />
                <Button icon={<ForwardIcon />} onClick={() => onStep(1)} aria-label="Next card" />
              </div>
            )}
          </div>
          <Facts key={card.id} card={card}>
            {children}
          </Facts>
        </div>
      )}
    </Dialog>
  );
}

/** How many decks are named at first. A few cards are in all of them. */
const FEW = 8;

function Facts({ card, children }: { card: CardDef; children: ReactNode }) {
  const [term, setTerm] = useState<GlossaryEntry | null>(null);
  const [all, setAll] = useState(false);
  const own = useOwnDecks((s) => s.decks);
  const id = printOf(card);
  const users: Deck[] = [...own, ...STARTER_DECKS].filter(
    (d) => d.main[id] || d.stride?.[id] || inRideDeck(d).includes(id),
  );
  return (
    <div className={styles.facts}>
      {children}
      <CardFacts card={card} />
      <TriggerWords card={card} />
      <CardText card={card} className={styles.text} onTerm={(word) => setTerm(lookUp(word) ?? null)} />
      <div aria-live="polite">
        {term && (
          <p className={styles.term}>
            <b>{term.term}</b> {term.meaning}
          </p>
        )}
      </div>
      {users.length > 0 && (
        <ul className={styles.decks} aria-label="Decks with this card">
          {users.slice(0, all ? undefined : FEW).map((deck) => (
            <li key={deck.id}>
              <a className={styles.deck} href={href({ screen: 'deck', id: deck.id })}>
                <DeckCover deck={deck} className={styles.cover} />
                {deck.name}
              </a>
            </li>
          ))}
        </ul>
      )}
      {users.length > FEW && !all && (
        <Button look="quiet" size="s" onClick={() => setAll(true)}>
          All {users.length} decks
        </Button>
      )}
      <p className={styles.number}>
        {[...card.lines.map(lineTitle).filter((title) => title !== card.name), id].join(' · ')}
      </p>
    </div>
  );
}
