import { useEffect, useRef, useState } from 'react';
import type { CardDef } from '#engine';
import { type DeckList, inRideDeck, LONGEST_DECK_NAME, MAIN_DECK_SIZE } from '#engine/deck.ts';
import { CardDetail } from '../browse/CardDetail.tsx';
import { CardFace } from '../cards/CardFace.tsx';
import { ShareDeck } from '../decks/ShareDeck.tsx';
import { PARTNER_PLACE, partnerTitle, statsOf } from '../decks/stats.ts';
import { Title } from '../page/Title.tsx';
import { cardIn, type Deck, isPlayable } from '../state/decks.ts';
import { findCard } from '../state/pool.ts';
import { dismiss, toast } from '../state/toasts.ts';
import { Button, ButtonLink } from '../ui/Button.tsx';
import { Choice } from '../ui/Choice.tsx';
import { BackIcon, MinusIcon, PlusIcon, UndoIcon } from '../ui/icons.tsx';
import { count } from '../ui/numbers.ts';
import { useMedia } from '../ui/useMedia.ts';
import { useName } from '../ui/useName.ts';
import styles from './Builder.module.css';
import { completeDeck } from './complete.ts';
import { cardAtPlace, DeckPanel, firstOut } from './DeckPanel.tsx';
import { Pool } from './Pool.tsx';
import { Reader } from './Reader.tsx';
import {
  addToMain,
  goesInRide,
  inDeck,
  isPartnerFor,
  newBan,
  putInRide,
  putPartner,
  replaceable,
  replaceInMain,
  takeFromMain,
  takeFromRide,
  takePartner,
  whyBanned,
  whyNotMain,
  whyNotPartner,
  whyNotRide,
} from './rules.ts';
import { type CardDrag, useCardDrag } from './useCardDrag.ts';
import type { DeckEditor } from './useDeckEditor.ts';

/** Building a deck: all fitting cards on one side, the deck on the other. A phone shows one at a time. */
export function Builder({ deck, editor }: { deck: Deck; editor: DeckEditor }) {
  const { past, future } = editor.useSteps();
  const name = useName(deck.name, editor.rename);
  const phone = useMedia('(max-width: 720px)');
  const [side, setSide] = useState<'cards' | 'deck'>('cards');
  const [place, setPicking] = useState<number | null>(null);
  // The place of a partner goes with the card that needs one.
  const picking = place === PARTNER_PLACE && !partnerTitle(deck) ? null : place;
  const [open, setOpen] = useState<CardDef | null>(null);
  const { total } = statsOf(deck);
  const root = useRef<HTMLElement>(null);

  /** A card that finds the deck full waits until the player has said which one it replaces, or has changed the deck. */
  const [asked, setAsked] = useState<{ card: CardDef; of: Deck; from: Element | null } | null>(null);
  const question = asked?.of === deck ? asked : null;
  const waiting = question?.card ?? null;
  const letGo = (): void => {
    setAsked(null);
    setSide('cards');
  };
  // The focus goes to the first card that can make room, and back to where it came from.
  useEffect(() => {
    if (!question) return;
    firstOut(root.current)?.querySelector('button')?.focus({ preventScroll: true });
    return () => {
      if (question.from instanceof HTMLElement) question.from.focus({ preventScroll: true });
    };
  }, [question]);

  /** Puts a card in. One that the ban list is against may join as well, but not without a word. */
  const put = (next: DeckList): void => {
    const ban = newBan(deck, next);
    if (ban) toast(ban);
    editor.change(next);
  };
  const add = (card: CardDef): void => {
    const problem = whyNotMain(deck, card);
    if (card.kind === 'crest') ride(card);
    else if (!problem) put(addToMain(deck, card.id));
    else if (card === waiting) letGo();
    else if (needsRoom(deck, card)) {
      setAsked({ card, of: deck, from: document.activeElement });
      setPicking(null);
      setOpen(null);
      setSide('deck');
    } else toast(problem);
  };
  const replace = (out: string, card: CardDef): void => {
    put(replaceInMain(deck, out, card.id));
    letGo();
  };
  /** Every card has one place in the ride deck, unless it is to be the partner. */
  const ride = (card: CardDef, place: number | null = null): void => {
    const isPartner = place === PARTNER_PLACE;
    const problem = (isPartner ? whyNotPartner : whyNotRide)(deck, card);
    if (problem) {
      toast(problem);
      return;
    }
    put((isPartner ? putPartner : putInRide)(deck, card.id));
    setPicking(null);
  };
  const pick = (place: number): void => {
    setAsked(null);
    setPicking(place);
    setSide('cards');
  };

  const drag = useCardDrag(({ id, from, over }: CardDrag) => {
    const card = findCard(id);
    if (!card || !over || over === from) return;
    const out = cardAtPlace(over);
    if (out && replaceable(deck, card).includes(out)) replace(out, card);
    else if ((out || over === 'main') && from === 'pool') add(card);
    if (over.startsWith('ride')) ride(card, Number(over.slice('ride-'.length)));
    if (over === 'pool' && from === 'main') editor.change(takeFromMain(deck, id));
  });
  const dragged = drag.drag && findCard(drag.drag.id);
  const isComing = dragged && drag.drag?.from === 'pool';
  const newcomer = isComing ? (needsRoom(deck, dragged) ? dragged : null) : waiting;

  /** Changes many cards at once, says what that was good for, and offers the way back. */
  const rework = (done: DeckList, said: string): void => {
    editor.change(done);
    setPicking(null);
    if (phone) setSide('deck');
    const offer = toast(said, { label: 'Undo', run: editor.undo });
    // After that it would take back something else.
    editor.onNextStep(() => dismiss(offer));
  };
  const finish = (): void => {
    const done = completeDeck(deck);
    const sizeOf = (of: DeckList): number => statsOf(of).total + statsOf(of).strides + inRideDeck(of).length;
    const added = sizeOf(done) - sizeOf(deck);
    rework(done, added > 0 ? `${count(added, 'card')} added` : 'Broken rules fixed');
  };

  return (
    // Escape means the open question, wherever the focus is.
    <main
      ref={root}
      className={styles.builder}
      data-nation={deck.nation}
      onKeyDown={(e) => e.key === 'Escape' && waiting && letGo()}
    >
      <header className={styles.header}>
        <ButtonLink look="quiet" icon={<BackIcon />} to={{ screen: 'deck', id: deck.id }} aria-label="Back" />
        <Title tab={`Build deck: ${deck.name}`} className={styles.title}>
          Build deck:
        </Title>
        <input
          className={styles.name}
          aria-label="Name of the deck"
          maxLength={LONGEST_DECK_NAME}
          value={name.value}
          onChange={(e) => name.onChange(e.target.value)}
          onBlur={name.onBlur}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        />
        <Button
          look="quiet"
          icon={<UndoIcon />}
          onClick={editor.undo}
          disabled={!past.length}
          aria-label="Undo"
        />
        <Button
          look="quiet"
          icon={<UndoIcon />}
          className={styles.redo}
          onClick={editor.redo}
          disabled={!future.length}
          aria-label="Redo"
        />
        {!phone && <ShareDeck deck={deck} look="quiet" brief />}
        {isPlayable(deck) ? (
          <ButtonLink look="primary" to={{ screen: 'versus', id: deck.id }}>
            Play
          </ButtonLink>
        ) : (
          <Button look="primary" onClick={finish}>
            Auto-fill
          </Button>
        )}
      </header>

      <div className={styles.sides} data-side={side}>
        <Pool
          deck={deck}
          picking={picking}
          onStopPicking={() => setPicking(null)}
          waiting={waiting}
          onTake={(card) => (picking === null ? add(card) : ride(card, picking))}
          onOpen={setOpen}
          drag={drag}
        />
        <DeckPanel
          deck={deck}
          picking={picking}
          newcomer={newcomer}
          onReplace={(out) => waiting && replace(out, waiting)}
          onLetGo={letGo}
          onPick={pick}
          onChange={editor.change}
          onAdd={add}
          onMakeLegal={() => rework(completeDeck(deck, true), 'Now tournament legal')}
          onOpen={setOpen}
          drag={drag}
        />
      </div>
      <Reader deck={deck} within={root} />

      {phone && (
        <div className={styles.switch}>
          <Choice
            label="Builder"
            options={[
              { value: 'cards', label: 'Cards' },
              { value: 'deck', label: `Deck ${total}/${MAIN_DECK_SIZE}` },
            ]}
            value={side}
            onChange={setSide}
          />
        </div>
      )}

      {drag.drag && dragged && (
        <div
          className={styles.ghost}
          style={{ translate: `${drag.drag.x}px ${drag.drag.y}px` }}
          data-over={drag.drag.over === drag.drag.from ? undefined : (drag.drag.over ?? undefined)}
          aria-hidden="true"
        >
          <CardFace card={dragged} variant="unit" />
        </div>
      )}

      <CardDetail card={open && cardIn(deck, open)} onClose={() => setOpen(null)}>
        {open && <Copies deck={deck} card={open} onAdd={add} onRide={ride} onChange={editor.change} />}
      </CardDetail>
    </main>
  );
}

