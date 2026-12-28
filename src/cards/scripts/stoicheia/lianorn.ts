import { act, auto, cont, defineCards, type LaterAbility, later, play, when } from '#engine/abilities.ts';
import { counterBlast, discard, energyBlast, moveSelf, retireSelf, soulBlast } from '#engine/costs.ts';
import type { Ctx } from '#engine/ctx.ts';
import type { Filter } from '#engine/filter.ts';
import type { Query } from '#engine/query.ts';
import type { Flow } from '#engine/questions.ts';
import {
  attacking,
  boosting,
  hasGrade3,
  isNewName,
  mayRevealGrade3,
  moveFrom,
  notRegalis,
  onlyRiddenFrom,
  perform,
  removeKin,
  retireOne,
  rodeOnKin,
  rodeUponBy,
  standRears,
  takeFromDrop,
  unmoved,
  vanguardPlaced,
} from '../phrases.ts';

/** "Choose a card from your hand, and call it to (RC) or discard it." */
function* callOrDiscard(c: Ctx): Flow {
  const prompt = 'Choose a card to call or discard';
  const card = yield* c.chooseOne(c.hand(), { intent: 'call', prompt });
  if (card === null) return;
  const [pick] = c.is(card, { unit: true }) ? yield* c.option(c.name(card), ['Call it', 'Discard it']) : [1];
  if (pick === 0) yield* c.call(card);
  else c.toDrop(card);
}

const LIANORN: Filter = { has: 'Lianorn' };
const LIANORN_3: Filter = { has: 'Lianorn', minGrade: 3 };
const TRAUMEND: Filter = { name: 'Bandmaster of Blooming Dreams, Lianorn Traumend' };

// ── Boosting with several units ──────────────────────────────────────────────────────────────────

/** "Your back row [Stand] units with "Boost"". */
const boosters = (c: Query): number[] =>
  c.rears({ row: 'back', stand: true, boost: true, without: 'cannotBoost' });

/** "If you boosted this unit with three or more units", however they came to boost. */
const boostedByThree = (c: Query): boolean => (c.battle?.boosted.length ?? 0) >= 3;

/** How often your units boosted this turn; every unit counts by itself. */
const boostsMade = (c: Query): number => c.past('boosted', (e) => e.side === c.me).length;

/** What Grand March of Full Bloom and Blossoming Bonds share, together with `encore` among their grants. */
const grandMarch = () =>
  auto(when.attacks('VC'), { cost: [soulBlast(1), discard(1)] }, (c) => {
    c.boostWith(boosters(c));
    if (!boostedByThree(c)) return;
    c.give(c.self, { drive: 1 }, 'battle');
    c.later('battleEnd', 'encore');
  });
const standTwoInBack = (c: Ctx): Flow<number[]> => standRears(c, c.rears({ row: 'back' }), 2);
const encore = (): LaterAbility => later(standTwoInBack);

// ── The UnisonDress state ────────────────────────────────────────────────────────────────────────

const UNISON_DRESS = 'UnisonDress';
const inUnisonDress = (c: Query): boolean => c.inState(UNISON_DRESS, c.vg);

/** "[Put a card with "Lianorn" in its card name from your (RC) or hand into soul]". */
const lianornIntoSoul = moveFrom(
  'Put a Lianorn into soul',
  (c) => [...c.hand(LIANORN), ...c.rears(LIANORN)],
  'soul',
);

