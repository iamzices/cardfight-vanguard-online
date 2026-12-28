import { findCard } from '#cards/pool.ts';
import { CardHead } from '../../cards/CardHead.tsx';
import { RulesText } from '../../cards/RulesText.tsx';
import { classes } from '../../ui/classes.ts';
import { Leaving } from '../../ui/Leaving.tsx';
import { abilityText } from '../core/board.ts';
import type { Frame } from '../core/frame.ts';
import type { AbilityBeat } from '../core/pace.ts';
import { useMatchClient, useMatchState } from '../state/context.ts';
import styles from './AbilityCue.module.css';

/** What the opponent's ability says, from the moment it is used until all it does has been shown. */
export function AbilityCue({ frame }: { frame: Frame }) {
  const { you } = useMatchClient();
  const cause = useMatchState((s) => s.cause);
  return (
    <Leaving ms={220}>
      {cause !== null && cause.side !== you && (
        <Cue key={`${cause.uid}.${cause.text}`} cause={cause} frame={frame} />
      )}
    </Leaving>
  );
}

function Cue({ cause, frame }: { cause: AbilityBeat; frame: Frame }) {
  const card = findCard(cause.def);
  if (!card) return null;
  const text = abilityText(cause);
  const { portrait, reader, width, height, dock, hand } = frame;
  // Where cards are read, or else where your buttons are, on a phone with your hand: nobody needs them meanwhile.
  const place = reader
    ? { left: reader.x, top: reader.y, width: reader.w, maxHeight: reader.h }
    : portrait
      ? { left: 6, width: width - 12, bottom: 6, minHeight: hand.h }
      : { left: dock.x, width: dock.w, bottom: height - dock.y - dock.h, maxHeight: dock.h };
  return (
    <aside className={classes(styles.cue, !reader && styles.low)} style={place} data-nation={card.nation}>
      <CardHead card={card} />
      {text && (
        <div className={styles.text}>
          <RulesText text={text} />
        </div>
      )}
    </aside>
  );
}
