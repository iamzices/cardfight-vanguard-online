import type { CardDef } from '#engine/types.ts';
import { PowerIcon, ShieldIcon } from '../ui/icons.tsx';
import { NATION_INFO } from '../world/nations.ts';
import { CardText } from './CardText.tsx';
import { GradeBadge } from './GradeBadge.tsx';
import { NamePlate } from './NamePlate.tsx';
import { NumberPlate } from './NumberPlate.tsx';
import { kindOf } from './names.ts';
import styles from './PlainFace.module.css';
import { TriggerBlock } from './TriggerBlock.tsx';

/** A card in words, laid out like a printed one, for when there is no picture of it. */
export function PlainFace({ card }: { card: CardDef }) {
  return (
    <div className={styles.face}>
      {card.kind !== 'crest' && (
        <GradeBadge nation={card.nation} grade={card.grade} className={styles.grade} />
      )}
      {card.trigger && <TriggerBlock kind={card.trigger} className={styles.trigger} />}
      <strong className={styles.name}>{card.name}</strong>
      <CardText card={card} className={styles.rules} />
      <NamePlate of={card} className={styles.plate} />
      <div className={styles.foot}>
        {card.kind === 'unit' && (
          <NumberPlate kind="power">
            <PowerIcon title="Power" />
            {card.power}
          </NumberPlate>
        )}
        {card.kind === 'unit' && card.shield !== null && (
          <NumberPlate kind="shield">
            <ShieldIcon title="Shield" />
            {card.shield}
          </NumberPlate>
        )}
        <span className={styles.kind}>
          {[card.nation && NATION_INFO[card.nation].title, kindOf(card)].filter(Boolean).join(' · ')}
        </span>
      </div>
    </div>
  );
}
