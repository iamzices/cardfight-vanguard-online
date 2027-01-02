import { type CSSProperties, memo, type ReactNode } from 'react';
import { findCard } from '#cards/pool.ts';
import type { Side, Zone } from '#engine';
import { CardBack, CardFace } from '../../cards/CardFace.tsx';
import { NumberPlate } from '../../cards/NumberPlate.tsx';
import { classes } from '../../ui/classes.ts';
import { BindIcon, EnergyIcon, GaugeIcon, type IconProps, OrderIcon, SoulIcon } from '../../ui/icons.tsx';
import type { Board } from '../core/board.ts';
import { hasAllZones, heightOf, type Rect } from '../core/frame.ts';
import type { Layout } from '../core/layout.ts';
import { COUNTERS } from '../core/places.ts';
import { AbilityIcon } from '../parts/AbilityIcon.tsx';
import type { Prompt } from '../state/prompt.ts';
import styles from './Piles.module.css';

const LABELS: Partial<Record<Zone, string>> = {
  deck: 'Deck',
  ride: 'Ride',
  drop: 'Drop',
  bind: 'Bind',
  order: 'Order',
  crest: 'Energy',
  damage: 'Damage',
  soul: 'Soul',
  gauge: 'Gauge',
  gzone: 'G zone',
};
const ZONES = Object.keys(LABELS) as (keyof typeof LABELS)[];
const COUNTER_ICONS: Partial<Record<Zone, (props: IconProps) => ReactNode>> = {
  crest: EnergyIcon,
  order: OrderIcon,
  bind: BindIcon,
};
/** Piles whose cards are reached by opening them. */
const OPENED: Zone[] = ['drop', 'soul', 'damage', 'bind', 'order', 'crest', 'ride', 'gauge', 'gzone'];
const at = ({ x, y, w, h }: Rect): CSSProperties => ({
  width: w,
  height: h,
  transform: `translate(${x}px, ${y}px)`,
});

interface PilesProps {
  layout: Layout;
  board: Board;
  prompt: Prompt | null;
}

/** The zones around the circles: their places on the mat, how many cards they hold, and what is usable there. */
export const Piles = memo(function Piles({ layout, board, prompt }: PilesProps) {
  const wide = hasAllZones(layout.frame);
  const usable = new Set<string>();
  if (prompt?.live)
    for (const [uid, mark] of prompt.marks) {
      const card = board.card(uid);
      if (card && mark.look === 'ready' && OPENED.includes(card.zone))
        usable.add(`${card.side}:${card.zone}`);
    }

  /** Its vanguard has come forward out of the shade, and the number on it does as well. */
  const isRaised = (side: Side): boolean =>
    prompt !== null &&
    (prompt.marks.has(board.vanguard(side) ?? -1) ||
      prompt.goals.some(({ at }) => at.on === 'circle' && at.side === side && at.circle === 'V'));

  return ([board.foe, board.you] as const).map((side) => (
    <div key={side} className={styles.side} data-nation={board.players[side].nation}>
      {ZONES.map((zone) => {
        const rect = layout.zones[side][zone];
        if (!rect) return null;
        const s = board.view.sides[side];
        // They share a place, one after the other.
        const strides = !s.ride.length && s.gzone.length > 0;
        if ((zone === 'ride' && strides) || (zone === 'gzone' && !strides)) return null;
        const n = zone === 'crest' ? s.energy : zone === 'deck' ? s.deck : board.pile(side, zone).length;
        const key = `${side}:${zone}`;
        const props = { board, side, zone, n, rect, wide, ready: usable.has(key) };
        if (!wide && COUNTERS.includes(zone)) {
          // Your own make way when the controls need their place.
          const covered =
            side === board.you &&
            prompt !== null &&
            (prompt.crowded || prompt.staging.tall || prompt.staging.tucked);
          return !covered && (n > 0 || zone === 'crest') ? <Counter key={zone} {...props} /> : null;
        }
        if (zone === 'soul' || zone === 'gauge')
          return n > 0 ? <Kept key={zone} {...props} raised={isRaised(side)} /> : null;
        if (zone === 'damage') {
          const threat = prompt?.threat?.side === side ? prompt.threat.damage : 0;
          return <Damage key={zone} {...props} layout={layout} threat={threat} />;
        }
        return <Pile key={zone} {...props} />;
      })}
    </div>
  ));
});

interface PileProps {
  board: Board;
  side: Side;
  zone: Zone;
  n: number;
  rect: Rect;
  wide: boolean;
  ready: boolean;
}

/** What stands on the mat there. The order zone is memory for some. */
const labelOf = ({ board, side, zone }: PileProps): string =>
  zone === 'order' && board.view.sides[side].memory ? 'Memory' : LABELS[zone]!;
const nameOf = (props: PileProps): string => {
  const { board, side, n } = props;
  return `${side === board.you ? 'Your' : `${board.players[side].name}’s`} ${labelOf(props).toLowerCase()}, ${n}`;
};

