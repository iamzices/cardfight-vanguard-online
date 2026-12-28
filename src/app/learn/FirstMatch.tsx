import { useState } from 'react';
import { CardFace } from '../cards/CardFace.tsx';
import { UnfinishedMatch } from '../page/UnfinishedMatch.tsx';
import { canContinue, playLesson, useMatches } from '../state/match.ts';
import { usePlayer } from '../state/player.ts';
import { findCard } from '../state/pool.ts';
import { Button } from '../ui/Button.tsx';
import { CheckIcon } from '../ui/icons.tsx';
import { Backdrop } from '../world/Backdrop.tsx';
import styles from './FirstMatch.module.css';
import { THEIRS, YOURS } from './figures/cast.ts';

/** The way into the tutorial, at the top of the guide: its two rivals, face to face. */
export function FirstMatch() {
  const done = usePlayer((s) => s.lessonDone);
  const unfinished = useMatches(canContinue);
  const [asking, setAsking] = useState(false);
  return (
    <header className={styles.first}>
      <div className={styles.yours}>
        <Backdrop nation="keter-sanctuary" variant="ground" />
      </div>
      <div className={styles.theirs}>
        <Backdrop nation="dragon-empire" variant="ground" />
      </div>
      <span className={styles.rival}>
        <CardFace card={findCard(YOURS.grade2)!} variant="unit" />
      </span>
      <Button
        look="primary"
        size="l"
        className={styles.start}
        icon={done && <CheckIcon title="Done" />}
        onClick={() => (unfinished ? setAsking(true) : playLesson())}
      >
        Start tutorial
      </Button>
      <span className={styles.rival}>
        <CardFace card={findCard(THEIRS.vanguard)!} variant="unit" />
      </span>
      <UnfinishedMatch
        open={asking}
        onClose={() => setAsking(false)}
        instead={{ label: 'Start tutorial', run: () => playLesson() }}
      />
    </header>
  );
}
