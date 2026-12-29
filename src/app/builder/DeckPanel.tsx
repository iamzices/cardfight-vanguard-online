import { useEffect, useMemo, useRef } from 'react';
import type { CardDef } from '#engine';
import { type DeckList, MAIN_DECK_SIZE } from '#engine/deck.ts';
import { CardFace } from '../cards/CardFace.tsx';
import { GradeBadge } from '../cards/GradeBadge.tsx';
import { Curve } from '../decks/DeckFigures.tsx';
import { RideLine } from '../decks/RideLine.tsx';
import { CREST_PLACE, type DeckEntry, rideCard, statsOf, TRIGGER_PLACE } from '../decks/stats.ts';
import { problemsOf } from '../state/decks.ts';
import { findCard } from '../state/pool.ts';
import { Button } from '../ui/Button.tsx';
import { classes } from '../ui/classes.ts';
import {
  CheckIcon,
  CloseIcon,
  MinusIcon,
  PlusIcon,
  SwapIcon,
  TriggerIcon,
  WarningIcon,
} from '../ui/icons.tsx';
import { isCalm } from '../ui/motion.ts';
import { capital } from '../ui/text.ts';
import { Backdrop } from '../world/Backdrop.tsx';
import styles from './DeckPanel.module.css';
import { replaceable, takeFromMain, takeFromRide, triggersFor } from './rules.ts';
import type { useCardDrag } from './useCardDrag.ts';

interface DeckPanelProps {
  deck: DeckList;
  /** The ride deck place being filled. */
  picking: number | null;
  /** A card that finds the deck full. The cards that can make room for it are lit, and one of them has to go. */
  newcomer: CardDef | null;
  onReplace: (id: string) => void;
  /** The newcomer stays out. */
  onLetGo: () => void;
  onPick: (grade: number) => void;
  onChange: (deck: DeckList) => void;
  onAdd: (card: CardDef) => void;
  /** Trades whatever the ban list is against for other cards. */
  onMakeLegal: () => void;
  onOpen: (card: CardDef) => void;
  drag: ReturnType<typeof useCardDrag>;
}

