import { useDeferredValue, useState } from 'react';
import { SearchField } from '../ui/SearchField.tsx';
import styles from './Glossary.module.css';
import { GLOSSARY, type GlossaryEntry, searchGlossary, TOPICS, type TopicId } from './glossary.ts';
import { NothingFound } from './NothingFound.tsx';
import { RulesText } from './RulesText.tsx';

const TOPIC_IDS = Object.keys(TOPICS) as TopicId[];

/** Every game word and its meaning. */
export function Glossary() {
  const [text, setText] = useState('');
  const wanted = useDeferredValue(text);
  const found = wanted.trim() ? searchGlossary(wanted) : null;
  return (
    <div className={styles.glossary}>
      <SearchField label="Search the glossary" value={text} onChange={setText} />
      {found ? (
        found.length > 0 ? (
          <Entries entries={found} />
        ) : (
          <NothingFound what="words" onClear={() => setText('')} />
        )
      ) : (
        TOPIC_IDS.map((topic) => (
          <section key={topic}>
            <h3 className={styles.topic}>{TOPICS[topic]}</h3>
            <Entries entries={GLOSSARY.filter((entry) => entry.topic === topic)} />
          </section>
        ))
      )}
    </div>
  );
}

function Entries({ entries }: { entries: GlossaryEntry[] }) {
  return (
    <dl>
      {entries.map(({ term, meaning }) => (
        <div key={term} className={styles.entry}>
          <dt>{term}</dt>
          <dd>
            <RulesText text={meaning} />
          </dd>
        </div>
      ))}
    </dl>
  );
}
