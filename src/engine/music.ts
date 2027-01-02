/**
 * Music orders (17.4). Once it has been played, Music lies crosswise on the back row center circle for the rest of the
 * turn. It is no unit there, and has no position that it could stand up or be rested from.
 */
import type { Game } from './game.ts';
import { agree, type Flow } from './questions.ts';
import { type Circle, isMusic, REAR_CIRCLES, type Side } from './types.ts';

/** Music that lies on circles of a player. */
export const musicOn = (g: Game, side: Side, circles: readonly Circle[] = REAR_CIRCLES): number[] =>
  circles.flatMap((circle) => {
    const uid = g.s.players[side].circles[circle];
    return uid !== null && isMusic(g.def(uid)) ? [uid] : [];
  });

/** Music leaves its circle: a unit or another one comes there, or the turn ends (17.4.2.2, 17.4.4, 17.4.5). */
export function* clearMusic(g: Game, side: Side, circles?: readonly Circle[]): Flow {
  for (const uid of musicOn(g, side, circles)) {
    const mayBind = g.rules(side).bindsMusic.some((kind) => g.matches(uid, kind));
    const source = { uid, def: g.card(uid).def, text: null };
    const prompt = `Bind ${g.def(uid).name} instead of putting it into drop?`;
    const binds = mayBind && (yield* agree({ side, source }, { prompt, options: ['Yes', 'No'] }));
    g.move([uid], binds ? 'bind' : 'drop');
  }
}

/** Puts Music that has been played on its circle. Whatever is there leaves first. */
export function* layMusic(g: Game, side: Side, uid: number): Flow {
  const circle = 'BC';
  yield* clearMusic(g, side, [circle]);
  const resident = g.s.players[side].circles[circle];
  // Only a unit retires. A locked card is none (17.4.2.2.1).
  if (resident !== null && g.card(resident).locked) g.move([resident], 'drop');
  else if (resident !== null) g.retire([resident], null);
  g.lay(uid, side, circle);
  g.emit({ type: 'custom', name: 'laid', uid, side });
  // An Astral Plane does not keep it (17.4.2.3).
  if (g.rules(side).astralPlanes.includes(circle)) yield* clearMusic(g, side, [circle]);
}
