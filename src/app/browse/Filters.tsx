import { useState } from 'react';
import { NATIONS } from '#engine/types.ts';
import { TRIGGER_KINDS } from '../cards/names.ts';
import { LINES, linesOf } from '../state/pool.ts';
import { Button } from '../ui/Button.tsx';
import { Dialog } from '../ui/Dialog.tsx';
import { FilterIcon, ForwardIcon, TriggerIcon } from '../ui/icons.tsx';
import { count } from '../ui/numbers.ts';
import { SearchField } from '../ui/SearchField.tsx';
import { Toggle, Toggles } from '../ui/Toggles.tsx';
import { capital } from '../ui/text.ts';
import { useMedia } from '../ui/useMedia.ts';
import { NationFilter } from '../world/NationFilter.tsx';
import { NATION_INFO } from '../world/nations.ts';
import styles from './Filters.module.css';
import { type CardFilters, type CardType, type Found, NO_FILTERS } from './search.ts';

const TYPES: { value: CardType; label: string }[] = [
  { value: 'unit', label: 'Units' },
  { value: 'trigger', label: 'Triggers' },
  { value: 'sentinel', label: 'Sentinels' },
  { value: 'order', label: 'Orders' },
];
const GRADES = [0, 1, 2, 3, 4];

interface FiltersProps {
  filters: CardFilters;
  /** What they have found. */
  found: Found;
  onChange: (filters: CardFilters) => void;
  /** Leaves out the nations where that is already settled, as when building a deck. */
  inNation?: boolean;
}

/**
 * The search box with everything that narrows it down: in view where there is room, in a sheet on phones. Below it
 * stands how many cards that leaves. Whatever is chosen, it stays as high as it is, so that the cards under it never
 * move.
 */
export function Filters({ filters, found, onChange, inNation = false }: FiltersProps) {
  const narrow = useMedia('(max-width: 900px)');
  const [open, setOpen] = useState(false);
  const active =
    Number(!!filters.nation && !inNation) +
    Number(!!filters.line) +
    filters.grades.length +
    Number(!!filters.type) +
    Number(!!filters.trigger);
  const clear = (): void =>
    onChange({ ...NO_FILTERS, text: filters.text, ...(inNation && { nation: filters.nation }) });

  const search = (
    <SearchField
      label="Search cards"
      value={filters.text}
      onChange={(text) => onChange({ ...filters, text })}
    />
  );
  const controls = <Controls filters={filters} onChange={onChange} inNation={inNation} />;
  const n = found.cards.length + found.mentions.length;
  const result = (
    <div className={styles.result}>
      <p role="status">
        {found.instead && (
          <>
            Showing <b>{found.instead}</b> ·{' '}
          </>
        )}
        {n > 0 && count(n, 'card')}
      </p>
      {active > 0 && (
        <Button look="quiet" size="s" onClick={clear}>
          Clear
        </Button>
      )}
    </div>
  );
  if (!narrow)
    return (
      <div className={styles.filters}>
        {search}
        <div className={styles.controls}>{controls}</div>
        {result}
      </div>
    );
  return (
    <div className={`${styles.filters} ${styles.narrow}`}>
      {search}
      <Button
        icon={<FilterIcon />}
        data-on={active > 0 || undefined}
        aria-label={active ? `Filters, ${active} active` : 'Filters'}
        onClick={() => setOpen(true)}
      />
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Filters"
        actions={
          <>
            <Button onClick={clear} disabled={!active}>
              Clear
            </Button>
            <Button look="primary" onClick={() => setOpen(false)}>
              Done
            </Button>
          </>
        }
      >
        <div className={styles.controls}>{controls}</div>
      </Dialog>
      {result}
    </div>
  );
}

function Controls({ filters, onChange, inNation }: Omit<FiltersProps, 'found'>) {
  const set = (change: Partial<CardFilters>): void => onChange({ ...filters, ...change });
  const lines = filters.nation ? linesOf(filters.nation) : LINES;
  return (
    <>
      {!inNation && (
        <NationFilter value={filters.nation} onChange={(nation) => set({ nation, line: null })} />
      )}
      {/* All triggers are grade 0, so for them the kind takes the place of the grade. */}
      {filters.type === 'trigger' ? (
        <Toggles label="Trigger">
          {TRIGGER_KINDS.map((kind) => (
            <Toggle
              key={kind}
              on={filters.trigger === kind}
              label={`${capital(kind)} triggers`}
              onClick={() => set({ trigger: filters.trigger === kind ? null : kind })}
            >
              <TriggerIcon kind={kind} />
            </Toggle>
          ))}
        </Toggles>
      ) : (
        <Toggles label="Grade">
          {GRADES.map((grade) => (
            <Toggle
              key={grade}
              on={filters.grades.includes(grade)}
              label={`Grade ${grade}`}
              onClick={() =>
                set({
                  grades: filters.grades.includes(grade)
                    ? filters.grades.filter((g) => g !== grade)
                    : [...filters.grades, grade],
                })
              }
            >
              <span className="num">{grade}</span>
            </Toggle>
          ))}
        </Toggles>
      )}
      <Toggles label="Type">
        {TYPES.map(({ value, label }) => (
          <Toggle
            key={value}
            on={filters.type === value}
            onClick={() =>
              set({
                type: filters.type === value ? null : value,
                trigger: null,
                grades: value === 'trigger' ? [] : filters.grades,
              })
            }
          >
            {label}
          </Toggle>
        ))}
      </Toggles>
      <span className={styles.line} data-on={!!filters.line || undefined}>
        <select
          className={styles.select}
          aria-label="Vanguard"
          value={filters.line ?? ''}
          onChange={(e) => set({ line: e.target.value || null })}
        >
          <option value="">Vanguard</option>
          {[...NATIONS, null].map((nation) => {
            const here = lines.filter((line) => line.nation === nation);
            return (
              here.length > 0 && (
                <optgroup key={nation} label={nation ? NATION_INFO[nation].title : 'Any nation'}>
                  {here.map((line) => (
                    <option key={line.id} value={line.id}>
                      {line.title}
                    </option>
                  ))}
                </optgroup>
              )
            );
          })}
        </select>
        <ForwardIcon className={styles.arrow} />
      </span>
    </>
  );
}
