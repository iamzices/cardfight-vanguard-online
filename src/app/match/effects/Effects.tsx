import { findCard } from '#cards/pool.ts';
import { PersonaIcon } from '../../ui/icons.tsx';
import type { Board } from '../core/board.ts';
import { type Layout, placeOf } from '../core/layout.ts';
import type { Moment } from '../core/pace.ts';
import { useMatchState } from '../state/context.ts';
import type { Mover } from '../table/mover.ts';
import { AbilityCue } from './AbilityCue.tsx';
import { CheckMoment } from './CheckMoment.tsx';
import { Gains } from './Gains.tsx';
import { Outcome } from './Outcome.tsx';
import { RideName } from './RideName.tsx';
import { Shout } from './Shout.tsx';
import { StandUp } from './StandUp.tsx';
import { TurnBanner } from './TurnBanner.tsx';

interface EffectsProps {
  layout: Layout;
  board: Board;
  movers: Map<number, Mover>;
}

/** Words and numbers for what is happening right now. The cards move on their own, and the light has its own layers. */
export function Effects({ layout, board, movers }: EffectsProps) {
  const moment = useMatchState((s) => s.moment);
  const tick = useMatchState((s) => s.tick);
  return (
    <>
      {moment && <Now key={tick} moment={moment} layout={layout} board={board} />}
      <Gains layout={layout} board={board} moment={moment} tick={tick} movers={movers} />
      <AbilityCue frame={layout.frame} />
    </>
  );
}

function Now({ moment, layout, board }: { moment: Moment; layout: Layout; board: Board }) {
  const { beat, hold } = moment;
  const { frame } = layout;
  switch (beat.t) {
    case 'standUp':
      return <StandUp frame={frame} />;
    case 'turn':
      return <TurnBanner frame={frame} board={board} side={beat.side} turn={beat.turn} />;
    case 'persona': {
      // On the other half, where nothing happens meanwhile.
      const y = frame.cy + (beat.side === board.you ? -0.95 : 0.95) * frame.front;
      return (
        <Shout nation={board.players[beat.side].nation} x={frame.cx} y={y} hold={hold} wide>
          <PersonaIcon />
          Persona ride
        </Shout>
      );
    }
    case 'move': {
      const { uid, to } = beat.cards[0]!;
      const at = placeOf(layout, uid);
      if (!at) return null;
      const { nation } = board.players[to.side];
      if (beat.why === 'dress')
        return (
          <Shout nation={nation} x={at.x} y={at.y - frame.h * 0.62} hold={hold}>
            {(board.card(uid)?.under?.length ?? 0) > 1 ? 'XoverDress' : 'overDress'}
          </Shout>
        );
      // The greatest rides are announced like at a tournament.
      const [held] = moment.feature;
      const card = held && moment.weight === 3 && to.circle === 'V' ? findCard(held.def) : undefined;
      return card ? <RideName card={card} at={at} /> : null;
    }
    case 'check':
      return <CheckMoment layout={layout} board={board} beat={beat} />;
    case 'outcome':
      return <Outcome layout={layout} beat={beat} />;
    default:
      return null;
  }
}
