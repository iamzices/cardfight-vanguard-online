import { useEffect, useState } from 'react';
import { findCard } from '#cards/pool.ts';
import type { PlayerInfo } from '#match/protocol.ts';
import { play } from '../../audio/index.ts';
import { CardFace } from '../../cards/CardFace.tsx';
import { FittedName } from '../../cards/FittedName.tsx';
import type { Stage } from '../../fx/canvas.ts';
import { LightShow } from '../../fx/LightShow.tsx';
import { clash } from '../../fx/recipes.ts';
import { toneOf } from '../../fx/tones.ts';
import { classes } from '../../ui/classes.ts';
import { Backdrop } from '../../world/Backdrop.tsx';
import { Ring } from '../../world/Ring.tsx';
import { useMatchClient } from '../state/context.ts';
import { time } from '../state/timing.ts';
import styles from './FaceOff.module.css';

/** Milliseconds at normal speed: the two meet, the match begins behind them, and they make way for the table. */
const CLASH = 540;
const BEGIN = 1300;
const PART = 1420;
const GONE = PART + 460;

interface FaceOffProps {
  /** The table is about to be seen: the match can begin. */
  onBegin: () => void;
  /** Nothing of this is left on the screen. */
  onDone: () => void;
}

/** Before the first card is dealt, the two decks face each other. Then their halves part and become the table. */
export function FaceOff({ onBegin, onDone }: FaceOffProps) {
  const { players, you } = useMatchClient();
  const [parting, setParting] = useState(false);
  const foe = you === 0 ? 1 : 0;

  /** Whoever has seen it often enough taps or presses a key, and is at the table. */
  const skip = (): void => {
    onBegin();
    onDone();
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: it runs once, from the beginning to the end
  useEffect(() => {
    const press = (event: KeyboardEvent): void => {
      if (event.repeat || !['Enter', ' ', 'Escape'].includes(event.key)) return;
      // Before the table hears of it.
      event.stopPropagation();
      event.preventDefault();
      skip();
    };
    window.addEventListener('keydown', press, { capture: true });
    play('clash', time(CLASH - 120));
    const timers = [
      setTimeout(onBegin, time(BEGIN)),
      setTimeout(() => setParting(true), time(PART)),
      setTimeout(onDone, time(GONE)),
    ];
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener('keydown', press, { capture: true });
    };
  }, []);
  const meet = (stage: Stage, { clientWidth, clientHeight }: HTMLCanvasElement): void => {
    const tone = (player: PlayerInfo) => toneOf('--glow', player.nation);
    const at = { x: clientWidth / 2, y: clientHeight / 2 };
    clash(stage, at, clientHeight, [tone(players[foe]), tone(players[you])], CLASH);
  };

  return (
    <div className={classes(styles.stage, parting && styles.parting)} onPointerDown={skip}>
      <Half player={players[foe]} side="far" />
      <Half player={players[you]} side="near" />
      <LightShow begin={meet} />
      <span className={styles.versus} aria-hidden="true">
        VS
      </span>
      <p className="visually-hidden" role="status">
        {players[you].name} against {players[foe].name}
      </p>
    </div>
  );
}

function Half({ player, side }: { player: PlayerInfo; side: 'far' | 'near' }) {
  const cover = findCard(player.cover);
  return (
    <section className={classes(styles.half, styles[side])} data-nation={player.nation} aria-hidden="true">
      <div className={styles.ground}>
        <Backdrop nation={player.nation} variant="ground" />
      </div>
      <div className={styles.stand}>
        <span className={styles.ring}>
          <Ring vanguard={player.nation} state="usable" />
        </span>
        <div className={styles.card}>{cover && <CardFace card={cover} />}</div>
      </div>
      <div className={styles.names}>
        <span className={styles.player}>{player.name}</span>
        {player.deckName && <FittedName of={{ name: player.deckName, nation: player.nation }} />}
      </div>
    </section>
  );
}
