import { SearchField } from '../ui/SearchField.tsx';
import { NationFilter } from '../world/NationFilter.tsx';
import styles from './DeckSearch.module.css';
import type { Wanted } from './search.ts';

interface DeckSearchProps {
  /** What is looked for, for screen readers. */
  label: string;
  wanted: Wanted;
  onChange: (wanted: Wanted) => void;
}

/** Looking through decks or vanguards, by nation and by whatever is typed. */
export const DeckSearch = ({ label, wanted, onChange }: DeckSearchProps) => (
  <div className={styles.search}>
    <NationFilter value={wanted.nation} onChange={(nation) => onChange({ ...wanted, nation })} />
    <SearchField label={label} value={wanted.text} onChange={(text) => onChange({ ...wanted, text })} />
  </div>
);
