import { memo } from 'react';
import { markerCard } from '#cards/pool.ts';
import type { Circle, Side } from '#engine';
import { CardFace } from '../../cards/CardFace.tsx';
import { NumberPlate } from '../../cards/NumberPlate.tsx';
import { Ring } from '../../world/Ring.tsx';
import type { Board } from '../core/board.ts';
import { heightOf } from '../core/frame.ts';
import { type Layout, liesDown } from '../core/layout.ts';
import { useMatchClient } from '../state/context.ts';
import styles from './Circles.module.css';

/** The twelve circles of the table, with the marker cards that lie on them. */
export const Circles = memo(function Circles({ layout, board }: { layout: Layout; board: Board }) {
  const { players } = useMatchClient();
  const { w } = layout.frame;
  return (
    <div className={styles.circles} aria-hidden="true">
      {layout.circles.map(({ side, circle, x, y, d }) => (
        <div
          key={`${side}${circle}`}
          className={styles.circle}
          style={{ width: d, height: d, transform: `translate(${x - d / 2}px, ${y - d / 2}px)` }}
          data-nation={players[side].nation}
        >
          <Ring
            vanguard={circle === 'V' ? players[side].nation : undefined}
            className={circle === 'V' ? styles.turning : undefined}
          />
          {markersOn(board, side, circle).map(({ name, owner, n, card }, i) => (
            <div
              key={name + owner}
              className={styles.marker}
              style={{
                width: w * 0.92,
                height: heightOf(w * 0.92),
                transform: `translate(-50%, -50%) rotate(${turnOf(board, side, circle) + (owner === board.you ? 0 : 180) + i * 7}deg)`,
              }}
            >
              <CardFace card={card} variant="unit" />
              {n > 1 && (
                <NumberPlate kind="shield" className={styles.copies}>
                  ×{n}
                </NumberPlate>
              )}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
});

/** Lies crosswise under a card, so that both ends stay visible whichever way the card is turned. */
function turnOf(board: Board, side: Side, circle: Circle): number {
  const uid = board.unitAt(side, circle);
  return uid !== null && !liesDown(board.card(uid)) ? 90 : 0;
}

/** Marker names may end in `#0` or `#1`, the player they belong to; otherwise that is whose circle it is. */
function markersOn(board: Board, side: Side, circle: Circle) {
  const found = new Map<
    string,
    { name: string; owner: Side; n: number; card: NonNullable<ReturnType<typeof markerCard>> }
  >();
  for (const marker of board.view.sides[side].markers[circle] ?? []) {
    const known = found.get(marker);
    const card = markerCard(marker);
    if (known) known.n += 1;
    else if (card) {
      const owner: Side = marker.endsWith('#0') ? 0 : marker.endsWith('#1') ? 1 : side;
      found.set(marker, { name: marker, owner, n: 1, card });
    }
  }
  return [...found.values()];
}
