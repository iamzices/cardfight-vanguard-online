import { findCard } from '#cards/pool.ts';
import type { Side } from '#engine';
import { CardFace } from '../../cards/CardFace.tsx';
import { classes } from '../../ui/classes.ts';
import { HandIcon } from '../../ui/icons.tsx';
import type { Board } from '../core/board.ts';
import { type Frame, hasNames } from '../core/frame.ts';
import { LastingButton } from '../parts/LastingButton.tsx';
import { TurnOrder } from '../parts/TurnOrder.tsx';
import { Who } from '../parts/Who.tsx';
import { useThinking } from '../state/context.ts';
import styles from './Players.module.css';

/**
 * Who sits where, how many cards they hold, and whose turn it is. On a phone your own name stands beside the
 * buttons instead.
 */
export function Players({ frame, board }: { frame: Frame; board: Board }) {
  return (
    <>
      <PlayerPlate frame={frame} board={board} side={board.foe} />
      {!frame.portrait && <PlayerPlate frame={frame} board={board} side={board.you} />}
    </>
  );
}

function PlayerPlate({ frame, board, side }: { frame: Frame; board: Board; side: Side }) {
  const rect = frame.plates[side === board.you ? 'mine' : 'foe'];
  const { nation, cover } = board.players[side];
  const card = findCard(cover);
  const active = board.view.active === side && board.view.phase !== 'setup';
  const thinking = useThinking() && side === board.foe;
  const small = !hasNames(frame);
  const hand = (
    <span
      className={styles.hand}
      style={frame.portrait ? { left: frame.foeHand.x + frame.foeHand.w - rect.x + 3 } : undefined}
    >
      <HandIcon title="Cards in hand" />
      <b className="num">{board.view.sides[side].hand.length}</b>
    </span>
  );
  return (
    <div
      className={classes(
        frame.portrait ? styles.bar : styles.plate,
        active && styles.active,
        small && styles.small,
      )}
      style={{ width: rect.w, height: rect.h, transform: `translate(${rect.x}px, ${rect.y}px)` }}
      data-nation={nation}
    >
      <span className={styles.picture}>
        {card && <CardFace card={card} variant="art" />}
        {thinking && (
          <span className={styles.thinking}>
            <i />
            <i />
            <i />
          </span>
        )}
      </span>
      {!frame.lasting && <LastingButton board={board} side={side} className={styles.lasting} />}
      {!small && (
        <Who board={board} side={side}>
          {!frame.portrait && (
            <>
              <TurnOrder board={board} side={side} />
              {hand}
            </>
          )}
        </Who>
      )}
      {frame.portrait ? (
        <>
          <TurnOrder board={board} side={side} className={styles.order} />
          {hand}
        </>
      ) : (
        small && (
          <TurnOrder board={board} side={side} className={styles.order}>
            {hand}
          </TurnOrder>
        )
      )}
    </div>
  );
}
