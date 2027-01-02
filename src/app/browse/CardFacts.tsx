import type { CardDef } from '#engine';
import { hasGrade } from '#engine/types.ts';
import { NumberPlate } from '../cards/NumberPlate.tsx';
import { kindOf } from '../cards/names.ts';
import { CriticalIcon } from '../ui/icons.tsx';
import { amount } from '../ui/numbers.ts';
import { NATION_INFO } from '../world/nations.ts';
import styles from './CardFacts.module.css';

/** What a card is, in one line, and below it the numbers of a unit, set as on the card. */
export function CardFacts({ card }: { card: CardDef }) {
  return (
    <>
      <p className={styles.kind}>{lineFor(card)}</p>
      {card.kind === 'unit' && <Numbers card={card} />}
    </>
  );
}

/** Grade, kind, race, World, and nation. */
function lineFor(card: CardDef): string {
  return [
    hasGrade(card) && `Grade ${card.grade}`,
    kindOf(card),
    card.race,
    card.world,
    card.nation ? NATION_INFO[card.nation].title : !card.token && 'Any nation',
    card.secondNation && NATION_INFO[card.secondNation].title,
  ]
    .filter(Boolean)
    .join(' · ');
}

function Numbers({ card: { power, critical, shield } }: { card: CardDef }) {
  return (
    <dl className={styles.numbers}>
      <div>
        <dt className="label">Power</dt>
        <dd>
          <NumberPlate kind="power">{amount(power)}</NumberPlate>
        </dd>
      </div>
      <div>
        <dt className="label">Critical</dt>
        <dd>
          <NumberPlate kind="critical" className={styles.critical}>
            <CriticalIcon />
            {critical}
          </NumberPlate>
        </dd>
      </div>
      {shield !== null && (
        <div>
          <dt className="label">Shield</dt>
          <dd>
            <NumberPlate kind="shield">{amount(shield)}</NumberPlate>
          </dd>
        </div>
      )}
    </dl>
  );
}
