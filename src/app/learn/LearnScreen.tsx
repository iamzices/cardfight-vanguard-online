import { type ComponentType, useEffect, useRef, useState } from 'react';
import { Glossary } from '../cards/Glossary.tsx';
import { Page } from '../page/Page.tsx';
import { href } from '../state/router.ts';
import { takeFocus } from '../ui/focus.ts';
import { isCalm } from '../ui/motion.ts';
import { Backdrop } from '../world/Backdrop.tsx';
import { CHAPTERS, type Chapter } from './chapters.ts';
import { FirstMatch } from './FirstMatch.tsx';
import { Costs } from './figures/Costs.tsx';
import { Goal } from './figures/Goal.tsx';
import { Guarding } from './figures/Guarding.tsx';
import { Riding } from './figures/Riding.tsx';
import { TheTable } from './figures/TheTable.tsx';
import { Triggers } from './figures/Triggers.tsx';
import { Turn } from './figures/Turn.tsx';
import styles from './LearnScreen.module.css';

const FIGURES: Record<Chapter, ComponentType> = {
  goal: Goal,
  table: TheTable,
  turn: Turn,
  guard: Guarding,
  triggers: Triggers,
  ride: Riding,
  costs: Costs,
  glossary: Glossary,
};
const CONTENTS = Object.entries(CHAPTERS).map(([id, title]) => ({
  id,
  title,
  Figure: FIGURES[id as Chapter],
}));

const chapter = (id: string): HTMLElement | null => document.getElementById(id);
/** Brings a chapter into view, and has the keyboard go on from there. */
function goTo(id: string): void {
  chapter(id)?.scrollIntoView();
  takeFocus(chapter(id)?.querySelector('h2'));
}

/** The guide: a figure to play with for everything that matters, and the meaning of every game word. */
export function LearnScreen({ topic }: { topic?: string }) {
  useEffect(() => {
    if (topic) goTo(topic);
  }, [topic]);
  return (
    <Page nation="keter-sanctuary" title="Learn">
      <div className={styles.light}>
        <Backdrop nation={null} />
      </div>
      <FirstMatch />
      <Contents topic={topic} />
      <div className={styles.chapters}>
        {CONTENTS.map(({ id, title, Figure }) => (
          <section key={id} id={id} className={styles.chapter} aria-labelledby={`title-${id}`}>
            <h2 id={`title-${id}`} tabIndex={-1}>
              {title}
            </h2>
            <Figure />
          </section>
        ))}
      </div>
    </Page>
  );
}

/** The way to every chapter. The one being read is marked, and in view where the row is wider than the screen. */
function Contents({ topic }: { topic?: string }) {
  const row = useRef<HTMLElement>(null);
  const [current, setCurrent] = useState(CONTENTS[0]!.id);
  useEffect(() => {
    // The last one that has begun above a line in the upper third of the screen is being read.
    const mark = (): void => {
      const line = window.innerHeight * 0.3 + 1;
      const read = CONTENTS.findLast(({ id }) => chapter(id)!.getBoundingClientRect().top < line);
      setCurrent((read ?? CONTENTS[0]!).id);
    };
    // It only has to be looked for again when one of them crosses that line.
    const crossings = new IntersectionObserver(mark, { rootMargin: '-30% 0px -69%' });
    for (const { id } of CONTENTS) crossings.observe(chapter(id)!);
    return () => crossings.disconnect();
  }, []);
  // biome-ignore lint/correctness/useExhaustiveDependencies: the mark has moved
  useEffect(() => {
    const link = row.current?.querySelector<HTMLElement>('[aria-current]');
    if (!row.current || !link) return;
    const left = link.offsetLeft - (row.current.clientWidth - link.offsetWidth) / 2;
    row.current.scrollTo({ left, behavior: isCalm() ? 'instant' : 'smooth' });
  }, [current]);
  return (
    <nav ref={row} className={styles.contents} aria-label="Chapters">
      {CONTENTS.map(({ id, title }) => (
        <a
          key={id}
          href={href({ screen: 'learn', topic: id })}
          // Leads there again after one has scrolled away. The way to any other begins with its address.
          onClick={() => id === topic && goTo(id)}
          className={styles.link}
          aria-current={id === current ? 'location' : undefined}
        >
          {title}
        </a>
      ))}
    </nav>
  );
}
