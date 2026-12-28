import {
  type CSSProperties,
  memo,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { findCard } from '#cards/pool.ts';
import type { Nation } from '#engine';
import { CardBack, CardFace } from '../../cards/CardFace.tsx';
import { NumberPlate } from '../../cards/NumberPlate.tsx';
import { classes } from '../../ui/classes.ts';
import { isCalm } from '../../ui/motion.ts';
import { signed } from '../../ui/numbers.ts';
import type { Actor } from '../core/cast.ts';
import { CUES } from '../core/cues.ts';
import type { Role } from '../core/layout.ts';
import type { Mark } from '../modes/types.ts';
import { AbilityIcon } from '../parts/AbilityIcon.tsx';
import { SignIcon } from '../parts/SignIcon.tsx';
import { time } from '../state/timing.ts';
import { type Act, perform } from './acts.ts';
import { type Glide, Mover } from './mover.ts';
import { Plate, type PlateProps } from './Plate.tsx';
import styles from './TableCard.module.css';
import { Ward } from './Ward.tsx';

export interface TableCardProps {
  actor: Actor;
  mark?: Mark;
  /** Raised above the shade that covers everything uninvolved. */
  lit: boolean;
  plate: PlateProps | null;
  act?: Act;
  /** Nothing in the match moves it, so a new place only means that the interface makes room for something. */
  nudged: boolean;
  delay: number;
  /** Comes down hard, as a new vanguard does. */
  slams: boolean;
  /** Which pile a card in one opens; see `Thing`. */
  pile?: string;
  label: string;
  /** A goal lies over it, which is what gets pressed and read out. */
  aimedAt: boolean;
  /** Cannot be hit during this battle. */
  safe: boolean;
  /** Whose light it glows in. */
  nation: Nation;
  /** Named state the unit is in. */
  state?: string;
  /** What it counts as now, if that is not its printed grade. */
  grade?: number;
  /** It has used an ability that it has only once a turn. */
  used: boolean;
  onMover: (uid: number, mover: Mover | null) => void;
  onGone: (uid: number) => void;
}

/** Added to a card's place in the stack while the rest is in the shade. */
const LIT = 500;
/** A new vanguard comes down in front of the light that stood behind it. */
const SLAMMING = 1195;

/** Coming down hard. */
const FALL = 'cubic-bezier(0.7, 0, 0.95, 0.5)';

interface Way {
  /** What the card was at its last place, and what it is at the next. */
  was: Role | null;
  role: Role;
  burns: boolean;
  /** Only the interface makes room for something. */
  nudged: boolean;
  slams: boolean;
  delay: number;
}
/** How a card gets to its new place. */
function glideFor({ was, role, burns, nudged, slams, delay }: Way): Glide {
  // What burns stays until it has burnt. Then it simply lies where it belongs.
  if (burns) return { ms: 40, delay: CUES.burnt };
  if (nudged) return { ms: 150, over: null };
  if (slams) return { ms: CUES.ride, delay, easing: FALL, over: SLAMMING };
  if (was === 'above' && role === 'unit') return { ms: CUES.drop, delay, easing: FALL };
  if (role === 'feature') return { ms: 420, delay, over: null };
  return { delay };
}

function TableCardView(props: TableCardProps) {
  const {
    actor,
    mark,
    lit,
    plate,
    act,
    nudged,
    delay,
    slams,
    pile,
    label,
    aimedAt,
    safe,
    nation,
    state,
    grade,
    used,
    onMover,
    onGone,
  } = props;
  const { uid, place, from, faceDown, leaving, fading } = actor;
  const outer = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const mover = useRef<Mover | null>(null);
  /** What the card was doing at its last place; `null` before it has had one. */
  const before = useRef<Role | null>(null);

  useLayoutEffect(() => {
    const made = new Mover(outer.current!);
    mover.current = made;
    before.current = null;
    onMover(uid, made);
    return () => onMover(uid, null);
  }, [uid, onMover]);

  const { x, y, w, r, z, role, beneath } = place;
  // biome-ignore lint/correctness/useExhaustiveDependencies: only a new place starts a new move
  useLayoutEffect(() => {
    const appears = before.current === null;
    const glide = glideFor({
      was: before.current,
      role,
      burns: act?.kind === 'burn' && !isCalm(),
      nudged: nudged && before.current === role,
      slams,
      delay,
    });
    before.current = role;
    const going = mover.current!.glide({ x, y, w, r }, lit ? z + LIT : z, {
      ...glide,
      ...(appears && !from && { ms: 0 }),
      from: appears ? from : null,
      dives: beneath ?? false,
    });
    if (leaving && !fading) void going.then(() => onGone(uid));
  }, [x, y, w, r, z, lit, role, leaving]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: how it goes is settled when it begins to go
  useEffect(() => {
    if (!fading) return;
    const burns = act?.kind === 'burn' && !isCalm();
    const animation = body.current!.animate(
      burns
        ? [{ opacity: 1 }, { opacity: 1, offset: 0.9 }, { opacity: 0 }]
        : [
            { opacity: 1, transform: 'none' },
            { opacity: 0, transform: 'scale(1.25)' },
          ],
      { duration: time(burns ? CUES.burnt : 420), fill: 'forwards', easing: burns ? 'linear' : 'ease-in' },
    );
    animation.finished.then(() => onGone(uid)).catch(() => {});
    return () => animation.cancel();
  }, [fading, uid, onGone]);

  const actTick = act?.tick;
  // biome-ignore lint/correctness/useExhaustiveDependencies: every act has its own tick
  useEffect(() => {
    if (act && !isCalm()) perform(outer.current!, body.current!, act, r);
  }, [actTick]);

  const slow = role === 'feature';
  const { face, up } = useTurn(body, { up: place.up, def: place.def, faceDown, slow, delay });
  const card = face === null ? undefined : findCard(face);
  const showsFace = up && card !== undefined;
  const usable = mark && mark.look !== 'context';

  return (
    <div
      ref={outer}
      className={classes(styles.card, styles[role], mark && styles[mark.look], mark?.weak && styles.weak)}
      data-uid={uid}
      data-role={role}
      data-pile={pile}
      data-def={showsFace ? card.id : undefined}
      data-nation={nation}
      style={{ '--turned': r } as CSSProperties}
      // Piles and the opponent's hand are read out once, with their numbers, and not card by card.
      {...(leaving || aimedAt || role === 'pile' || role === 'foeHand'
        ? { 'aria-hidden': true }
        : {
            'aria-label': label,
            ...(showsFace && { 'aria-keyshortcuts': 'I' }),
            ...(usable
              ? { role: 'button', tabIndex: 0, 'aria-pressed': mark.look === 'chosen' }
              : { role: 'img', tabIndex: showsFace ? -1 : undefined }),
          })}
    >
      <div ref={body} className={styles.body} aria-hidden="true">
        <div className={styles.face}>
          {showsFace ? <CardFace card={card} variant="unit" grade={grade} /> : <CardBack />}
        </div>
        {plate && showsFace && <Plate {...plate} />}
        {state && <span className={`label ${styles.state}`}>{state}</span>}
        {safe && <Ward />}
        {mark?.gain !== undefined && (
          <span className={styles.gain}>
            <NumberPlate kind="power" change="up">
              {signed(mark.gain)}
            </NumberPlate>
          </span>
        )}
        {mark?.sign ? (
          <span className={classes(styles.sign, styles[mark.sign])}>
            <SignIcon sign={mark.sign} />
          </span>
        ) : (
          used && (
            <span className={`${styles.sign} ${styles.used}`}>
              <AbilityIcon />
            </span>
          )
        )}
      </div>
    </div>
  );
}

interface Turn {
  up: boolean;
  def: string | null;
  /** It comes from somewhere face down and has to be turned over first. */
  faceDown: boolean;
  slow: boolean;
  delay: number;
}
const flat = 'perspective(900px) rotateY(0deg)';
/** Milliseconds until a card that is turned over stands on its edge. */
export const HALF_TURN = 120;
/** Turns the card over when it has to show its other side. Halfway through, edge on, the faces change. */
function useTurn(body: RefObject<HTMLDivElement | null>, { up, def, faceDown, slow, delay }: Turn) {
  const [shown, setShown] = useState({ up: up && !faceDown, face: def });
  const isRight = shown.up === up && (!up || shown.face === def);

  // biome-ignore lint/correctness/useExhaustiveDependencies: only the side to show starts a turn
  useLayoutEffect(() => {
    if (isRight) return;
    const el = body.current!;
    let stopped = false;
    const half = time(slow ? CUES.face : HALF_TURN);
    const away = el.animate([{ transform: flat }, { transform: 'perspective(900px) rotateY(90deg)' }], {
      duration: half,
      delay: time(delay + (faceDown && !shown.up && !slow ? 60 : 0)),
      easing: 'ease-in',
      fill: 'forwards',
      composite: 'add',
    });
    away.finished
      .then(() => {
        if (stopped) return;
        setShown({ up, face: def });
        away.cancel();
        el.animate([{ transform: 'perspective(900px) rotateY(-90deg)' }, { transform: flat }], {
          duration: half * 1.6,
          easing: 'cubic-bezier(0.2, 0.8, 0.3, 1.2)',
          composite: 'add',
        });
      })
      .catch(() => {});
    return () => {
      stopped = true;
      away.cancel();
    };
  }, [isRight, up, def]);

  return shown;
}

/** These only count once a card gets another place, which is a reason to draw it again by itself. */
const ON_THE_WAY: readonly (keyof TableCardProps)[] = ['nudged', 'delay', 'slams', 'onMover', 'onGone'];

function alike(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false;
  const [one, other] = [Object.entries(a), new Map(Object.entries(b))];
  return one.length === other.size && one.every(([key, value]) => alike(value, other.get(key)));
}
/** Layouts are worked out afresh every time, so what matters is whether anything in them is different. */
export const TableCard = memo(TableCardView, (a, b) =>
  (Object.keys({ ...a, ...b }) as (keyof TableCardProps)[]).every(
    (key) => ON_THE_WAY.includes(key) || alike(a[key], b[key]),
  ),
);
