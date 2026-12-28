import { useState } from 'react';
import { Dialog } from '../../ui/Dialog.tsx';
import { capital } from '../../ui/text.ts';
import type { Board } from '../core/board.ts';
import type { Frame } from '../core/frame.ts';
import { ZONE_NAMES } from '../core/words.ts';
import { useShownMatch, useUi, useUiState } from '../state/context.ts';
import type { Prompt } from '../state/prompt.ts';
import type { Pile } from '../state/ui.ts';
import { CardDetails } from './CardDetails.tsx';
import { PickCard } from './PickCard.tsx';
import styles from './PileSheet.module.css';

const cardsIn = (board: Board, { side, zone, unit }: Pile): number[] =>
  (unit === undefined ? board.view.sides[side][zone as 'drop'] : board.card(unit)?.under) ?? [];

function titleOf(board: Board, pile: Pile): string {
  const { side, zone, unit } = pile;
  const whose = side === board.you ? '' : `${board.players[side].name}: `;
  const name = unit === undefined ? capital(ZONE_NAMES[zone]) : `Under ${board.name(unit)}`;
  return `${whose}${name} ${cardsIn(board, pile).length}`;
}

interface PileSheetProps {
  frame: Frame;
  board: Board;
  prompt: Prompt | null;
}

/**
 * Everything in a pile, newest first. Cards that can be used from there are marked and can be tapped. On wide screens
 * the one under the mouse can be read beside them.
 */
export function PileSheet({ frame, board, prompt }: PileSheetProps) {
  const match = useShownMatch();
  const ui = useUi();
  const pile = useUiState((s) => s.pile);
  const close = (): void => ui.setState({ pile: null, inspected: null });
  const uids = pile ? cardsIn(board, pile).toReversed() : [];
  return (
    <Dialog open={pile !== null} onClose={close} title={pile ? titleOf(board, pile) : ''} wide>
      <div className={frame.reader ? styles.beside : ''}>
        {frame.reader && uids.length > 0 && <Read key={uids.join()} board={board} first={uids[0]!} />}
        <div className={styles.cards} data-arrows>
          {uids.map((uid) => {
            const mark = prompt?.live ? prompt.marks.get(uid) : undefined;
            return (
              <PickCard
                key={uid}
                uid={uid}
                card={board.def(uid)}
                label={board.describe(uid)}
                mark={mark?.look === 'ready' ? mark : undefined}
                // The whole ride deck lies face down, so saying it of every card says nothing.
                turned={pile?.zone !== 'ride' && board.card(uid)?.up === false}
                onPick={
                  mark?.look === 'ready'
                    ? () => {
                        close();
                        match.tap(uid);
                      }
                    : undefined
                }
              />
            );
          })}
        </div>
      </div>
    </Dialog>
  );
}

/** The card pointed at last, or else the one on top. */
function Read({ board, first }: { board: Board; first: number }) {
  const looked = useUiState((s) => s.hovered ?? s.inspected);
  const [last, setLast] = useState(looked);
  if (looked && looked !== last) setLast(looked);
  const def = board.def(first)?.id;
  const item = looked ?? last ?? (def ? { uid: first, def } : null);
  return (
    <aside className={styles.read}>
      {item && <CardDetails key={item.def} board={board} item={item} shape="above" explains />}
    </aside>
  );
}
