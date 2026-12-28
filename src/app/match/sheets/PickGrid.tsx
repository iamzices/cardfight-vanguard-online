import { useMemo } from 'react';
import { classes } from '../../ui/classes.ts';
import { capital } from '../../ui/text.ts';
import type { Board } from '../core/board.ts';
import { ZONE_NAMES } from '../core/words.ts';
import type { Q } from '../modes/types.ts';
import { useShownMatch } from '../state/context.ts';
import type { Prompt } from '../state/prompt.ts';
import { PickCard } from './PickCard.tsx';
import styles from './PickGrid.module.css';

/** Fewer than this fit in one row. */
const MANY = 6;
/** The order in which a few cards lie may matter. More than this are easier to search by grade and name. */
const FEW = 10;

interface PickGridProps {
  board: Board;
  prompt: Prompt;
  q: Q<'cards'>;
  /** There is little room. */
  dense: boolean;
}

/** Cards to choose from, and others that are only shown with them. */
export function PickGrid({ board, prompt, q, dense }: PickGridProps) {
  const match = useShownMatch();
  const { d, draft } = q;
  const groups = useMemo(() => groupsOf(board, d), [board, d]);
  const isMixed = new Set(groups.map(({ uid }) => board.zone(uid))).size > 1;
  return (
    <div className={classes(styles.cards, dense && styles.dense, groups.length < MANY && styles.few)}>
      {groups.map(({ uid, uids, pickable }) => {
        const chosen = uids.find((u) => draft.cards.includes(u));
        const mark = pickable ? prompt.marks.get(chosen ?? uid) : undefined;
        const usable = mark !== undefined && mark.look !== 'context';
        const card = board.card(uid);
        const zone = ZONE_NAMES[board.zone(uid)];
        return (
          <PickCard
            key={uid}
            uid={uid}
            card={board.def(uid)}
            label={[board.describe(uid), zone, mark?.say].filter(Boolean).join(', ')}
            mark={mark}
            turned={card?.zone === 'damage' && !card.up}
            zone={isMixed ? capital(zone) : undefined}
            copies={uids.length}
            faded={d.max > 0 && !usable}
            onPick={usable && prompt.live ? () => match.tap(chosen ?? uid) : undefined}
          />
        );
      })}
    </div>
  );
}

interface Group {
  uid: number;
  uids: number[];
  pickable: boolean;
}

/** Cards that can be chosen first, then the ones that are only shown. Copies share a place if one is enough. */
function groupsOf(board: Board, d: Q<'cards'>['d']): Group[] {
  const name = (uid: number): string => board.def(uid)?.name ?? '';
  const zones = [...new Set([...d.from, ...d.among].map((uid) => board.zone(uid)))];
  const place = (uid: number): number => zones.indexOf(board.zone(uid));
  const sorted = (uids: number[]): number[] =>
    d.from.length + d.among.length > FEW
      ? uids.toSorted(
          (a, b) => place(a) - place(b) || board.grade(a) - board.grade(b) || name(a).localeCompare(name(b)),
        )
      : uids;
  const groups = new Map<string, Group>();
  for (const pickable of [true, false])
    for (const uid of sorted(pickable ? d.from : d.among)) {
      const card = board.card(uid);
      const key = d.max > 1 ? String(uid) : [pickable, card?.def, card?.zone, card?.up, card?.side].join();
      const group = groups.get(key);
      if (group) group.uids.push(uid);
      else groups.set(key, { uid, uids: [uid], pickable });
    }
  return [...groups.values()];
}
