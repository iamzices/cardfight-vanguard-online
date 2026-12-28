import { useState } from 'react';
import type { TriggerKind } from '#engine/types.ts';
import { CardFace } from '../../cards/CardFace.tsx';
import { lookUp } from '../../cards/glossary.ts';
import { NumberPlate } from '../../cards/NumberPlate.tsx';
import { TRIGGER_KINDS } from '../../cards/names.ts';
import { TriggerBlock } from '../../cards/TriggerBlock.tsx';
import { findCard } from '../../state/pool.ts';
import { Choice } from '../../ui/Choice.tsx';
import { CriticalIcon, DamageIcon, HandIcon } from '../../ui/icons.tsx';
import { amount } from '../../ui/numbers.ts';
import { Backdrop } from '../../world/Backdrop.tsx';
import { YOURS } from './cast.ts';
import shared from './figures.module.css';
import styles from './Triggers.module.css';

const KINDS = TRIGGER_KINDS.map((kind) => ({
  value: kind,
  label: (
    <span className={styles.kind}>
      <span className={styles.block}>
        <TriggerBlock kind={kind} />
      </span>
      <span className={styles.name}>{kind}</span>
    </span>
  ),
}));
const FRONT = [YOURS.grade2, YOURS.grade3, YOURS.attacker];
const VANGUARD = 1;
const HAND = 4;
const DAMAGE = 3;

/** Turns up one trigger after another and shows what it does to a front row, a hand and some damage. */
export function Triggers() {
  const [kind, setKind] = useState<TriggerKind>('critical');
  const bonus = (i: number): number =>
    kind === 'front' ? 10_000 : i !== VANGUARD ? 0 : kind === 'over' ? 100_000_000 : 10_000;
  const hand = HAND + (kind === 'draw' || kind === 'over' ? 1 : 0);
  const damage = DAMAGE - (kind === 'heal' ? 1 : 0);
  return (
    <div className={shared.figure}>
      <Choice label="Trigger" options={KINDS} value={kind} onChange={setKind} />
      <div className={`${shared.stage} ${styles.stage}`} data-nation="dark-states">
        <Backdrop nation="dark-states" variant="ground" />
        <div key={kind} className={styles.reveal}>
          <span className={shared.card}>
            <CardFace card={findCard(YOURS[kind])!} variant="unit" />
          </span>
        </div>
        <ul className={styles.units}>
          {FRONT.map((id, i) => {
            const card = findCard(id)!;
            return (
              <li key={id}>
                <span className={shared.card}>
                  <CardFace card={card} variant="unit" />
                </span>
                <NumberPlate kind="power" className={shared.plate} change={bonus(i) > 0 ? 'up' : undefined}>
                  {kind === 'over' && bonus(i) > 0 ? '100M+' : amount(card.power + bonus(i))}
                </NumberPlate>
                {i === VANGUARD && kind === 'critical' && (
                  <NumberPlate kind="power" change="up" className={shared.plate}>
                    <CriticalIcon title="Critical" />2
                  </NumberPlate>
                )}
              </li>
            );
          })}
        </ul>
        <div className={styles.counts}>
          <NumberPlate kind="shield" change={hand !== HAND ? 'up' : undefined}>
            <HandIcon title="Cards in hand" />
            {hand}
          </NumberPlate>
          <NumberPlate kind="shield" change={damage !== DAMAGE ? 'up' : undefined}>
            <DamageIcon title="Damage" />
            {damage}
          </NumberPlate>
        </div>
      </div>
      <p className={shared.say} role="status">
        {lookUp(`${kind} trigger`)?.meaning}
      </p>
    </div>
  );
}
