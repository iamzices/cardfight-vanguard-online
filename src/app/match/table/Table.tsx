import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { canGuard } from '#engine/types.ts';
import { classes } from '../../ui/classes.ts';
import { isCalm } from '../../ui/motion.ts';
import type { Board } from '../core/board.ts';
import { type Actor, cast } from '../core/cast.ts';
import { CUES } from '../core/cues.ts';
import { fanSpacing, lookAt } from '../core/hand.ts';
import type { Layout, Place } from '../core/layout.ts';
import { isRide, type Moment } from '../core/pace.ts';
import { forecast, guardTarget, optionOf } from '../modes/battle.ts';
import { type Goal, isAbout } from '../modes/types.ts';
import { useMatchState, useShownMatch, useUiState } from '../state/context.ts';
import type { Prompt } from '../state/prompt.ts';
import { actsFor } from './acts.ts';
import { Circles } from './Circles.tsx';
import { Goals } from './Goals.tsx';
import type { Mover } from './mover.ts';
import { Piles } from './Piles.tsx';
import type { PlateProps } from './Plate.tsx';
import styles from './Table.module.css';
import { HALF_TURN, TableCard, type TableCardProps } from './TableCard.tsx';

interface TableProps {
  layout: Layout;
  board: Board;
  prompt: Prompt | null;
  /** Lets whoever drags cards take hold of them. */
  movers: Map<number, Mover>;
}

const NO_GOALS: Goal[] = [];
const DIMS = { 1: 'soft', 2: 'soft', 3: 'dark' } as const;

/** Circles, piles and every card on them. */
export function Table({ layout, board, prompt, movers }: TableProps) {
  const match = useShownMatch();
  const moment = useMatchState((s) => s.moment);
  const tick = useMatchState((s) => s.tick);
  const sent = useMatchState((s) => s.sent);
  const focus = useUiState((s) => s.focus);
  // Only the hand follows the pointer.
  const looked = useMemo(() => (focus === null ? layout : lookAt(layout, focus)), [layout, focus]);
  const [actors, removeActor] = useActors(looked, moment);

  const onMover = useCallback(
    (uid: number, mover: Mover | null) => {
      if (mover) movers.set(uid, mover);
      else movers.delete(uid);
    },
    [movers],
  );
  // A card that was put somewhere by hand goes back if the match did not take it there.
  useEffect(() => {
    if (!sent) for (const mover of movers.values()) mover.goHome(260);
  });
  // Cards taken from a tray start where they lay in it, once.
  useEffect(() => {
    if (moment === null && !sent) match.origins.clear();
  }, [match, moment, sent]);

  const plan = useMatchState((s) => s.plan);
  const arrivals = useMemo(() => arrivalsFor(moment), [moment]);
  const squeeze = squeezeOf(layout);
  const acts = useMemo(() => actsFor(moment, layout, board, tick), [moment, layout, board, tick]);
  /** Milliseconds that a card waits: several cards go one after the other, and vanguards stand up on their cue. */
  const waits = useMemo(() => {
    const now = moment?.beat;
    if (now?.t === 'move') return new Map(now.cards.map(({ uid }, i) => [uid, i * 70]));
    if (now?.t === 'standUp')
      return new Map(moment!.view.sides.map(({ circles }) => [circles.V, CUES.standUp - HALF_TURN]));
    return new Map<number | null, number>();
  }, [moment]);

  /** Cards that the match itself moves. All others only make room for something. */
  const moved = useMemo(() => {
    const now = moment?.beat;
    if (now?.t === 'move') return new Set(now.cards.map(({ uid }) => uid));
    return new Set(now?.t === 'pose' ? now.uids : []);
  }, [moment]);

  const beat = moment?.beat;
  const ridden = isRide(beat) && !moment?.feature.length ? beat.cards[0]!.uid : null;

  const goals = prompt?.live ? prompt.goals : NO_GOALS;
  const aimedAt = useMemo(
    () =>
      new Set(
        goals.flatMap(({ at }) => (at.on === 'circle' ? (board.unitAt(at.side, at.circle) ?? []) : [])),
      ),
    [goals, board],
  );
  // The more depends on the card in the middle, the less there is to see of anything else.
  const dim = moment?.feature.length && !isCalm() ? DIMS[moment.weight] : (prompt?.dim ?? 'none');

  return (
    <div className={styles.table}>
      <Circles layout={layout} board={board} />
      <Piles layout={layout} board={board} prompt={prompt} />
      <div className={classes(styles.shade, styles[dim])} />
      {actors.map((actor) => {
        const { uid } = actor;
        return (
          <PlacedCard
            key={uid}
            actor={actor}
            board={board}
            prompt={prompt}
            squeezed={uid === focus || uid === layout.hand.at(-1) ? undefined : squeeze}
            dimmed={dim !== 'none'}
            aimedAt={aimedAt.has(uid)}
            act={acts.get(uid)}
            planned={plan?.held === uid ? plan.attack : undefined}
            arrives={arrivals.get(uid) ?? 0}
            nudged={!moved.has(uid)}
            delay={waits.get(uid) ?? 0}
            slams={uid === ridden}
            onMover={onMover}
            onGone={removeActor}
          />
        );
      })}
      <Goals goals={goals} layout={layout} board={board} />
    </div>
  );
}