/** Whether a card could join the deck if another made room for it. */
const needsRoom = (deck: DeckList, card: CardDef): boolean =>
  whyNotMain(deck, card) !== null && replaceable(deck, card).length > 0;

interface CopiesProps {
  deck: DeckList;
  card: CardDef;
  onAdd: (card: CardDef) => void;
  onRide: (card: CardDef, place?: number) => void;
  onChange: DeckEditor['change'];
}

/** How many copies of the open card are in the deck, and the ways to change that. */
function Copies({ deck, card, onAdd, onRide, onChange }: CopiesProps) {
  const copies = inDeck(deck, card.id);
  const full = needsRoom(deck, card) ? null : whyNotMain(deck, card);
  const reason = full ?? whyBanned(deck, card);
  return (
    <div className={styles.copies}>
      {card.kind !== 'crest' && (
        <div className={styles.stepper}>
          <Button
            icon={<MinusIcon />}
            onClick={() => onChange(takeFromMain(deck, card.id))}
            disabled={!copies}
            aria-label="Take out one"
          />
          <span className={`${styles.number} num`} role="status">
            {copies}
          </span>
          <Button
            icon={<PlusIcon />}
            onClick={() => onAdd(card)}
            disabled={full !== null}
            aria-label="Add one"
          />
        </div>
      )}
      {goesInRide(deck, card) && (
        <Button
          aria-pressed={deck.ride.includes(card.id)}
          onClick={() => (deck.ride.includes(card.id) ? onChange(takeFromRide(deck, card.id)) : onRide(card))}
        >
          Ride deck
        </Button>
      )}
      {isPartnerFor(deck, card) && (
        <Button
          aria-pressed={deck.partner === card.id}
          onClick={() =>
            deck.partner === card.id ? onChange(takePartner(deck)) : onRide(card, PARTNER_PLACE)
          }
        >
          {partnerTitle(deck)}
        </Button>
      )}
      {reason && card.kind !== 'crest' && <p className={styles.reason}>{reason}</p>}
    </div>
  );
}
