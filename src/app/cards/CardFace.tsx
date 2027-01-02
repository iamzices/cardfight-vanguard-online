import { useState } from 'react';
import { type CardDef, hasGrade } from '#engine/types.ts';
import { classes } from '../ui/classes.ts';
import { cardPicture, keptPicture, printOf, smallPicture } from './art.ts';
import back from './back.webp';
import styles from './CardFace.module.css';
import { GradeBadge } from './GradeBadge.tsx';
import { PlainFace } from './PlainFace.tsx';
import { TriggerBlock } from './TriggerBlock.tsx';

interface CardFaceProps {
  card: CardDef;
  /**
   * `full` is for reading. `unit` is for the table and for lists: wherever it is shown so small that the printed
   * grade and trigger cannot be read, both are drawn again on top of themselves. `art` is the bare picture.
   */
  variant?: 'full' | 'unit' | 'art';
  /** What it counts as now, if that is not its printed grade. */
  grade?: number;
}

/**
 * A card's front: the picture of the printed card, whole. Fills its container, which must have a card's
 * proportions (`--card`). Without a picture, a plain face says the same.
 */
export function CardFace({ card, variant = 'full', grade }: CardFaceProps) {
  const [picture, setPicture] = useState<{ of: string; is: 'here' | 'missing' } | null>(null);
  const is = picture?.of === card.id ? picture.is : 'coming';
  const small = variant !== 'full';
  const kept = keptPicture(card);
  // Lies underneath until the picture in the right size has come.
  const meanwhile = kept ?? (small ? undefined : smallPicture(card));
  return (
    <div
      className={styles.face}
      data-card={printOf(card)}
      data-nation={card.nation ?? undefined}
      style={meanwhile ? { backgroundImage: `url("${meanwhile}")` } : undefined}
    >
      {is === 'missing' ? (
        <PlainFace card={card} />
      ) : (
        <img
          key={card.id}
          {...cardPicture(card, small ? 'auto, 180px' : '420px')}
          className={is === 'here' ? styles.here : undefined}
          loading={small ? 'lazy' : 'eager'}
          alt={card.name}
          draggable={false}
          decoding="async"
          onLoad={() => setPicture({ of: card.id, is: 'here' })}
          onError={() => {
            if (!kept) setPicture({ of: card.id, is: 'missing' });
          }}
        />
      )}
      {variant === 'unit' && (kept || is === 'here') && (
        <>
          {hasGrade(card) && (
            <GradeBadge
              nation={card.nation}
              grade={grade ?? card.grade}
              className={classes(styles.grade, grade !== undefined && styles.changed)}
            />
          )}
          {card.trigger && (
            <TriggerBlock kind={card.trigger} className={classes(styles.trigger, styles[card.trigger])} />
          )}
        </>
      )}
    </div>
  );
}

/** A card's back, the same for every card so that it gives nothing away. */
export function CardBack() {
  return <img src={back} alt="" className={styles.back} draggable={false} />;
}
