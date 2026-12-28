import { useEffect, useRef } from 'react';
import { findCard } from '#cards/pool.ts';
import { Button } from '../../ui/Button.tsx';
import { classes } from '../../ui/classes.ts';
import { Dialog } from '../../ui/Dialog.tsx';
import { CloseIcon } from '../../ui/icons.tsx';
import type { Board } from '../core/board.ts';
import type { Frame, Rect } from '../core/frame.ts';
import { useMatchState, useUi, useUiState } from '../state/context.ts';
import { hasAnswered } from '../state/shownMatch.ts';
import type { Inspected } from '../state/ui.ts';
import { CardDetails } from './CardDetails.tsx';
import styles from './Inspector.module.css';

/**
 * Shows a card large, with its text. Wide screens have a place for that beside the table: it shows the card
 * under the mouse, and otherwise the one that was clicked. Elsewhere a card is opened on top of the table.
 */
export function Inspector({ board, frame }: { board: Board; frame: Frame }) {
  const ui = useUi();
  const hovered = useUiState((s) => (s.dragging === null ? s.hovered : null));
  const inspected = useUiState((s) => s.inspected);
  const listOpen = useUiState((s) => s.pile !== null);
  const close = (): void => ui.setState({ inspected: null });
  const { reader } = frame;
  // Whatever was pinned beside the table has been read by the time the match goes on.
  const goesOn = useMatchState(
    (s) => hasAnswered(s) || s.moment?.beat.t === 'attack' || s.moment?.beat.t === 'turn',
  );
  useEffect(() => {
    if (goesOn && reader) ui.setState({ inspected: null });
  }, [goesOn, reader, ui]);

  if (reader) {
    const item = hovered ?? inspected;
    // A list of cards covers the table, and has a place of its own for the one that is being read.
    if (!item || listOpen) return null;
    return (
      <Reader board={board} item={item} place={reader} onClose={item === inspected ? close : undefined} />
    );
  }
  const card = inspected && findCard(inspected.def);
  return (
    <>
      {hovered && !inspected && !listOpen && !frame.portrait && (
        <Preview board={board} item={hovered} frame={frame} />
      )}
      <Dialog open={inspected !== null} onClose={close} title={card?.name ?? ''} wide>
        {inspected && (
          <CardDetails
            key={inspected.def}
            board={board}
            item={inspected}
            shape={frame.width < 620 ? 'above' : 'beside'}
            titled
            explains
          />
        )}
      </Dialog>
    </>
  );
}

/** Lower than this, a whole card leaves too little room for its text. */
const ROOM_FOR_A_CARD = 480;

interface ReaderProps {
  board: Board;
  item: Inspected;
  place: Rect;
  /** Given once the card has been pinned here by a click. */
  onClose?: () => void;
}

function Reader({ board, item, place: { x, y, w, h }, onClose }: ReaderProps) {
  const words = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  // The mouse is on the card, so its wheel turns the pages from there. Lists have a use for it themselves.
  useEffect(() => {
    const screen = panel.current!.closest<HTMLElement>('[data-screen]')!;
    const turn = ({ target, deltaY }: WheelEvent): void => {
      if (target instanceof Element && !target.closest('[data-panel]')) words.current?.scrollBy(0, deltaY);
    };
    screen.addEventListener('wheel', turn, { passive: true });
    return () => screen.removeEventListener('wheel', turn);
  }, []);
  return (
    <aside
      ref={panel}
      className={classes(styles.reader, onClose && styles.pinned)}
      style={{ left: x, top: y, width: w, maxHeight: h }}
      data-panel
    >
      <CardDetails
        key={item.def}
        board={board}
        item={item}
        shape={h < ROOM_FOR_A_CARD ? 'strip' : 'above'}
        explains={onClose !== undefined}
        words={words}
      />
      {onClose && (
        <Button size="s" className={styles.close} icon={<CloseIcon />} aria-label="Close" onClick={onClose} />
      )}
    </aside>
  );
}

const WIDTH = 250;

/** Follows the mouse at a distance where there is no free place, on whichever side the card is not. */
function Preview({ board, item, frame }: { board: Board; item: Inspected; frame: Frame }) {
  // In a list or a tray, that is the card the mouse is on, even if it also lies on the table.
  const card =
    document.querySelector(`[data-pick="${item.uid}"]`) ?? document.querySelector(`[data-uid="${item.uid}"]`);
  const spot = card?.getBoundingClientRect();
  const left = spot && spot.left < WIDTH + 28 ? Math.min(spot.right + 14, frame.width - WIDTH - 14) : 14;
  return (
    <aside className={styles.preview} style={{ left, width: WIDTH, maxHeight: frame.height - 90 }}>
      <CardDetails board={board} item={item} shape="strip" />
    </aside>
  );
}
