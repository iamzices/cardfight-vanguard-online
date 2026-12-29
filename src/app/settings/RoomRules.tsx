import type { RoomRules } from '#match/protocol.ts';
import { Switch } from '../ui/Switch.tsx';
import styles from './RoomRules.module.css';

/** What each rule is called, and what it is about. */
export const RULES: Record<keyof RoomRules, { label: string; hint: string }> = {
  guardHelp: { label: 'Guard help', hint: 'Suggested guards and trigger odds' },
  banList: { label: 'Ban list', hint: 'Only tournament legal decks' },
};
const ORDER = Object.keys(RULES) as (keyof RoomRules)[];

/** For whoever opens a room: what counts in it. */
export function RuleSwitches({
  rules,
  onChange,
}: {
  rules: RoomRules;
  onChange: (rules: RoomRules) => void;
}) {
  return (
    <div className={styles.switches}>
      {ORDER.map((rule) => (
        <Switch
          key={rule}
          {...RULES[rule]}
          checked={rules[rule]}
          onChange={(on) => onChange({ ...rules, [rule]: on })}
        />
      ))}
    </div>
  );
}

/** For everybody else in the room. `null` as long as nobody knows. */
export function RuleList({ rules }: { rules: RoomRules | null }) {
  return (
    <dl className={styles.list}>
      {ORDER.map((rule) => (
        <div key={rule} className={styles.rule}>
          <dt>{RULES[rule].label}</dt>
          <dd>{rules ? (rules[rule] ? 'On' : 'Off') : '…'}</dd>
        </div>
      ))}
    </dl>
  );
}
