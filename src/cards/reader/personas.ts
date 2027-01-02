/** What makes the units of the Persona series more than others: their Arcana, their personas, and skills (17.19). */
import { type AbilityOptions, cont, later, type Run } from '#engine/abilities.ts';
import { Ctx } from '#engine/ctx.ts';
import { pricesOf } from '#engine/paying.ts';
import type { Query } from '#engine/query.ts';
import type { Flow, Offer } from '#engine/questions.ts';
import { skillsIn } from '#engine/text.ts';
import { perform, usable } from '#engine/timing.ts';
import { ARCANA_MARKERS } from '../personas.ts';
import { canTurn, hostOf, isPersona, personasOf, putPersona, turn } from '../scripts/personas.ts';
import { compile } from './abilities.ts';
import { allOf } from './cards.ts';
import { define, say, spell } from './phrases.ts';
import type { Group, Scene, Step } from './slots.ts';
import { done, fate } from './steps.ts';
import { on } from './timings.ts';
import { withoutMarks } from './wording.ts';

// ── Arcana ───────────────────────────────────────────────────────────────────────────────────────

const ARCANA = ARCANA_MARKERS.map(({ name }) => name);
// The number in front of the name means nothing (17.19.1.3.2.1).
define('arcana', [
  spell(/(?:(?:0|[IVX]+) )?([A-Z][A-Za-z ]+)/y, ([, name]) => (ARCANA.includes(name!) ? [name!] : undefined)),
  say('{arcana}/{arcana2}', ({ arcana, arcana2 }) => [...arcana, ...arcana2]),
]);
const arcanaOf = (c: Query, uid: number): readonly string[] => c.g.values(uid).arcana;
define('ability', [
  say('arcana: {arcana}', ({ arcana }) => cont('VC/RC/GC', (c) => c.arcana(c.self, arcana))),
]);

const isMarker = (c: Query, uid: number): boolean => c.def(uid).kind === 'marker';
define('noun', [
  say('arcana <marker|markers>', () => (c) => ({ where: (uid) => isMarker(c, uid) })),
  say('"{arcana}" arcana <marker|markers>', ({ arcana }) => (c) => ({
    name: arcana,
    where: (uid) => isMarker(c, uid),
  })),
]);
/** How many markers of an Arcana are in the order zone. */
const markers = (c: Query, name: string): number =>
  c.orderZone({ name, where: (uid) => isMarker(c, uid) }).length;
/** Those of these markers that may still be put: a player can have as many of a name as their set order says. */
function open(c: Query, names: string[]): string[] {
  const { maxArcana, noArcana } = c.g.rules(c.me);
  return names.filter((name) => !noArcana.includes(name) && markers(c, name) < maxArcana);
}
/** Puts a marker of one of these Arcana. Whose unit has two of them says which it is. */
const putMarker = (arcana: (c: Query, s: Scene) => string[]): Step => ({
  ahead: true,
  idle: (c, s) => !open(c, arcana(c, s)).length,
  *run(c, s): Flow {
    const names = open(c, arcana(c, s));
    const ids = names.map((name) => ARCANA_MARKERS.find((marker) => marker.name === name)!.id);
    const offers = ids.map((def) => ({ def }));
    const [pick] = yield* c.option('Which Arcana marker?', names, 1, 'me', { offers });
    if (pick !== undefined) c.create(ids[pick]!, 'order');
  },
});
const ofUnits =
  ({ of }: Group) =>
  (c: Query, s: Scene): string[] => [...new Set(of(c, s).flatMap((uid) => arcanaOf(c, uid)))];

define('step', [
  say('put <a|an> "{arcana}" arcana marker into order zone', ({ arcana }) => putMarker(() => arcana)),
  say('put an arcana marker corresponding to {them} into order zone', ({ them }) => putMarker(ofUnits(them))),
  say('put an arcana marker that corresponds to {whose} arcana into order zone', ({ whose }) =>
    putMarker(ofUnits(whose)),
  ),
]);
define('state', [
  say(
    'you can put up to {n} arcana markers with the same card name into order zone',
    ({ n }) =>
      (c) =>
        c.rule('me', { maxArcana: n }),
  ),
  say(
    'you cannot put "{arcana}" arcana markers into order zone',
    ({ arcana }) =>
      (c) =>
        c.rule('me', { noArcana: arcana }),
  ),
]);

// ── Personas ─────────────────────────────────────────────────────────────────────────────────────

