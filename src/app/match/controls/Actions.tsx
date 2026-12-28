import { type CSSProperties, Fragment } from 'react';
import { findCard } from '#cards/pool.ts';
import { Button } from '../../ui/Button.tsx';
import { classes } from '../../ui/classes.ts';
import { CheckIcon, CloseIcon, IdeaIcon, InfoIcon } from '../../ui/icons.tsx';
import { type Action, isNamed } from '../modes/types.ts';
import { SignIcon } from '../parts/SignIcon.tsx';
import { useShownMatch, useUi } from '../state/context.ts';
import type { Inspected } from '../state/ui.ts';
import styles from './Actions.module.css';

interface ActionsProps {
  actions: Action[];
  live: boolean;
  slim: boolean;
  /** A card with something to read, for which there is no room here. A button opens it. */
  unread: Inspected | null;
}

/** The buttons of a question. The main one is always the last and largest. */
export function Actions({ actions, live, slim, unread }: ActionsProps) {
  const match = useShownMatch();
  const ui = useUi();
  const main = actions.find((a) => a.look === 'main');
  const cancel = actions.find((a) => a.look === 'cancel');
  const others = actions.filter((a) => a !== main && a !== cancel);
  const stacked = slim && others.length > 0;
  const props = (action: Action) => ({
    disabled: !live || action.off,
    'aria-label': action.say,
    'aria-pressed': action.pressed,
    onClick: () => match.press(action),
  });
  if (!actions.length && !unread) return null;
  return (
    <div className={classes(styles.actions, slim && styles.slim)}>
      {unread && (
        <Button
          // Whoever has a mouse only needs to point at a card on the table.
          className={classes(styles.small, unread.uid !== undefined && styles.touch)}
          icon={<InfoIcon />}
          aria-label={`Read ${findCard(unread.def)?.name}`}
          onClick={() => ui.setState({ inspected: unread })}
        />
      )}
      {cancel && (
        <Button
          className={styles.small}
          icon={<CloseIcon />}
          {...props(cancel)}
          aria-label={cancel.say ?? cancel.label}
        />
      )}
      {others.map((action) => (
        <Button
          key={action.label + action.note?.text}
          className={classes(styles.other, action.pressed !== undefined && styles.switch)}
          {...props(action)}
        >
          {action.pressed !== undefined && (
            <span className={styles.box}>{action.pressed && <CheckIcon />}</span>
          )}
          <Face action={action} stacked={stacked} />
        </Button>
      ))}
      {main && (
        <Button
          key={main.label}
          look={main.weak || main.warn ? 'plain' : 'primary'}
          size={slim ? 'm' : 'l'}
          className={classes(styles.main, main.warn && styles.fatal, main.advised && styles.advised)}
          style={lengthOf(partsOf(main.label))}
          data-note="button"
          {...props(main)}
        >
          {main.advised && <IdeaIcon />}
          <Face action={main} stacked={stacked} />
        </Button>
      )}
    </div>
  );
}

/** Longer than this, a label takes a second line rather than become tiny. */
const LONG = 22;
/** Where a long label may break: between two costs, or between the words of a long one, but never beside a figure. */
const partsOf = (label: string): string[] =>
  label.length <= LONG
    ? [label]
    : label.split(/(?<=,) /).flatMap((part) => (part.length > LONG ? part.split(/(?<!\d) (?!\d)/) : [part]));
/** What the size of the letters depends on: two lines at most, shared by the parts as evenly as they can be. */
const lengthOf = (parts: string[]) => {
  const lines = parts.map((_, i) => [parts.slice(0, i), parts.slice(i)].map((line) => line.join(' ').length));
  const letters = Math.min(...lines.map((line) => Math.max(...line)));
  return { '--letters': letters, '--lines': Math.min(parts.length, 2) } as CSSProperties;
};

/** A number stands beside the label. A name is longer, so it goes below, and so does everything in a crowded bar. */
function Face({ action: { label, note }, stacked }: { action: Action; stacked: boolean }) {
  const lines = (
    <>
      <span>
        {partsOf(label).map((part, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: words can repeat, and never move
          <Fragment key={i}>
            {i > 0 && ' '}
            <span className={styles.part}>{part}</span>
          </Fragment>
        ))}
      </span>
      {note && (
        <span className={styles.note}>
          <SignIcon sign={note.sign} />
          <span>{note.text}</span>
        </span>
      )}
    </>
  );
  return note && (stacked || isNamed(note)) ? <span className={styles.named}>{lines}</span> : lines;
}