type Passed = 'actor' | 'act' | 'nudged' | 'delay' | 'slams' | 'onMover' | 'onGone';
interface PlacedCardProps extends Pick<TableCardProps, Passed> {
  board: Board;
  prompt: Prompt | null;
  squeezed: Squeeze;
  /** Everything that does not take part steps back. */
  dimmed: boolean;
  aimedAt: boolean;
  /** The sum of the attack that is just about to begin with it. */
  planned: number | undefined;
  /** Milliseconds until what changes its number has reached it. */
  arrives: number;
}

/** One card, with all that the match and the open question have to say about it. */
const PlacedCard = memo(function PlacedCard(props: PlacedCardProps) {
  const { board, prompt, squeezed, dimmed, aimedAt, planned, arrives, ...passed } = props;
  const { uid, place } = passed.actor;
  const mark = prompt?.marks.get(uid);
  const card = board.card(uid);
  const plate = plateFor(board, place, prompt, squeezed);
  return (
    <TableCard
      {...passed}
      mark={prompt?.live || mark?.look !== 'ready' ? mark : undefined}
      lit={dimmed && (mark !== undefined || aimedAt)}
      plate={plate && { ...plate, ...(planned && { value: planned, kind: 'attack' }), arrives }}
      pile={place.role === 'pile' ? pileOf(board, uid) : undefined}
      label={labelFor(board, uid, prompt)}
      aimedAt={aimedAt}
      safe={board.isOnField(uid) && board.isSafe(uid)}
      nation={board.players[card?.side ?? board.you].nation}
      state={place.role === 'unit' ? (card?.locked ? 'Locked' : board.signs(uid).join('\n')) : undefined}
      grade={
        place.role === 'unit' && !card?.locked && board.grade(uid) !== board.def(uid)?.grade
          ? board.grade(uid)
          : undefined
      }
      used={place.role === 'unit' && card?.used !== undefined}
    />
  );
});

/** Keeps cards on screen until they have reached the place where they disappear. */
function useActors(layout: Layout, moment: Moment | null): [Actor[], (uid: number) => void] {
  const { origins } = useShownMatch();
  const [stage, setStage] = useState(() => ({
    layout,
    actors: cast(null, null, layout, moment?.beat ?? null, origins),
  }));
  let { actors } = stage;
  if (stage.layout !== layout) {
    actors = cast(stage.actors, stage.layout, layout, moment?.beat ?? null, origins);
    setStage({ layout, actors });
  }
  const remove = useCallback((uid: number) => {
    setStage((s) => ({
      ...s,
      actors: s.actors.filter((a) => a.uid !== uid || !(a.leaving || a.fading)),
    }));
  }, []);
  return [actors, remove];
}