const withPersonas = (enough: (many: number) => boolean) => () => (c: Query) => ({
  where: (uid: number) => enough(personasOf(c, uid).length),
});
define('tail', [
  say(
    ' with persona gauge',
    withPersonas((many) => many > 0),
  ),
  say(' and without {name} as its persona gauge', ({ name }) => (c) => ({
    where: (uid) => !personasOf(c, uid).some((gauge) => c.is(gauge, { name })),
  })),
  say(" that was chosen by your persona gauge's ability this turn", () => (c) => ({
    where: (uid) =>
      c.pastOf(uid, 'chosen', ({ by }) => by.side === c.me && c.g.db.def(by.def).kind === 'gauge').length > 0,
  })),
]);
define('test', [
  say(
    '{them} has {n} persona gauges',
    ({ them, n }) =>
      (c, s) =>
        them.of(c, s).some((uid) => personasOf(c, uid).length === n),
  ),
  say(
    '{them} has {n} or more persona gauges',
    ({ them, n }) =>
      (c, s) =>
        them.of(c, s).some((uid) => personasOf(c, uid).length >= n),
  ),
]);
// The keyword means nothing by itself (17.19.3.1). A persona is there before the unit does anything else.
define('entry', [
  say('persona - {ability}', ({ ability }) => [{ ...ability, options: { ...ability.options, ahead: true } }]),
]);
define('them', [
  say('the unit with this card as its persona gauge', () => ({
    whose: 'me' as const,
    // A persona that has gone belongs to nobody.
    of: (c) => (c.card(c.self).zone === 'gauge' ? [hostOf(c, c.self)] : []),
  })),
]);
define('step', [
  say('put <a|an> {tokenname}<| token> as {whose} persona gauge', ({ tokenname, whose }) =>
    done(whose, fate('help', 'help'), (c, uids) => {
      for (const uid of uids) putPersona(c, tokenname, uid);
    }),
  ),
]);
define('event', [
  say('when your persona gauge is put', () =>
    on('moved', false, null, (e, c) => e.side === c.me && e.to === 'gauge' && isPersona(c, e.uid)),
  ),
  say('when your arcana marker is put', () =>
    on('moved', false, null, (e, c) => e.side === c.me && e.to === 'order' && isMarker(c, e.uid)),
  ),
]);

// ── What becomes of personas ─────────────────────────────────────────────────────────────────────

/** So many markers of its unit's Arcana let a persona transfigure or transform (17.19.4.3.1). */
const ENOUGH = 3;
const isReady = (c: Query, persona: number): boolean =>
  canTurn(c, persona) && arcanaOf(c, hostOf(c, persona)).some((name) => markers(c, name) >= ENOUGH);
// The script of the personas knows which token that is.
define('entry', [say('<awaken|transfigure|transform>: {tokenname}', () => [])]);
define('step', [
  say(
    "<transfigure|transform> all of your {unit}' persona gauges that can <transfigure|transform>",
    ({ unit }): Step => {
      const those = (c: Query, s: Scene): number[] =>
        allOf(unit)(c, s).flatMap((uid) => personasOf(c, uid).filter((persona) => isReady(c, persona)));
      return {
        ahead: true,
        idle: (c, s) => !those(c, s).length,
        run: (c, s) => {
          for (const persona of those(c, s)) turn(c, persona);
        },
      };
    },
  ),
]);

// ── Skills ───────────────────────────────────────────────────────────────────────────────────────

define('entry', [
  say('{entry}\n[skill] {skillname} - {sentences}', ({ entry, skillname, sentences }, text) => {
    const [options, run] = compile(sentences, ({ self }) => [self], 'act');
    text.grants[skillname] = { ...later(run), options };
    return entry;
  }),
]);
interface Skill {
  /** What it says, with its name. */
  words: string;
  offer: Offer;
  /** As if the unit said that itself (17.19.7.3). */
  c: Ctx;
  options: AbilityOptions;
  run: Run;
}
/** The skills of its personas that a unit can use now. */
const skillsOf = (c: Ctx): Skill[] =>
  personasOf(c, c.self).flatMap((persona) => {
    const def = c.def(persona);
    return skillsIn(def).flatMap(([key, words]) => {
      const skill = c.g.db.script(def.id).grants[key];
      if (skill?.kind !== 'later') return [];
      const its = new Ctx(c.g, { def: def.id, key, uid: c.self, side: c.me, life: c.life }, c.event);
      const { options, run } = skill;
      if (!usable(c.g, its, options)) return [];
      const offer: Offer = { def: def.id, key, prices: pricesOf(its, options.cost) };
      if (options.idle?.(its)) offer.idle = true;
      return [{ words: withoutMarks(words), offer, c: its, options, run }];
    });
  });
define('step', [
  // Whoever chooses a skill agrees to its cost as well. Without that, nothing is used.
  say("choose a [skill] from this unit's persona gauge, and use it", () => ({
    // Whether a skill is worth its cost is for the player to say.
    idle: (c) => skillsOf(c).every(({ offer, options }) => offer.idle && !options.cost),
    *run(c): Flow {
      const skills = skillsOf(c);
      const [pick] = yield* c.option(
        'Which skill do you use?',
        skills.map(({ words }) => words),
        { min: 0, max: 1 },
        'me',
        { offers: skills.map(({ offer }) => offer) },
      );
      if (pick === undefined) return;
      const { c: its, options, run } = skills[pick]!;
      yield* perform(c.g, its, options, run);
    },
  })),
]);