/** Lianorn: the whole back row boosts the vanguard at once, then stands up again. */
export default defineCards({
  // Grand March of Full Bloom, Lianorn
  'D-BT06/013': {
    abilities: [
      act('VC', { cost: [counterBlast(1)], limit: 'turn' }, function* (c) {
        c.draw();
        yield* callOrDiscard(c);
      }),
      grandMarch(),
    ],
    grants: { encore: encore() },
  },
  // Happy Dreaming Festa!
  'D-BT06/104': [
    play({ if: (c) => c.vgIs(LIANORN), cost: [counterBlast(1)] }, (c) =>
      c.dig({ look: 7, filter: { unit: true, maxGrade: 1 }, n: 2, into: 'call', others: 'shuffle' }),
    ),
  ],
  // Resonance Dragon
  'D-BT07/014': [
    cont('RC', (c) => {
      if (boostsMade(c) >= 3) c.give(c.self, { power: 5000 });
    }),
    auto(
      when.attackEnds('RC', (e, c) => e.targets.includes(c.oppVg)),
      { if: (c) => c.vgIs(LIANORN) && boostsMade(c) >= 5, cost: [counterBlast(1), moveSelf('soul')] },
      standRears,
    ),
  ],
  // Servitude of Funeral Procession, Lianorn Masques
  'D-BT10/014': {
    abilities: [
      onlyRiddenFrom({ ...LIANORN, grade: 3 }),
      act('VC', { cost: [removeKin('Lianorn')], limit: 'turn' }, function* (c) {
        yield* c.callFrom(c.drop({ maxGrade: 1 }));
        yield* retireOne(c);
      }),
      auto(when.attacks('VC'), function* (c) {
        c.boostWith(
          yield* c.choose(boosters(c), {
            n: 3,
            upTo: true,
            intent: 'help',
            verb: 'Boost',
            prompt: 'Choose up to three units to boost with',
          }),
        );
        if (boostedByThree(c)) c.later('battleEnd', 'encore');
      }),
    ],
    grants: {
      encore: later(function* (c) {
        if (yield* c.mayPay([counterBlast(1)])) yield* standRears(c, c.rears(), 2);
      }),
    },
  },
  // Marche Fleur, Lianorn Vivace
  'D-BT13/014': {
    abilities: [
      auto(rodeOnKin(LIANORN, UNISON_DRESS), (c) => {
        c.draw();
        c.enterState(UNISON_DRESS, 'fight', c.self);
      }),
      auto(
        when.attacks('VC', (e, c) => !e.boosters.length && inUnisonDress(c)),
        { limit: 'turn' },
        (c) => {
          c.stand(c.rears());
          c.boostWith(c.rears({ without: 'cannotBoost' }));
          if (boostedByThree(c)) c.later('battleEnd', 'encore');
        },
      ),
    ],
    grants: {
      encore: later(function* (c) {
        if (!(yield* c.mayPay([counterBlast(1)]))) return;
        const units = yield* c.choose(c.units(), { n: 3, intent: 'help' });
        c.stand(units);
        c.give(units, { power: 5000, drive: -1 }, 'turn');
      }),
    },
  },
  // Rhythm of Joy, Elentis
  'D-BT13/034': [
    cont('RC', (c) => {
      if (c.myTurn && c.vgIs(LIANORN)) c.give(c.self, { power: inUnisonDress(c) ? 5000 : 2000 });
    }),
    auto(
      when.turnEnds('RC'),
      {
        if: (c) => c.past('boosted', (e) => e.side === c.me && e.attacker === c.vg).length >= 3,
        cost: [retireSelf()],
      },
      (c) => {
        c.draw();
        if (!c.damage({ up: true }).length) c.counterCharge(1);
      },
    ),
  ],
  // Thankful Whistling, Merctica
  'D-PR/1076': [
    auto(when.guards(), { if: hasGrade3(LIANORN) }, function* (c) {
      if (yield* mayRevealGrade3(c, LIANORN)) c.give(c.self, { shield: 5000 }, 'battle');
    }),
    act('drop', { if: (c) => c.vgIs(TRAUMEND), cost: [moveSelf('bind')] }, (c) =>
      perform(c, {
        'Call a Lianorn from your drop': () => c.callFrom(c.drop({ ...LIANORN, unit: true })),
        'Counter-Blast 1 to put a normal order from your drop into your hand': function* () {
          if (yield* c.mayPay([counterBlast(1)]))
            yield* takeFromDrop(c, { order: 'normal', where: notRegalis(c) });
        },
      }),
    ),
  ],
  // Forest Protecting Hunter, Prosper
  'D-SS12/117': [
    auto(
      when.placed('RC', (e) => e.by !== null),
      { may: true },
      (c) => void c.soulCharge(1),
    ),
    auto(when.boosts(), { if: (c) => c.vgIs(LIANORN) }, function* (c) {
      const column = [...c.sameColumn(c.self), c.self];
      c.give(yield* c.choose(column, { intent: 'help' }), { power: 5000 }, 'turn');
    }),
  ],
  // Bandmaster of Blossoming Bonds, Lianorn
  'D-TD01/001': {
    abilities: [
      // Only for a card that rides on it, so not when this card is the one that rides.
      cont('VC', (c) => c.vg === c.self && c.alsoNamed(c.self, 'Grand March of Full Bloom, Lianorn')),
      grandMarch(),
      cont('RC', (c) => {
        if (attacking(c) && c.battle?.boosters.length) c.give(c.self, { power: 5000 });
      }),
    ],
    grants: { encore: encore() },
  },
  // Budding of Pleasant Sounds, Gracia
  'D-TD01/003': [
    auto(rodeUponBy({ name: 'Brilliant Tune, Rektina' }), { if: unmoved, may: true }, (c) => c.call(c.self)),
    cont('RC', (c) => {
      if (boosting(c) && c.battle?.attacker === c.vg) c.give(c.self, { power: 5000 });
    }),
  ],
  // Bandmaster of Blooming Dreams, Lianorn Traumend
  'DZ-BT11/013': {
    abilities: [
      cont('VC', (c) => c.state(c.self, UNISON_DRESS)),
      cont('VC', (c) => {
        const cards = c.rears(LIANORN);
        c.flag(cards, 'boost');
        c.give(cards, { grade: -2 });
      }),
      auto(
        when.attacks('VC', (e) => !e.boosters.length),
        { limit: 'turn' },
        function* (c) {
          c.stand(c.rears({ row: 'back', boost: true }));
          c.boostWith(boosters(c));
          if (!boostedByThree(c) || !(yield* c.mayPay([counterBlast(1), energyBlast(2)]))) return;
          c.give(c.self, { drive: 1 }, 'turn');
          c.later('battleEnd', 'encore');
        },
      ),
    ],
    grants: {
      encore: later((c) =>
        perform(c, {
          'Stand two back row rear-guards': () => standTwoInBack(c),
          'Stand one rear-guard and this unit, with [Power] +10000/drive -3':
            c.oppVgGrade >= 3 &&
            function* () {
              const units = [...(yield* c.choose(c.rears(), { intent: 'help' })), c.self];
              c.stand(units);
              c.give(units, { power: 10_000, drive: -3 }, 'turn');
              if (yield* c.mayPay([lianornIntoSoul])) c.give(units, { drive: 1 }, 'turn');
            },
        }),
      ),
    },
  },
  // Veritas Sonus, Eumil
  'DZ-BT11/037': [
    auto(vanguardPlaced('drop', TRAUMEND), { if: (c) => c.unmoved && isNewName(c), may: true }, (c) =>
      c.call(c.self),
    ),
    auto(when.turnEnds('RC'), { if: (c) => c.unmoved && c.vgIs(TRAUMEND), may: true }, (c) =>
      c.toSoul(c.self),
    ),
  ],
  // Fidelitous Performance, Croine
  'DZ-BT13/049': [
    cont('hand/ride', (c) => c.flag(c.self, 'cannotBeRidden')),
    cont(
      'RC',
      (c) => {
        if (!c.vgIs(LIANORN)) c.flag(c.self, 'cannotAttack', 'cannotBoost');
      },
      { text: 1 },
    ),
    auto(
      vanguardPlaced('drop', LIANORN_3),
      { if: (c) => c.unmoved && isNewName(c), cost: [soulBlast(1, LIANORN)] },
      (c) => c.call(c.self),
    ),
  ],
});