/** What a card in a pile opens: its zone, or the cards beneath the same unit. */
function pileOf(board: Board, uid: number): string | undefined {
  const { zone, side } = board.card(uid) ?? {};
  if (!zone || ['circle', 'hand', 'gc', 'deck'].includes(zone)) return undefined;
  const above = zone === 'under' || zone === 'gauge' ? board.above(uid) : undefined;
  return above === undefined ? `${side}:${zone}` : `${side}:under:${above}`;
}

function labelFor(board: Board, uid: number, prompt: Prompt | null): string {
  const text = board.describe(uid);
  const say = prompt?.marks.get(uid)?.say;
  return say ? `${text}, ${say}` : text;
}

type Squeeze = PlateProps['squeezed'];
/** How much of a hand card its neighbour leaves visible decides how its number is shown. */
function squeezeOf({ frame, hand }: Layout): Squeeze {
  if (hand.length < 2) return undefined;
  const visible = fanSpacing(hand.length, frame.hand, frame.handW);
  return visible > frame.handW * 0.9 ? undefined : visible > 44 ? 'left' : 'brief';
}

function plateFor(
  board: Board,
  { uid, role }: Place,
  prompt: Prompt | null,
  squeezed: Squeeze,
): PlateProps | null {
  const card = board.card(uid);
  const def = board.def(uid);
  if (!card || !def) return null;
  const { battle } = board.view;
  const q = prompt?.q;
  const guards = q && isAbout(q, 'guard') ? q : undefined;
  const attacks = q && isAbout(q, 'battle') ? q : undefined;
  if (role === 'guard') return canGuard(def) ? { value: board.shield(uid), kind: 'shield' } : null;
  if (role === 'hand' && guards)
    return canGuard(def) ? { value: board.shield(uid), kind: 'shield', squeezed } : null;
  // A few orders fight as units once they lie on a circle. Music does not.
  if (def.kind !== 'unit' && (card.zone !== 'circle' || board.isMusic(uid))) return null;
  if (role === 'hand') return { value: def.power, kind: 'power', squeezed };
  if (role !== 'unit') return null;
  const value = board.power(uid);
  const critical = board.critical(uid);
  const stars = critical === 1 ? {} : { critical };
  if (battle?.attacker === uid) return { value: battle.attack, kind: 'attack', ...stars };
  const target = battle?.targets.find((t) => t.uid === uid);
  if (target) {
    // Guardians count from the moment they are chosen.
    const extra = guards && guardTarget(guards) === uid ? board.shieldFor(uid, guards.draft.cards) : 0;
    return { value: target.defence + extra, kind: 'defence' };
  }
  const option = attacks?.draft.held === uid ? optionOf(attacks, uid) : undefined;
  if (attacks && option)
    return { value: forecast(board, option, uid, attacks.draft.boost).attack, kind: 'attack', ...stars };
  return {
    value,
    kind: 'power',
    ...(value !== def.power && { change: value > def.power ? 'up' : 'down' }),
    ...stars,
  };
}

/** When what a moment gives gets to each unit, which is when its number starts to go up. */
function arrivalsFor(moment: Moment | null): Map<number, number> {
  const beat = moment?.beat;
  if (beat?.t === 'boon') return new Map(beat.uids.map((uid) => [uid, CUES.gain]));
  if (beat?.t !== 'persona') return new Map();
  const { V, ...row } = moment!.view.sides[beat.side].circles;
  return new Map(
    Object.values({ V, ...row }).flatMap((uid) =>
      uid === null ? [] : [[uid, uid === V ? CUES.personaV : CUES.personaRow]],
    ),
  );
}
