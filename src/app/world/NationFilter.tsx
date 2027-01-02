import { NATIONS, type Nation } from '#engine/types.ts';
import { Toggle, Toggles } from '../ui/Toggles.tsx';
import { Emblem } from './Emblem.tsx';
import styles from './NationFilter.module.css';
import { NATION_INFO } from './nations.ts';

interface NationFilterProps {
  value: Nation | null;
  onChange: (nation: Nation | null) => void;
}

/** The emblems of all nations, to see only what is of one. Pressing it again shows everything. */
export function NationFilter({ value, onChange }: NationFilterProps) {
  return (
    <Toggles label="Nation">
      {NATIONS.map((nation) => (
        <Toggle
          key={nation}
          on={nation === value}
          label={NATION_INFO[nation].title}
          onClick={() => onChange(nation === value ? null : nation)}
        >
          <span className={styles.emblem}>
            <Emblem nation={nation} />
          </span>
        </Toggle>
      ))}
    </Toggles>
  );
}
