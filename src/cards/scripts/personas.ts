/** Personas: tokens beside a unit that are its Persona Gauge (17.19.2), and SEES, which awakens them (17.19.6). */
import { act, auto, defineCards } from '#engine/abilities.ts';
import type { Ctx } from '#engine/ctx.ts';
import type { Query } from '#engine/query.ts';
import { PERSONA_TOKENS } from '../personas.ts';
import { moveFrom, sameName } from './phrases.ts';

export const isPersona = (c: Query, uid: number): boolean => c.def(uid).kind === 'gauge';
export const personasOf = (c: Query, unit: number): number[] =>
  c.gaugesOf(unit).filter((gauge) => isPersona(c, gauge));
/** The unit that has a persona as its Persona Gauge. */
export const hostOf = (c: Query, persona: number): number => c.card(persona).gauge!.of!;
/** A persona is a new token each time, which belongs to that unit for as long as it is one (17.19.2.2). */
export const putPersona = (c: Ctx, name: string, unit: number): void =>
  c.createGauges(PERSONA_TOKENS.find((token) => token.name === name)!.id, 1, 'Persona', unit);

/** The persona that one of these becomes, which its first entry names: "Transfigure: Izanagi-no-Okami". */
const nextOf = (c: Query, persona: number): string | undefined =>
  /^(?:Awaken|Transfigure|Transform): (.+)$/.exec(c.def(persona).text[0]!)?.[1];
/** It stays beside the one that it becomes, by which one knows that it has happened (17.19.4.2). */
export const canTurn = (c: Query, persona: number): boolean => {
  const next = nextOf(c, persona);
  return (
    next !== undefined && !personasOf(c, hostOf(c, persona)).some((other) => c.is(other, { name: next }))
  );
};
/** Awakens, transfigures, or transforms a persona, if it can. */
export function turn(c: Ctx, persona: number): void {
  if (canTurn(c, persona)) putPersona(c, nextOf(c, persona)!, hostOf(c, persona));
}

// ── SEES ─────────────────────────────────────────────────────────────────────────────────────────

/** SEES remembers which personas it has awakened: any other one with that name awakens at once. */
const awakened = (c: Query, persona: number): string => `${c.name(persona)} awakened`;
function awaken(c: Ctx, persona: number): void {
  c.enterState(awakened(c, persona), 'fight', c.self);
  turn(c, persona);
}
const another = (unit: number) =>
  moveFrom(
    'Bind a card from soul or drop',
    (c) => [...c.soul(), ...c.drop()].filter((uid) => sameName(c, uid, unit)),
    'bind',
  );
/** Your rear-guards that SEES can choose, as the cost is a card with the same name. */
const chosen = (c: Ctx): number[] =>
  c.rears({ race: 'P3', where: (uid) => personasOf(c, uid).length === 1 && another(uid).can(c) });

export default defineCards({
  // SEES
  'DZ-TBP02/T51': {
    partly: true,
    abilities: [
      act(
        'order',
        {
          text: 3,
          limit: 'turn',
          if: (c) => c.vgGrade >= 3 && c.oppVgGrade >= 3 && chosen(c).length > 0,
          idle: (c) => !chosen(c).some((uid) => personasOf(c, uid).some((persona) => canTurn(c, persona))),
        },
        function* (c) {
          const unit = yield* c.chooseOne(chosen(c), { intent: 'help' });
          if (unit === null) return;
          yield* c.pay([another(unit)]);
          for (const persona of personasOf(c, unit)) awaken(c, persona);
        },
      ),
      auto(
        {
          on: ['moved'],
          self: false,
          where: 'order',
          test: (e, c) =>
            e.type === 'moved' &&
            e.side === c.me &&
            e.to === 'gauge' &&
            isPersona(c, e.uid) &&
            c.inState(awakened(c, e.uid), c.self),
        },
        { text: 4, ahead: true },
        (c) => awaken(c, c.event!.uid),
      ),
    ],
  },
});
