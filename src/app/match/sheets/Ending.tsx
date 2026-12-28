import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { findCard } from '#cards/pool.ts';
import type { Side, TriggerKind } from '#engine';
import type { Friend } from '#match/friends/room.ts';
import { CardFace } from '../../cards/CardFace.tsx';
import { NumberPlate } from '../../cards/NumberPlate.tsx';
import { LightShow } from '../../fx/LightShow.tsx';
import { applause } from '../../fx/recipes.ts';
import { toneOf } from '../../fx/tones.ts';
import { Button } from '../../ui/Button.tsx';
import { classes } from '../../ui/classes.ts';
import { TriggerIcon } from '../../ui/icons.tsx';
import { isCalm } from '../../ui/motion.ts';
import { Backdrop } from '../../world/Backdrop.tsx';
import { Ring } from '../../world/Ring.tsx';
import type { Board } from '../core/board.ts';
import { type Blow, moral } from '../core/story.ts';
import { focusButton } from '../input/stops.ts';
import { useMatchState } from '../state/context.ts';
import styles from './Ending.module.css';
import type { Way } from './Status.tsx';

interface EndingProps {
  board: Board;
  onLeave: () => void;
  /** After a won tutorial. */
  onNext?: Way;
  onChoose?: () => void;
  onRematch?: () => void;
  friend?: Friend;
}

const AGAIN: Record<Friend, string> = {
  here: 'Play again',
  asked: 'Waiting',
  offered: 'Accept rematch',
  away: 'Friend away',
  left: 'Friend left',
};

/** Who won, the card that did it, and what next. The table can still be looked at. */
export function Ending(props: EndingProps) {
  const { board, onLeave, onNext, onChoose, onRematch, friend = 'here' } = props;
  const story = useMatchState((s) => s.story);
  const practice = useMatchState((s) => s.practice);
  const settled = useMatchState((s) => s.moment === null);
  const [hidden, setHidden] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const { view, you, foe, players } = board;
  const show = view.winner !== null && settled;
  useEffect(() => {
    if (show && !hidden) title.current?.focus();
  }, [show, hidden]);
  if (!show) return null;
  if (hidden)
    return (
      <div ref={focusButton} className={styles.back} data-panel>
        <Button look="primary" onClick={() => setHidden(false)}>
          Result
        </Button>
      </div>
    );
  const won = view.winner === you;
  const blow = view.reason === 'damage' ? story.blow : null;
  const words = moral(story, view, players);
  return (
    <div
      className={classes(styles.ending, won ? styles.won : styles.lost)}
      data-panel
      data-nation={players[won ? you : foe].nation}
      role="dialog"
      aria-modal="true"
      aria-label="Result"
    >
      <Backdrop variant="ground" nation={players[won ? you : foe].nation} />
      <Fireworks won={won} />
      {blow && <Striker blow={blow} />}
      <div className={styles.words}>
        <h2 ref={title} tabIndex={-1} className={styles.title}>
          {won ? 'Victory' : 'Defeat'}
        </h2>
        {practice && <p className={`label ${styles.practice}`}>Practice</p>}
        {/* The card says it all, if one dealt the last damage; every other end needs words. */}
        {words && <p className={blow ? 'visually-hidden' : styles.moral}>{words}</p>}
        {view.turn > 0 && (
          <div className={styles.duel}>
            <Player board={board} side={you} triggers={story.triggers[you]} />
            <p className={styles.turn}>
              <span className="label">Turn</span> <b className="num">{view.turn}</b>
            </p>
            <Player board={board} side={foe} triggers={story.triggers[foe]} />
          </div>
        )}
        <div className={styles.actions}>
          {won && onNext ? (
            <Button look="primary" size="l" onClick={onNext.run}>
              {onNext.label}
            </Button>
          ) : (
            onRematch && (
              <Button
                look="primary"
                size="l"
                disabled={friend !== 'here' && friend !== 'offered'}
                onClick={onRematch}
              >
                {AGAIN[friend]}
              </Button>
            )
          )}
          {onChoose && <Button onClick={onChoose}>Other decks</Button>}
          <Button size={onRematch ? 'm' : 'l'} onClick={onLeave}>
            Leave
          </Button>
          <Button size={onRematch ? 'm' : 'l'} onClick={() => setHidden(true)}>
            View table
          </Button>
        </div>
      </div>
    </div>
  );
}

/** The card that dealt the last damage. It comes from where it has just struck, and stays in front of its circle. */
function Striker({ blow }: { blow: Blow }) {
  const place = useRef<HTMLDivElement>(null);
  const card = findCard(blow.attacker);
  useLayoutEffect(() => {
    const el = place.current;
    const unit = el?.closest('[data-screen]')?.querySelector(`[data-uid="${blow.uid}"]`);
    if (!el || !unit || isCalm()) return;
    const from = unit.getBoundingClientRect();
    const to = el.getBoundingClientRect();
    const x = from.x + from.width / 2 - (to.x + to.width / 2);
    const y = from.y + from.height / 2 - (to.y + to.height / 2);
    // It has rested to attack, so it lies on its side.
    const lies = from.width > from.height;
    const scale = Math.max(from.width, from.height) / to.height;
    const flight = el.animate(
      [
        { transform: `translate(${x}px, ${y}px) rotate(${lies ? 90 : 0}deg) scale(${scale})` },
        { transform: 'none' },
      ],
      { duration: 640, easing: 'cubic-bezier(0.3, 0, 0.15, 1)' },
    );
    return () => flight.cancel();
  }, [blow.uid]);
  if (!card) return null;
  return (
    <div className={styles.striker} data-blow>
      <Ring vanguard={card.nation} className={styles.ring} />
      <div ref={place} className={styles.card}>
        <CardFace card={card} variant="unit" />
      </div>
    </div>
  );
}

interface PlayerProps {
  board: Board;
  side: Side;
  triggers: readonly TriggerKind[];
}
/** How a player stood at the end, and which triggers they had. */
function Player({ board, side, triggers }: PlayerProps) {
  const { damage, loseAt } = board.view.sides[side];
  const { name, nation, cover } = board.players[side];
  const card = findCard(cover);
  return (
    <div className={styles.player} data-nation={nation}>
      <span className={styles.portrait}>{card && <CardFace card={card} variant="art" />}</span>
      <NumberPlate kind={board.view.winner === side ? 'shield' : 'attack'} className={styles.damage}>
        <span className="visually-hidden">{name}, damage</span>
        {damage.length}/{loseAt}
      </NumberPlate>
      <span className={styles.triggers}>
        {triggers.map((kind, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: their order is what tells them apart
          <TriggerIcon key={i} kind={kind} />
        ))}
      </span>
    </div>
  );
}

/** Beams behind the winning card and a rain of gold. Whoever has lost sees only ashes. */
function Fireworks({ won }: { won: boolean }) {
  return (
    <LightShow
      begin={(stage, canvas) => {
        const { clientWidth: width, clientHeight: height } = canvas;
        applause(stage, { width, height, won, card: middleOf(canvas), gold: toneOf('--pick') });
      }}
    />
  );
}
/** The middle of the card beside the words, or of the words if no card dealt the last blow. */
function middleOf(canvas: HTMLCanvasElement): { x: number; y: number; h: number } {
  const root = canvas.closest('[role=dialog]')!;
  const at = (root.querySelector('[data-blow]') ?? root.querySelector('h2'))!.getBoundingClientRect();
  const { left, top } = root.getBoundingClientRect();
  return { x: at.x - left + at.width / 2, y: at.y - top + at.height / 2, h: Math.max(at.height, 240) };
}
