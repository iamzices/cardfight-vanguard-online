import { useDeferredValue, useMemo, useRef, useState } from 'react';
import type { CardDef } from '#engine';
import type { DeckList } from '#engine/deck.ts';
import { CardGrid, type CardGroup } from '../browse/CardGrid.tsx';
import { Filters } from '../browse/Filters.tsx';
import { type CardFilters, NO_FILTERS, searchCards } from '../browse/search.ts';
import { BrokenName } from '../cards/BrokenName.tsx';
import { CardFace } from '../cards/CardFace.tsx';
import { NothingFound } from '../cards/NothingFound.tsx';
import { PARTNER_PLACE, partnerTitle, rideCards } from '../decks/stats.ts';
import { vanguardOf } from '../state/decks.ts';
import { lineTitle } from '../state/pool.ts';
import { Button } from '../ui/Button.tsx';
import { classes } from '../ui/classes.ts';
import { CloseIcon, InfoIcon, WarningIcon } from '../ui/icons.tsx';
import { SMALL, useMedia } from '../ui/useMedia.ts';
import styles from './Pool.module.css';
import {
  copiesOf,
  goesInRide,
  isPartnerFor,
  isUsable,
  whyBanned,
  whyNotEver,
  whyNotPartner,
  whyNotRide,
} from './rules.ts';
import type { useCardDrag } from './useCardDrag.ts';

interface PoolProps {
  deck: DeckList;
  /** The ride deck place being filled, if the player tapped one. */
  picking: number | null;
  onStopPicking: () => void;
  /** The card that waits for another one to leave the deck. */
  waiting: CardDef | null;
  onTake: (card: CardDef) => void;
  onOpen: (card: CardDef) => void;
  drag: ReturnType<typeof useCardDrag>;
}

/** The cards a deck can be built from, the ones that suit it best first. */
export function Pool({ deck, picking, onStopPicking, waiting, onTake, onOpen, drag }: PoolProps) {
  const small = useMedia(SMALL);
  // As state and not as a ref, because the grid inside is there before the element around it.
  const [scroller, setScroller] = useState<HTMLDivElement | null>(null);
  const [chosen, setFilters] = useState<CardFilters>({ ...NO_FILTERS, nation: deck.nation });
  const isPartner = picking === PARTNER_PLACE;
  const grade = isPartner ? null : picking;
  const filters = useMemo<CardFilters>(
    () => (grade === null ? chosen : { ...chosen, grades: [grade], type: null, trigger: null }),
    [chosen, grade],
  );
  /** A place in the ride line settles grade and kind. Whoever chooses others is done with it. */
  const change = (next: CardFilters): void => {
    const { grades, type, trigger } = filters;
    const isSettled = next.grades === grades && next.type === type && next.trigger === trigger;
    if (grade === null || !isSettled) setFilters(next);
    else setFilters({ ...next, grades: chosen.grades, type: chosen.type, trigger: chosen.trigger });
    if (grade !== null && !isSettled) onStopPicking();
    scroller?.scrollTo({ top: 0 });
  };
  const deferred = useDeferredValue(filters);
  const line = vanguardOf(deck)?.lines[0];
  const found = useMemo(() => {
    const all = searchCards(deferred, rideCards(deck));
    const goesIn = isPartner ? isPartnerFor : goesInRide;
    const fits = (card: CardDef): boolean => isUsable(deck, card) && (picking === null || goesIn(deck, card));
    return { ...all, cards: all.cards.filter(fits), mentions: all.mentions.filter(fits) };
  }, [deferred, picking, isPartner, deck]);
  const groups = useMemo<CardGroup[]>(() => {
    if (deferred.text.trim())
      return [{ cards: found.cards }, { title: 'In card text', cards: found.mentions }];
    if (!line) return [{ cards: found.cards }];
    const mine = (card: CardDef): boolean => card.lines.includes(line);
    return [
      { title: lineTitle(line), cards: found.cards.filter(mine) },
      { title: 'Any vanguard', cards: found.cards.filter((card) => !card.lines.length) },
      {
        title: 'Other vanguards',
        cards: found.cards.filter((card) => card.lines.length > 0 && !mine(card)),
      },
    ];
  }, [found, line, deferred.text]);
  const whyNot = isPartner ? whyNotPartner : picking === null ? whyNotEver : whyNotRide;
  const { handle, wasDrag } = drag;
  const act = useRef({ onTake, onOpen });
  act.current = { onTake, onOpen };
  // Drawn again only when there is something else to show, not with every letter typed or while a card is dragged.
  const cards = useMemo(
    () => (
      <CardGrid
        label="Cards"
        groups={groups}
        min={small ? 100 : 132}
        caption={44}
        aside={24}
        scroller={scroller}
      >
        {(card) => (
          <PoolCard
            card={card}
            copies={copiesOf(deck, card)}
            full={(card.kind === 'crest' ? whyNotRide : whyNot)(deck, card) !== null}
            ban={whyBanned(deck, card)}
            waits={card === waiting}
            onTake={() => !wasDrag() && act.current.onTake(card)}
            onOpen={() => act.current.onOpen(card)}
            handle={handle(card.id, 'pool')}
          />
        )}
      </CardGrid>
    ),
    [groups, small, deck, whyNot, waiting, handle, wasDrag, scroller],
  );

  return (
    <div className={styles.pool} data-drop="pool">
      <div className={styles.top}>
        <Filters filters={filters} found={found} onChange={change} inNation />
        {picking !== null && (
          <Button className={styles.picking} aria-pressed icon={<CloseIcon />} onClick={onStopPicking}>
            Ride deck · {isPartner ? partnerTitle(deck) : `Grade ${picking}`}
          </Button>
        )}
      </div>
      <div className={styles.cards} ref={setScroller}>
        {found.cards.length + found.mentions.length === 0 ? (
          <NothingFound onClear={() => setFilters({ ...NO_FILTERS, nation: deck.nation })} />
        ) : (
          cards
        )}
      </div>
    </div>
  );
}

interface PoolCardProps {
  card: CardDef;
  copies: number;
  /** No more of it can be added, whatever makes room for it. Tapping it says why. */
  full: boolean;
  /** What the ban list has against it. */
  ban: string | null;
  waits: boolean;
  onTake: () => void;
  onOpen: () => void;
  handle: object;
}

function PoolCard({ card, copies, full, ban, waits, onTake, onOpen, handle }: PoolCardProps) {
  return (
    <div className={classes(styles.item, full && styles.full)} data-read={card.id}>
      <button
        type="button"
        className={styles.take}
        onClick={onTake}
        onContextMenu={(event) => {
          event.preventDefault();
          onOpen();
        }}
        aria-label={`Add ${card.name}${copies ? `, ${copies} in the deck` : ''}`}
        aria-pressed={waits || undefined}
        {...handle}
      >
        <CardFace card={card} variant="unit" />
      </button>
      {ban && (
        <span className={styles.ban}>
          <WarningIcon title={ban} />
        </span>
      )}
      {copies > 0 && (
        <span key={copies} className={`${styles.copies} num`} aria-hidden="true">
          {copies}
        </span>
      )}
      <button type="button" className={styles.read} onClick={onOpen} aria-label={`Read ${card.name}`}>
        <span className={styles.name}>
          <BrokenName name={card.name} />
        </span>
        <InfoIcon className={styles.info} />
      </button>
    </div>
  );
}