/** The deck being built: its ride line on top, then everything in the main deck, then what is wrong with it. */
export function DeckPanel({
  deck,
  picking,
  newcomer,
  onReplace,
  onLetGo,
  onPick,
  onChange,
  onAdd,
  onMakeLegal,
  onOpen,
  drag,
}: DeckPanelProps) {
  const stats = statsOf(deck);
  // What is merely unfinished shows in the meters and the empty places.
  const problems = problemsOf(deck).filter(({ kind }) => kind !== 'size');
  /** What the ride deck has besides its four grades. */
  const extras = [TRIGGER_PLACE, CREST_PLACE].flatMap((place) => rideCard(deck, place) ?? []);
  const over = drag.drag?.over ?? null;
  const out = useMemo(() => new Set(newcomer ? replaceable(deck, newcomer) : []), [deck, newcomer]);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (newcomer) showFirstOut(panel.current!);
  }, [newcomer]);
  return (
    <div
      ref={panel}
      className={styles.panel}
      data-drop="main"
      data-over={over === 'main' || undefined}
      data-asking={newcomer ? true : undefined}
    >
      <div className={styles.head}>
        <Backdrop nation={deck.nation} variant="ground" />
        <div className={styles.line}>
          <RideLine
            deck={deck}
            onCard={(id) => onPick(findCard(id)?.grade ?? 0)}
            place={(grade) => ({
              'data-drop': `ride-${grade}`,
              'data-over': over === `ride-${grade}` || undefined,
              'data-picking': picking === grade || undefined,
              'data-read': rideCard(deck, grade)?.id,
            })}
            empty={(grade) => (
              <button
                type="button"
                className={styles.empty}
                onClick={() => onPick(grade)}
                aria-label={`Ride deck, grade ${grade}: empty`}
              >
                <GradeBadge nation={deck.nation} grade={grade} className={styles.badge} />
                <PlusIcon />
              </button>
            )}
          />
        </div>
        <Curve nation={deck.nation} stats={stats} tallest={56} small />
      </div>

      <div className={styles.top}>
        {newcomer ? (
          <fieldset className={styles.newcomer}>
            <legend className="visually-hidden">Which card does {newcomer.name} replace?</legend>
            <span className={styles.picture} aria-hidden="true">
              <CardFace card={newcomer} variant="art" />
            </span>
            <span className={styles.name}>{newcomer.name}</span>
            <button type="button" className={styles.step} onClick={onLetGo} aria-label="Cancel">
              <CloseIcon />
            </button>
          </fieldset>
        ) : (
          <>
            <Meter label="Cards" value={stats.total} of={MAIN_DECK_SIZE} />
            <Meter label="Triggers" value={stats.triggers} of={triggersFor(deck)} />
          </>
        )}
      </div>

      <div className={styles.list} data-arrows>
        {extras.map((card) => (
          <div key={card.id} className={styles.row} data-read={card.id} inert={newcomer !== null}>
            <button type="button" className={styles.card} onClick={() => onOpen(card)}>
              <Face card={card} />
            </button>
            <button
              type="button"
              className={styles.step}
              onClick={() => onChange(takeFromRide(deck, card.id))}
              aria-label={`Take out ${card.name}`}
            >
              <CloseIcon />
            </button>
          </div>
        ))}
        {stats.groups.map(({ key, title, n, entries }) => (
          <section key={key}>
            <h2 className={styles.group}>
              {title}
              <span>{n}</span>
            </h2>
            <ul className={styles.rows}>
              {entries.map((entry) =>
                out.has(entry.card.id) ? (
                  <OutRow
                    key={entry.card.id}
                    entry={entry}
                    over={over === placeOf(entry.card)}
                    onReplace={() => onReplace(entry.card.id)}
                  />
                ) : (
                  <Row
                    key={entry.card.id}
                    entry={entry}
                    stays={newcomer !== null}
                    onOpen={() => !drag.wasDrag() && onOpen(entry.card)}
                    onLess={() => onChange(takeFromMain(deck, entry.card.id))}
                    onMore={() => onAdd(entry.card)}
                    handle={drag.handle(entry.card.id, 'main')}
                  />
                ),
              )}
            </ul>
          </section>
        ))}
      </div>

      {problems.length > 0 && (
        <div className={styles.problems}>
          <ul role="status">
            {problems.map(({ message }) => (
              <li key={message}>
                <WarningIcon />
                {message}
              </li>
            ))}
          </ul>
          {problems.some(({ kind }) => kind === 'ban') && (
            <Button size="s" onClick={onMakeLegal}>
              Make tournament legal
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

/** Where a newcomer can be dropped to take a card's place, as `data-drop`. */
const PLACE = 'instead of ';
const placeOf = (card: CardDef): string => `${PLACE}${card.id}`;
/** The card whose place that is, if it is one. */
export const cardAtPlace = (drop: string): string | null =>
  drop.startsWith(PLACE) ? drop.slice(PLACE.length) : null;

/** The first card in the list that can make room for the newcomer. */
export const firstOut = (within: Element | null): HTMLElement | null =>
  within?.querySelector<HTMLElement>(`[data-drop^="${PLACE}"]`) ?? null;

/** Brings that card into view, right below what stays on top, unless it is there already. */
function showFirstOut(panel: HTMLElement): void {
  const first = firstOut(panel);
  if (!first) return;
  const above = Number.parseFloat(getComputedStyle(first).scrollMarginTop);
  const row = first.getBoundingClientRect();
  const view = panel.getBoundingClientRect();
  if (row.top < view.top + above || row.bottom > view.bottom)
    first.scrollIntoView({ block: 'start', behavior: isCalm() ? 'instant' : 'smooth' });
}

function Meter({ label, value, of }: { label: string; value: number; of: number }) {
  return (
    <div>
      <p className={styles.reading}>
        <span className="label">{label}</span>
        <b className="num">
          {value}/{of}
        </b>
        <CheckIcon className={classes(styles.tick, value === of && styles.full)} />
      </p>
      <div className={styles.track} aria-hidden="true">
        <div className={styles.fill} style={{ transform: `scaleX(${Math.min(1, value / of)})` }} />
      </div>
    </div>
  );
}

function Face({ card }: { card: CardDef }) {
  return (
    <>
      <span className={styles.picture} aria-hidden="true">
        <CardFace card={card} variant="art" />
      </span>
      <span className={styles.name}>{card.name}</span>
      {card.trigger && (
        <TriggerIcon
          kind={card.trigger}
          title={`${capital(card.trigger)} trigger`}
          className={styles.trigger}
        />
      )}
    </>
  );
}

interface RowProps {
  entry: DeckEntry;
  /** A newcomer is waiting for another card to go. */
  stays: boolean;
  onOpen: () => void;
  onLess: () => void;
  onMore: () => void;
  handle: object;
}

function Row({ entry: { card, n }, stays, onOpen, onLess, onMore, handle }: RowProps) {
  return (
    <li className={styles.row} data-read={card.id} inert={stays}>
      <button type="button" className={styles.card} onClick={onOpen} {...handle}>
        <Face card={card} />
      </button>
      <button type="button" className={styles.step} onClick={onLess} aria-label={`Take out one ${card.name}`}>
        <MinusIcon />
      </button>
      <span className={`${styles.count} num`}>{n}</span>
      <button type="button" className={styles.step} onClick={onMore} aria-label={`Add one ${card.name}`}>
        <PlusIcon />
      </button>
    </li>
  );
}

/** A card that can make room for the newcomer. */
function OutRow({ entry: { card, n }, over, onReplace }: OutRowProps) {
  return (
    <li
      className={`${styles.row} ${styles.out}`}
      data-read={card.id}
      data-drop={placeOf(card)}
      data-over={over || undefined}
    >
      <button
        type="button"
        className={styles.card}
        onClick={onReplace}
        aria-label={`Replace one ${card.name}`}
      >
        <Face card={card} />
        <span className={styles.step}>
          <SwapIcon />
        </span>
        <span className={`${styles.count} num`}>{n}</span>
        <span className={styles.step} />
      </button>
    </li>
  );
}
interface OutRowProps {
  entry: DeckEntry;
  /** The newcomer is being held over it. */
  over: boolean;
  onReplace: () => void;
}
