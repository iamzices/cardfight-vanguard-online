import { type Ref, useState } from 'react';
import { findCard } from '#cards/pool.ts';
import { CardHead } from '../../cards/CardHead.tsx';
import { CardText } from '../../cards/CardText.tsx';
import { GradeBadge } from '../../cards/GradeBadge.tsx';
import { type GlossaryEntry, lookUp } from '../../cards/glossary.ts';
import { HeldCard } from '../../cards/HeldCard.tsx';
import { TriggerWords } from '../../cards/TriggerWords.tsx';
import { classes } from '../../ui/classes.ts';
import { CriticalIcon, PowerIcon, ShieldIcon, TwinDriveIcon } from '../../ui/icons.tsx';
import { amount, signed } from '../../ui/numbers.ts';
import type { Board } from '../core/board.ts';
import { FLAGS, listed, MARKS } from '../core/words.ts';
import type { Inspected } from '../state/ui.ts';
import styles from './CardDetails.module.css';

/** On a phone an explanation appears below what fits on the screen. */
const intoView = (el: HTMLElement | null): void => el?.scrollIntoView({ block: 'nearest' });

interface CardDetailsProps {
  board: Board;
  item: Inspected;
  /** Where the card is: beside its text, above it, or above it as no more than a strip, for want of room. */
  shape: 'beside' | 'above' | 'strip';
  /** What it is shown in has its name as the title. */
  titled?: boolean;
  /** Symbols in the text can be tapped to find out what they mean. */
  explains?: boolean;
  /** What scrolls if the text is long. */
  words?: Ref<HTMLDivElement>;
}

/** The printed card, large, with its text in readable form and what is different about it right now. */
export function CardDetails({
  board,
  item,
  shape,
  titled = false,
  explains = false,
  words,
}: CardDetailsProps) {
  const [term, setTerm] = useState<GlossaryEntry | null>(null);
  const card = findCard(item.def);
  if (!card) return null;
  return (
    <div className={classes(styles.details, shape !== 'beside' && styles.tall)}>
      {shape === 'strip' ? (
        <CardHead card={card} />
      ) : (
        <div className={styles.card}>
          <HeldCard card={card} uid={item.uid} />
        </div>
      )}
      <div ref={words} className={classes(styles.words, shape !== 'beside' && styles.below)}>
        {shape !== 'strip' && !titled && <h3 className={styles.name}>{card.name}</h3>}
        {item.uid !== undefined && <Now board={board} uid={item.uid} />}
        <TriggerWords card={card} />
        <CardText
          card={card}
          className={styles.text}
          used={item.uid === undefined ? undefined : board.card(item.uid)?.used}
          highlight={item.ability ?? undefined}
          onTerm={explains ? (word) => setTerm(lookUp(word) ?? null) : undefined}
        />
        {explains && (
          <div aria-live="polite">
            {term && (
              <p key={term.term} ref={intoView} className={styles.term}>
                <b>{term.term}</b> {term.meaning}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** Values, effects, and marks that are not what is printed. */
function Now({ board, uid }: { board: Board; uid: number }) {
  const card = board.card(uid);
  const def = board.def(uid);
  if (!card || !def) return null;
  if (card.zone === 'order' && card.buddySoul)
    return (
      <ul className={styles.effects}>
        <li>{board.soulOf(card.buddySoul)}</li>
      </ul>
    );
  const marks = [...Object.entries(card.marks ?? {}), ...board.gaugesOf(uid)];
  if (card.zone !== 'circle') {
    const says = marks.flatMap(([name]) => MARKS[name] ?? []);
    return says.length > 0 && <p className={`label ${styles.state}`}>{says}</p>;
  }
  const power = board.power(uid);
  const critical = board.critical(uid);
  const grade = board.grade(uid);
  const drive = board.drive(uid);
  const states = board.statesOf(uid);
  const flags = (card.flags ?? []).map((flag) => FLAGS[flag]).filter((text) => text !== undefined);
  const under = card.under?.map((below) => board.name(below)) ?? [];
  const { companion } = card;
  return (
    <>
      <p className={`num ${styles.now}`}>
        <span>
          <PowerIcon title="Power now" />
          {amount(power)}
          {power !== def.power && (
            <small className={power > def.power ? styles.up : styles.down}>{signed(power - def.power)}</small>
          )}
        </span>
        {grade !== def.grade && (
          <span>
            <GradeBadge nation={def.nation} grade={grade} className={styles.grade} />
            <small className={grade > def.grade ? styles.up : styles.down}>{signed(grade - def.grade)}</small>
          </span>
        )}
        <span>
          <CriticalIcon title="Critical now" />
          {critical}
          {critical !== def.critical && (
            <small className={critical > def.critical ? styles.up : styles.down}>
              {signed(critical - def.critical)}
            </small>
          )}
        </span>
        {drive > 0 && (
          <span>
            <TwinDriveIcon title="Drive now" />
            {drive}
          </span>
        )}
        {(card.shield ?? 0) > 0 && (
          <span>
            <ShieldIcon title="Shield now" />
            {amount(card.shield ?? 0)}
          </span>
        )}
      </p>
      {(states.length + flags.length + marks.length + board.beneath(uid).length > 0 ||
        companion !== undefined) && (
        <ul className={styles.effects}>
          {states.map((state) => (
            <li key={state} className={`label ${styles.state}`}>
              {state}
            </li>
          ))}
          {under.length > 0 && <li>Over {listed(under)}</li>}
          {card.buddySoul && <li>{board.soulOf(card.buddySoul)}</li>}
          {flags.map((text) => (
            <li key={text}>{text}</li>
          ))}
          {companion !== undefined && <li>Guards together with {board.name(companion)}</li>}
          {marks.map(([name, n]) => (
            <li key={name}>
              {name}
              {n > 1 && ` ×${n}`}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
