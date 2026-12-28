import { useEffect } from 'react';
import type { TriggerKind } from '#engine';
import { play, readySound, type SoundName } from '../../audio/index.ts';
import { CUES } from '../core/cues.ts';
import type { Moment } from '../core/pace.ts';
import { useMatchClient, useMatchState, useShownMatch } from '../state/context.ts';
import { hasAnswered } from '../state/shownMatch.ts';
import { time } from '../state/timing.ts';

const TRIGGERS: Record<TriggerKind, SoundName> = {
  critical: 'critical',
  draw: 'drawTrigger',
  front: 'front',
  heal: 'heal',
  over: 'over',
};

/** What a moment sounds like, and how many milliseconds into it. */
function soundOf({ beat, feature, view, weight }: Moment): [SoundName, number?] | null {
  switch (beat.t) {
    case 'standUp':
      return ['standUp'];
    case 'turn':
      return ['handover'];
    case 'persona':
      return ['persona'];
    case 'ability':
      return ['ability'];
    case 'attack':
      return ['attack'];
    case 'outcome':
      return [beat.hits.length ? 'hit' : 'blocked', CUES.strike];
    case 'check':
      if (beat.trigger) return [TRIGGERS[beat.trigger], CUES.seen];
      return beat.drive ? ['turn', 60] : ['damage', 120];
    case 'safe':
      return ['wall'];
    case 'energy':
      return ['energy'];
    case 'flip':
    case 'reveal':
      return ['turn'];
    case 'shuffle':
      return ['shuffle'];
    case 'over':
      return view.reason === 'damage' ? ['final'] : null;
    case 'move':
      switch (beat.why) {
        case 'ride':
        case 'superiorRide':
        case 'stride':
          return feature.length ? ['raise'] : ['ride', CUES.ride - 210];
        case 'check':
          return [weight === 3 ? 'heartbeat' : 'suspense'];
        case 'dress':
          return ['dress'];
        case 'draw':
        case 'heal':
          return ['draw'];
        case 'normal':
        case 'effect':
        case 'token':
        case 'shift':
          return ['call'];
        case 'guard':
        case 'intercept':
          return ['guard'];
        case 'retire':
        case 'discard':
          return ['retire'];
        case 'rideOver':
        case 'strideEnd':
        case 'damage':
          return null;
        default:
          return ['draw'];
      }
    default:
      return null;
  }
}

/** Gives every moment its sound. */
export function useSounds(): void {
  const { you } = useMatchClient();
  const match = useShownMatch();
  const moment = useMatchState((s) => s.moment);
  const winner = useMatchState((s) => (s.moment === null ? (s.view?.winner ?? null) : null));
  const answered = useMatchState(hasAnswered);
  useEffect(readySound, []);
  useEffect(() => {
    const sound = moment && soundOf(moment);
    // For somebody in a hurry the blow falls earlier, too.
    if (sound) play(sound[0], time(sound[1] ?? 0) / match.store.getState().haste);
  }, [moment, match]);
  useEffect(() => {
    if (answered) play('button');
  }, [answered]);
  useEffect(() => {
    if (winner !== null) play(winner === you ? 'win' : 'lose');
  }, [winner, you]);
}
