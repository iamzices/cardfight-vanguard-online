import { useState } from 'react';
import { STARTER_DECKS } from '#cards/decks/index.ts';
import { NATIONS } from '#engine/types.ts';
import { BrokenName } from '../cards/BrokenName.tsx';
import { DeckCover } from '../cards/DeckCover.tsx';
import { NothingFound } from '../cards/NothingFound.tsx';
import { type Deck, isOwn, isPlayable, useOwnDecks } from '../state/decks.ts';
import { href } from '../state/router.ts';
import { Button } from '../ui/Button.tsx';
import { Dialog } from '../ui/Dialog.tsx';
import { ShuffleIcon } from '../ui/icons.tsx';
import { NationBar } from '../world/NationBar.tsx';
import styles from './DeckPicker.module.css';
import { DeckProgress } from './DeckProgress.tsx';
import { DeckSearch } from './DeckSearch.tsx';
import { ANYTHING, findDecks } from './search.ts';

interface DeckPickerProps {
  open: boolean;
  title: string;
  /** The deck chosen so far, or `null` for a random one. */
  value: string | null;
  onPick: (id: string | null) => void;
  onClose: () => void;
  /** Offers to leave the choice open. */
  random?: boolean;
  /** Only decks that the ban list allows can be chosen. */
  banList?: boolean;
}

/** Every deck, for changing a choice without leaving the screen. Those that cannot be played as they are lead to the builder. */
export function DeckPicker({ open, title, ...props }: DeckPickerProps) {
  return (
    <Dialog open={open} onClose={props.onClose} title={title} wide>
      {open && <Decks {...props} />}
    </Dialog>
  );
}

function Decks({
  value,
  onPick,
  onClose,
  random = false,
  banList = false,
}: Omit<DeckPickerProps, 'open' | 'title'>) {
  const [wanted, setWanted] = useState(ANYTHING);
  const own = findDecks(
    useOwnDecks((s) => s.decks),
    wanted,
  );
  const ready = findDecks(STARTER_DECKS, wanted);
  const pick = (id: string | null): void => {
    onPick(id);
    onClose();
  };
  const tile = (deck: Deck) => (
    <li key={deck.id}>
      {!isOwn(deck) || isPlayable(deck, banList) ? (
        <button
          type="button"
          className={styles.deck}
          aria-pressed={deck.id === value}
          onClick={() => pick(deck.id)}
        >
          <DeckCover deck={deck} />
          <BrokenName name={deck.name} />
          {isOwn(deck) && <DeckProgress deck={deck} />}
        </button>
      ) : (
        <a className={styles.deck} href={href({ screen: 'build', id: deck.id })}>
          <DeckCover deck={deck} className={styles.dimmed} />
          <BrokenName name={deck.name} />
          <DeckProgress deck={deck} />
        </a>
      )}
    </li>
  );
  return (
    <>
      <DeckSearch label="Search decks" wanted={wanted} onChange={setWanted} />
      {own.length + ready.length === 0 && <NothingFound what="decks" onClear={() => setWanted(ANYTHING)} />}
      {random && !wanted.text && !wanted.nation && (
        <Button
          className={styles.random}
          icon={<ShuffleIcon />}
          aria-pressed={value === null}
          data-arrows
          onClick={() => pick(null)}
        >
          Random
        </Button>
      )}
      {own.length > 0 && (
        <ul className={styles.decks} data-arrows>
          {own.map(tile)}
        </ul>
      )}
      {NATIONS.filter((nation) => ready.some((d) => d.nation === nation)).map((nation) => (
        <section key={nation} className={styles.nation}>
          <h3>
            <NationBar nation={nation} />
          </h3>
          <ul className={styles.decks} data-arrows>
            {ready.filter((d) => d.nation === nation).map(tile)}
          </ul>
        </section>
      ))}
    </>
  );
}