function Pile(props: PileProps) {
  const { board, side, zone, n, rect, ready, wide } = props;
  const opens = zone !== 'deck';
  const top = zone === 'deck' ? findCard(board.view.sides[side].top ?? '') : undefined;
  return (
    <>
      <button
        type="button"
        className={classes(styles.pile, n === 0 && !ready && styles.empty)}
        style={at(rect)}
        aria-label={nameOf(props)}
        disabled={!opens}
        data-pile={opens ? `${side}:${zone}` : undefined}
      >
        {(wide || n === 0) && <Engraved word={labelOf(props)} />}
        {zone === 'deck' && n > 0 && (
          <span className={styles.deck} style={{ '--deep': `${Math.ceil(n / 9)}px` } as CSSProperties}>
            {top ? <CardFace card={top} variant="unit" /> : <CardBack />}
          </span>
        )}
      </button>
      {(n > 0 || zone === 'crest') && (
        <Count key={n} x={rect.x + rect.w / 2} y={rect.y + rect.h - 3} ready={ready}>
          {zone === 'gzone' ? `${used(props)}/${n}` : n}
        </Count>
      )}
    </>
  );
}
/** G units that lie face up again, which is what [Generation Break] counts. */
const used = ({ board, side, zone }: PileProps): number =>
  board.view.sides[side][zone as 'gzone'].filter((uid) => board.card(uid)?.up).length;

/** Small enough for the zone, however long the word is. */
const Engraved = ({ word }: { word: string }) => (
  <span className={`label ${styles.engraved}`} style={{ '--letters': word.length } as CSSProperties}>
    {word}
  </span>
);

/** What a vanguard keeps: its soul, on the edge that it peeks out from, and gauges on the other. */
function Kept(props: PileProps & { raised: boolean }) {
  const { side, zone, rect, n, ready, board, raised } = props;
  const x = (side === board.you) === (zone === 'soul') ? rect.x + rect.w : rect.x;
  const Sign = zone === 'soul' ? SoulIcon : GaugeIcon;
  return (
    <button
      type="button"
      className={classes(styles.kept, raised && styles.raised)}
      style={{ transform: `translate(${x}px, ${rect.y + rect.h / 2}px) translate(-50%, -50%)` }}
      data-pile={`${side}:${zone}`}
      aria-label={nameOf(props)}
    >
      <NumberPlate key={n} kind="shield" className={styles.count}>
        <Sign />
        {n}
      </NumberPlate>
      {ready && <Ready />}
    </button>
  );
}

/** `threat` is the damage about to be taken: its slots light up before it happens. */
function Damage(props: PileProps & { layout: Layout; threat: number }) {
  const { side, rect, n, ready, layout, board, threat } = props;
  const slots = layout.damageSlots[side];
  const mine = side === board.you;
  const tall = heightOf(rect.w);
  /** How much of a card the next one leaves in sight. That much is one slot, and only the last one is a whole card. */
  const step = Math.abs((slots[1]?.y ?? 0) - (slots[0]?.y ?? 0));
  const lethal = threat > 0 && n + threat >= slots.length;
  return (
    <>
      <button
        type="button"
        className={`${styles.pile} ${styles.strip}`}
        style={at(rect)}
        aria-label={`${nameOf(props)} of ${slots.length}`}
        data-pile={`${side}:damage`}
      />
      {slots.map((slot, i) =>
        i < n && !lethal ? null : (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: slots are only told apart by their position
            key={i}
            className={classes(
              styles.slot,
              i === slots.length - 1 && styles.last,
              (lethal || i < n + threat) && styles.threat,
            )}
            style={at({
              x: rect.x,
              y: slot.y - tall / 2 + (mine || i === slots.length - 1 ? 0 : tall - step),
              w: rect.w,
              h: i === slots.length - 1 ? tall : step,
            })}
          />
        ),
      )}
      <Count
        key={n}
        x={rect.x + rect.w / 2}
        y={mine ? rect.y + rect.h - 3 : rect.y + 3}
        ready={ready}
        danger={n >= slots.length - 1}
      >
        {n}/{slots.length}
      </Count>
    </>
  );
}

/**
 * A pile that only shows as a number in a bar, for lack of room. If it is a single card, touching it means that card.
 */
function Counter(props: PileProps) {
  const { board, side, zone, n, rect, ready } = props;
  const Sign = COUNTER_ICONS[zone]!;
  const [only, ...others] = board.view.sides[side][zone as 'crest'];
  return (
    <button
      type="button"
      className={styles.counter}
      style={at(rect)}
      data-pile={`${side}:${zone}`}
      data-uid={others.length ? undefined : only}
      aria-label={nameOf(props)}
    >
      <Sign />
      <b key={n} className={`num ${styles.changes}`}>
        {n}
      </b>
      {ready && <Ready />}
    </button>
  );
}

interface CountProps {
  x: number;
  y: number;
  ready: boolean;
  danger?: boolean;
  children: ReactNode;
}
const Count = ({ x, y, ready, danger = false, children }: CountProps) => (
  <span
    className={styles.above}
    style={{ transform: `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -50%)` }}
    aria-hidden="true"
  >
    <NumberPlate kind={danger ? 'attack' : 'shield'} className={styles.count}>
      {children}
    </NumberPlate>
    {ready && <Ready />}
  </span>
);
const Ready = () => (
  <span className={styles.ready}>
    <AbilityIcon />
  </span>
);
