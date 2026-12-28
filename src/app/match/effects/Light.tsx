import { useEffect, useLayoutEffect, useRef } from 'react';
import type { Side } from '#engine';
import type { Lights } from '../../fx/lights.ts';
import * as light from '../../fx/recipes.ts';
import type { Rgb } from '../../fx/sprites.ts';
import { toneOf } from '../../fx/tones.ts';
import { isCalm } from '../../ui/motion.ts';
import type { Board } from '../core/board.ts';
import { CUES } from '../core/cues.ts';
import { heightOf } from '../core/frame.ts';
import { type Layout, type Place, placeOf } from '../core/layout.ts';
import type { Moment } from '../core/pace.ts';
import { useLights, useMatchState, useShownMatch } from '../state/context.ts';
import styles from './Light.module.css';

/** How much light a moment of each weight gets. */
const MUCH = { 1: 0.3, 2: 0.65, 3: 1 } as const;

interface LightProps {
  layout: Layout;
  board: Board;
}

/** Two layers of light over the table, and what every moment does with them. */
export function Light({ layout, board }: LightProps) {
  const lights = useLights();
  const { store } = useShownMatch();
  const under = useRef<HTMLCanvasElement>(null);
  const over = useRef<HTMLCanvasElement>(null);
  const moment = useMatchState((s) => s.moment);
  /** Where everything was a moment ago. What has left its place burns there, not where it goes. */
  const before = useRef(layout);
  useLayoutEffect(() => {
    if (!isCalm()) return lights.mount(under.current!, over.current!);
  }, [lights]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: every moment shines once, however often the table is drawn
  useEffect(() => {
    if (moment)
      shine(lights, moment, {
        now: layout,
        before: before.current,
        board,
        sender: store.getState().cause?.uid ?? null,
      });
    before.current = layout;
  }, [moment]);
  return (
    <div className={styles.light} aria-hidden="true">
      <canvas ref={under} className={`${styles.layer} ${styles.under}`} />
      <canvas ref={over} className={styles.layer} />
    </div>
  );
}

interface Scene {
  now: Layout;
  before: Layout;
  board: Board;
  /** The unit whose ability this is. */
  sender: number | null;
}

function shine(l: Lights, moment: Moment, { now, before, board, sender }: Scene): void {
  const { beat, feature, view, hold, weight } = moment;
  const { h } = now.frame;
  const much = MUCH[weight];
  const place = (uid: number | null | undefined, layout = now): Place | undefined => placeOf(layout, uid);
  const box = ({ x, y, w, r }: Place): light.Box => ({ x, y, w, h: heightOf(w), r });
  const glowOf = (side: Side): Rgb => toneOf('--glow', board.players[side].nation);
  /** The trigger that is being used up, or else the unit whose ability it is. */
  const source = place(view.sides[0].trigger[0] ?? view.sides[1].trigger[0] ?? sender);

  switch (beat.t) {
    case 'standUp':
      for (const [side, { circles }] of view.sides.entries()) {
        const at = place(circles.V);
        if (at) light.standUp(l, at, h, glowOf(side as Side), CUES.standUp);
      }
      return;
    case 'move': {
      const { uid, from, to } = beat.cards[0]!;
      const at = place(uid);
      if (!at) return;
      const color = glowOf(to.side);
      switch (beat.why) {
        case 'ride':
        case 'superiorRide':
        case 'stride':
          if (feature.length) {
            light.glory(l, box(at), color, hold + CUES.ride, much);
            light.gather(l, box(at), color, hold, much);
          } else light.ride(l, at, h, color, CUES.ride, much);
          return;
        case 'check':
          // Never in the colour of a trigger, or the secret would be out.
          light.gather(
            l,
            box(at),
            weight === 3 || to.side === view.active ? color : toneOf('--attack'),
            hold,
            much,
          );
          return;
        case 'dress':
          light.dress(l, at, h, color, CUES.call);
          return;
        case 'normal':
        case 'effect':
        case 'token':
          for (const [i, card] of beat.cards.entries()) {
            const spot = card.to.zone === 'circle' && place(card.uid);
            const waited = place(card.uid, before)?.role === 'above';
            if (spot) light.land(l, spot, h, color, (waited ? CUES.drop : CUES.call) + i * 70);
          }
          return;
        case 'guard':
        case 'intercept':
          for (const card of beat.cards) {
            const spot = place(card.uid);
            if (spot) light.guard(l, spot, heightOf(spot.w), toneOf('--guard'), CUES.guard);
          }
          return;
        case 'retire':
          for (const card of beat.cards) {
            const spot = card.from.zone === 'circle' && place(card.uid, before);
            if (!spot) continue;
            light.burn(l, box(spot), toneOf('--attack'));
            if (source && source.uid !== card.uid && sender !== null)
              light.stream(l, source, spot, h, toneOf('--attack'), 200);
          }
          return;
        case 'damage':
          light.touch(l, at, h, toneOf('--attack'), CUES.call);
          return;
        case 'heal': {
          const spot = place(uid, before) ?? now.at(from);
          light.mend(l, { x: spot.x, y: spot.y, w: spot.w, h: heightOf(spot.w) }, h, toneOf('--heal'));
        }
      }
      return;
    }
    case 'persona': {
      const row = (['FL', 'V', 'FR'] as const).map(
        (circle) => now.circles.find((c) => c.side === beat.side && c.circle === circle)!,
      );
      light.persona(l, row, h, glowOf(beat.side), [CUES.personaV, CUES.personaRow]);
      return;
    }
    case 'check': {
      const at = place(beat.uid);
      if (!at) return;
      if (beat.trigger) light.trigger(l, box(at), beat.trigger, toneOf(`--${beat.trigger}`), CUES.seen);
      else light.shrug(l, box(at), beat.drive ? glowOf(beat.side) : toneOf('--attack'), CUES.face);
      return;
    }
    case 'boon': {
      const { power = 0, critical = 0, drive = 0 } = beat.stats;
      if (power + critical + drive <= 0) return;
      const kind = source && source.uid !== sender ? board.def(source.uid)?.trigger : undefined;
      for (const uid of beat.uids) {
        const at = place(uid);
        if (!at) continue;
        const color = kind ? toneOf(`--${kind}`) : glowOf(board.card(uid)?.side ?? board.you);
        if (source && source.uid !== uid) light.stream(l, source, at, h, color, CUES.gain);
        light.strengthen(l, at, h, color, CUES.gain);
      }
      return;
    }
    case 'safe':
      for (const uid of beat.uids) {
        const at = place(uid);
        if (at) light.wall(l, at, h, toneOf('--guard'));
      }
      return;
    case 'outcome': {
      const from = place(beat.attacker);
      if (!from) return;
      for (const uid of beat.hits) {
        const at = place(uid);
        if (at)
          light.strike(l, from, at, h, toneOf('--attack'), { delay: CUES.strike, weight: 1 + beat.damage });
      }
      for (const uid of beat.blocked) {
        const at = place(uid);
        if (!at) continue;
        if (board.isDefended(uid)) light.block(l, from, at, h, toneOf('--guard'), CUES.strike);
        else light.falter(l, from, at, h, CUES.strike);
      }
      return;
    }
    case 'over': {
      const loser = place(board.vanguard(beat.winner === 0 ? 1 : 0));
      if (loser && beat.reason === 'damage')
        light.lastBlow(l, loser, h, toneOf('--attack'), beat.winner === view.you ? toneOf('--pick') : null);
    }
  }
}
