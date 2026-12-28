import { RulesText } from '../../cards/RulesText.tsx';
import { CheckIcon } from '../../ui/icons.tsx';
import { pickOption } from '../modes/choices.ts';
import type { Q } from '../modes/types.ts';
import { useShownMatch } from '../state/context.ts';
import styles from './Lists.module.css';

/** What an ability offers to choose from. A single choice counts at once, several are ticked first. */
export function OptionList({ q, live }: { q: Q<'option'>; live: boolean }) {
  const { d } = q;
  return (
    <>
      {d.prompt !== null && (
        <h2 className={styles.question}>
          <RulesText text={d.prompt} />
        </h2>
      )}
      {!d.confirm && <Choices q={q} live={live} />}
    </>
  );
}

function Choices({ q, live }: { q: Q<'option'>; live: boolean }) {
  const match = useShownMatch();
  const { d, draft } = q;
  const single = d.min === 1 && d.max === 1;
  return (
    <ul className={styles.list}>
      {d.options.map((label, i) => {
        const on = draft.picks.includes(i);
        const move = pickOption(q, i);
        return (
          <li key={label}>
            <button
              type="button"
              className={styles.row}
              aria-pressed={single ? undefined : on}
              disabled={!live || !move}
              data-choice
              onClick={() => (single ? match.press({ move }) : match.move(move))}
            >
              {!single && <span className={styles.tick}>{on && <CheckIcon />}</span>}
              <span>
                <RulesText text={label} />
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
