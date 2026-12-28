import {
  type CSSProperties,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { Landmark, Note, Task } from '#match/protocol.ts';
import { needsHints, usePlayer } from '../../state/player.ts';
import { Button } from '../../ui/Button.tsx';
import { classes } from '../../ui/classes.ts';
import { useMedia } from '../../ui/useMedia.ts';
import type { Board } from '../core/board.ts';
import type { Frame, Rect } from '../core/frame.ts';
import type { Layout } from '../core/layout.ts';
import { focusButton, MAIN } from '../input/stops.ts';
import { useMatchClient, useMatchState, useShownMatch, useUiState } from '../state/context.ts';
import type { Prompt } from '../state/prompt.ts';
import { hasAnswered, isInTheWay } from '../state/shownMatch.ts';
import { Finger, HOVERS, Hold } from './Finger.tsx';
import { hintFor } from './hints.ts';
import styles from './Notes.module.css';
import { nextPick, rectOf } from './pointing.ts';

/** Milliseconds in which a tap was meant for whatever was there before the note. */
const UNSEEN = 300;
/** After this long without a touch, the player is shown what to do. */
const IDLE = 4000;
/** What the plate and each button in the corners of a wide screen take up, and the distance to them. */
const CORNERS = { plate: 32, button: 52, gap: 26 };
const WIDEST = 580;

interface NotesProps {
  layout: Layout;
  board: Board;
  prompt: Prompt | null;
}

/**
 * What the tutorial, or somebody's first real match, has to say about the question. It is always said in the same
 * place, at the top edge, where only the opponent's hand and name are. So it never covers what it talks about.
 */
export function Notes({ layout, board, prompt }: NotesProps) {
  const hint = useHint(board, prompt);
  const place = usePlace(layout.frame);
  const now = useMatchState((s) => (s.moment === null ? (s.notes[0] ?? hint) : undefined));
  // A note that is over leaves the way it has come.
  const [note, setNote] = useState(now);
  if (now && now !== note) setNote(now);
  return (
    <>
      <div aria-live="polite">
        {note?.task && (
          <section
            key={note.id}
            className={classes(styles.note, shapeOf(layout.frame), !now && styles.leaving)}
            style={place}
            data-lesson={note.id}
            onAnimationEnd={() => !now && setNote(undefined)}
          >
            <Words note={note} />
          </section>
        )}
      </div>
      {now?.task && prompt?.live && (
        <Pointers key={now.id} task={now.task} at={now.at} layout={layout} board={board} prompt={prompt} />
      )}
      {now && isInTheWay(now) && <Explanation key={now.id} note={now} layout={layout} board={board} />}
    </>
  );
}

/** A real match says something where the tutorial has left it out, and remembers what has been said. */
function useHint(board: Board, prompt: Prompt | null): Note | undefined {
  const isReal = useMatchClient().mode !== 'lesson';
  const player = usePlayer();
  const { turn, winner } = board.view;
  const hinted = isReal && needsHints(player) && (turn > 1 || winner !== null);
  const orderHinted = useMatchState((s) => hasAnswered(s) && s.decision?.kind === 'stack');
  useEffect(() => {
    if (hinted) usePlayer.getState().set({ hinted });
    if (orderHinted) usePlayer.getState().set({ orderHinted });
  }, [hinted, orderHinted]);
  const q = prompt?.q;
  return useMemo(() => (isReal && q ? hintFor(q, player) : undefined), [isReal, q, player]);
}

const shapeOf = ({ portrait, height }: Frame): string =>
  portrait ? styles.upright! : `${styles.wide} ${height < 480 ? styles.low : ''}`;

/** On a phone beside the button for the menu, elsewhere over the middle of the table. */
function usePlace({ portrait, width, cx, plates: { foe } }: Frame): CSSProperties {
  const buttons = useMatchClient().undo ? 3 : 2;
  if (portrait) return { left: 0, width: width - 48 };
  const corner = CORNERS.gap + buttons * CORNERS.button;
  const beside = Math.min(cx - foe.x - foe.w - CORNERS.plate, width - corner - cx);
  return { left: cx, maxWidth: Math.min(WIDEST, 2 * beside) };
}

function Words({ note: { title, text, mouse } }: { note: Note }) {
  const hovers = useMedia(HOVERS);
  return (
    <>
      <h2 className={styles.title}>{title}</h2>
      <p id="note-text">{(hovers && mouse) || text}</p>
    </>
  );
}

interface ExplanationProps {
  note: Note;
  layout: Layout;
  board: Board;
}

/** Something to read before going on. Everything but its subject steps back, and a tap anywhere is enough. */
function Explanation({ note, layout, board }: ExplanationProps) {
  const match = useShownMatch();
  const place = usePlace(layout.frame);
  const [since] = useState(() => performance.now());
  const subject = note.at && rectOf(note.at, layout, board);
  const close = (): void => {
    if (performance.now() - since > UNSEEN) match.nextNote();
  };
  return (
    <div className={classes(styles.layer, !subject && styles.dim)} data-panel>
      <button type="button" className={styles.anywhere} tabIndex={-1} aria-label="Close" onClick={close} />
      {subject && <span className={styles.subject} style={around(subject)} />}
      <div
        ref={focusButton}
        className={classes(styles.note, shapeOf(layout.frame), styles.withButton)}
        style={{ ...place, ...(layout.frame.portrait && { width: '100%' }) }}
        role="dialog"
        aria-modal="true"
        aria-label={note.title}
        aria-describedby="note-text"
        data-lesson={note.id}
      >
        <Words note={note} />
        <Button look="primary" className={styles.ok} onClick={close}>
          OK
        </Button>
      </div>
    </div>
  );
}

const GAP = 5;
const around = ({ x, y, w, h }: Rect): CSSProperties => ({
  left: x - GAP,
  top: y - GAP,
  width: w + 2 * GAP,
  height: h + 2 * GAP,
});

interface PointersProps {
  task: Task;
  /** Not to be touched, but worth a look. */
  at: Landmark | undefined;
  layout: Layout;
  board: Board;
  prompt: Prompt;
}

/** Lights up what the task is about, one step after the other, and shows whoever waits how it is done. */
function Pointers({ task, at, layout, board, prompt }: PointersProps) {
  const [button, measure] = useMainButton();
  const dragging = useUiState((s) => s.dragging !== null);
  const isIdle = useIdle(prompt.q.draft);
  const { read, to = [] } = task;
  const isReading = useUiState(
    (s) => read !== undefined && [s.inspected?.uid, s.hovered?.uid].includes(read),
  );
  const pick = dragging || isReading ? null : (read ?? nextPick(task, prompt.q));
  const rects = (places: Landmark[]): Rect[] =>
    places.flatMap((at) => ('button' in at ? (dragging ? null : button) : rectOf(at, layout, board)) ?? []);
  const [from] = pick === null ? [] : rects([{ uid: pick }]);
  const goals = rects(to);
  // A card from the hand is dragged, so it matters at once where. Elsewhere one tap follows the other.
  const isDragged = to.some((at) => 'circle' in at);
  const lit = [...(from ? [from] : []), ...(from && !isDragged ? [] : goals)];
  const start = from ?? goals[0];
  const subject = at && rectOf(at, layout, board);
  return (
    <div ref={measure} aria-hidden="true">
      {subject && <span className={styles.subject} style={around(subject)} />}
      {lit.map(({ x, y, w, h }) => (
        <span
          key={`${x} ${y}`}
          className={classes(styles.beacon, w === h && styles.round)}
          style={around({ x, y, w, h })}
        />
      ))}
      {read !== undefined && <Reading isOpen={isReading} />}
      {isIdle && !dragging && start && (
        <Finger
          how={read !== undefined ? 'hold' : from && isDragged ? 'drag' : 'tap'}
          from={start}
          to={isDragged ? goals[0] : undefined}
        />
      )}
    </div>
  );
}

/** Reading a card is over once it has been open. Until then a ring shows how long a finger still has to stay. */
function Reading({ isOpen }: { isOpen: boolean }) {
  const match = useShownMatch();
  const wasOpen = useRef(false);
  useEffect(() => {
    if (wasOpen.current && !isOpen) match.nextNote();
    wasOpen.current = isOpen;
  }, [match, isOpen]);
  return isOpen ? null : <Hold />;
}

const isSame = (a: Rect | null, b: Rect | null): boolean =>
  a?.x === b?.x && a?.y === b?.y && a?.w === b?.w && a?.h === b?.h;

/** Where the main button is. It is not part of the table, so it is measured, again after every change. */
function useMainButton(): [Rect | null, RefObject<HTMLDivElement | null>] {
  const inside = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<Rect | null>(null);
  useLayoutEffect(() => {
    const screen = inside.current?.closest('[data-screen]');
    const box = screen?.querySelector(`${MAIN}:enabled`)?.getBoundingClientRect();
    const { left = 0, top = 0 } = screen?.getBoundingClientRect() ?? {};
    const next = box ? { x: box.x - left, y: box.y - top, w: box.width, h: box.height } : null;
    setPlace((old) => (isSame(old, next) ? old : next));
  });
  return [place, inside];
}

/** Nothing has been touched for a while, nor has anything changed. */
function useIdle(change: unknown): boolean {
  const [isIdle, setIdle] = useState(false);
  // biome-ignore lint/correctness/useExhaustiveDependencies: every change starts the time again
  useEffect(() => {
    let timer = 0;
    const wait = (): void => {
      clearTimeout(timer);
      setIdle(false);
      timer = window.setTimeout(() => setIdle(true), IDLE);
    };
    wait();
    window.addEventListener('pointerdown', wait, true);
    window.addEventListener('keydown', wait, true);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('pointerdown', wait, true);
      window.removeEventListener('keydown', wait, true);
    };
  }, [change]);
  return isIdle;
}
