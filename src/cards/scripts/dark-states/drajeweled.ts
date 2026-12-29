import { act, auto, cont, defineCards, later, type When, when } from '#engine/abilities.ts';
import { counterBlast, custom, discard, move, moveSelf, retireSelf, soulBlast } from '#engine/costs.ts';
import type { Ctx } from '#engine/ctx.ts';
import type { Filter } from '#engine/filter.ts';
import type { Query } from '#engine/query.ts';
import type { Flow } from '#engine/questions.ts';
import {
  byVanguard,
  duringMy,
  hasGrade3,
  isNewName,
  mayRevealGrade3,
  onlyRiddenFrom,
  otherName,
  paidToVanguard,
  rearStood,
  revealGrade3,
  spendSoul,
  standRears,
} from '../phrases.ts';

const DRAJEWELED: Filter = { has: 'Drajeweled' };
const DRAJEWELED_3: Filter = { has: 'Drajeweled', minGrade: 3 };
const DRAJEWELED_4: Filter = { has: 'Drajeweled', minGrade: 4 };
const MAGNUS: Filter = { name: 'Demonic Jewel Dragon Emperor, Drajeweled Magnus' };
const JEWELS = { has: ['Demonic Stone Dragon', 'Demonic Jewel Dragon'] } satisfies Filter;

/** How many different grades there are in your soul. */
const soulGrades = (c: Query): number => c.distinct(c.soul(), 'grade');

/** "[Soul-Blast 4 cards with different grades]". */
const fourGrades = soulBlast(4, undefined, { distinct: 'grade' });

/** "You may [Soul-Blast] cards with "Drajeweled" in their card names from your soul as any grade from 0 to 4." */
const jewelGrades =
  (c: Query) =>
  (uid: number): number[] =>
    c.is(uid, DRAJEWELED) ? [0, 1, 2, 3, 4] : c.grades(uid);
/** "[Soul-Blast 5 cards with different grades]" of such an ability. */
const fiveGrades = custom(
  'Soul-Blast 5',
  (c) => c.choosable(c.soul(), jewelGrades(c)) >= 5,
  function* (c) {
    const cards = yield* c.choose(c.soul(), {
      n: 5,
      distinct: jewelGrades(c),
      intent: 'lose',
      verb: 'Soul-Blast',
      prompt: 'Soul-Blast 5',
    });
    spendSoul(c, cards, 5);
  },
  () => ({ fromSoul: 5 }),
);

/** "When you [Soul-Blast 4] or more cards at the same time for the cost of the ability of your … vanguard". */
const jewelsSpent = (vanguard?: Filter): When =>
  when.event(
    'paid',
    'RC',
    (e, c) => e.what === 'soul' && e.cards.length >= 4 && paidToVanguard(e, c, vanguard),
  );

/**
 * "Choose up to one grade 4 card from your hand, and reveal it. If you revealed a card, or you have a grade 4
 * or greater vanguard with "Drajeweled" in its card name, …": whether the rest applies.
 */
function* grade4OrVanguard(c: Ctx): Flow<boolean> {
  if (c.vgIs(DRAJEWELED_4)) return true;
  const shown = yield* c.choose(c.hand({ grade: 4 }), {
    upTo: true,
    intent: 'arrange',
    verb: 'Reveal',
    prompt: 'You may reveal a grade 4 card from your hand',
  });
  return c.reveal(shown).length > 0;
}

/** The strike that Drajeweled and Jewel-embracing Dragon Fang share. */
const crush = () =>
  auto(when.attacksVanguard('VC'), { cost: [fourGrades] }, function* (c) {
    c.setPower(yield* c.choose([c.oppVg], { intent: 'harm' }), 1, 'turn');
    if (c.oppVgGrade >= 3) c.give(c.self, { critical: 1 }, 'turn');
  });

/** Drajeweled: collect one card of every grade in the soul, then turn the opposing vanguard to dust. */
export default defineCards({
  // Demonic Jewel Dragon, Drajeweled
  'D-BT07/005': [
    act('VC', { cost: [counterBlast(1)], limit: 'turn' }, function* (c) {
      const cards = c.soulCharge(2);
      const allDiffer = cards.length > 0 && c.distinct(cards, 'grade') === cards.length;
      if (allDiffer && (yield* c.confirm('Draw a card?'))) c.draw();
    }),
    crush(),
  ],
  // Cranium Burner. Its two sentences do not depend on each other.
  'D-BT10/041': {
    abilities: [
      auto(when.attacks('RC'), (c) => {
        if (c.vgIs(DRAJEWELED)) c.give(c.self, { power: 2000 }, 'battle');
        c.later('battleEnd', 'burnOut', c.self);
      }),
    ],
    grants: {
      burnOut: later(function* (c) {
        const spent = c.past('paid', (e) => e.what === 'soul' && e.cards.length >= 4 && byVanguard(e, c));
        if (spent.length && (yield* c.mayPay([retireSelf()]))) c.counterCharge(1);
      }),
    },
  },
  // Demonic Jewel True Dragon, Drajeweled Ignis
  'D-BT13/004': [
    onlyRiddenFrom(DRAJEWELED),
    auto(when.phaseStarts('battle', 'VC'), function* (c) {
      c.toSoul(yield* c.choose(c.drop(), { n: 2, intent: 'gain' }));
      if (soulGrades(c) >= 4) c.give(c.allUnits({ row: 'front' }), { power: 15_000 }, 'turn');
    }),
    auto(when.attacks('VC'), { cost: [fiveGrades] }, (c) => {
      c.retire(c.oppRears({ row: 'back' }));
      c.give(c.self, { critical: 1 }, 'turn');
      c.setPower(c.oppUnits({ row: 'front' }), 0, 'turn');
    }),
  ],
  // Soul Severing Demonic Spear Knight, Zagan
  'D-BT13/022': {
    abilities: [
      auto(when.placed('RC', duringMy('main')), function* (c) {
        if (yield* c.confirm('Soul-Charge 1?')) c.soulCharge(1);
        if (!(yield* grade4OrVanguard(c))) return;
        const others = c.soul({ maxGrade: c.vgGrade, where: otherName(c) });
        c.later('turnEnd', 'toSoul', yield* c.callFrom(others, { upTo: true }));
      }),
      cont('RC', (c) => {
        if (c.vgIs(DRAJEWELED)) c.flag(c.self, 'boost');
      }),
    ],
    grants: { toSoul: later((c) => c.toSoul(c.targets)) },
  },
  // Wise Demonic Lordling, Varpula
  'D-BT13/024': [
    auto(jewelsSpent(), { cost: [moveSelf('soul')] }, function* (c) {
      c.draw();
      if (!(yield* grade4OrVanguard(c))) return;
      const unit = yield* c.choose(c.rears(), {
        intent: 'help',
        verb: 'Stand',
        prompt: 'Choose a rear-guard to stand',
      });
      if (!rearStood(c)) c.stand(unit);
    }),
  ],
  // Hoardslash Dracokid
  'D-BT13/043': [
    auto(when.placed('RC'), { cost: [counterBlast(1)] }, function* (c) {
      const found = yield* c.dig({
        look: 7,
        filter: { ...DRAJEWELED, grade: 4 },
        into: 'hand',
        others: 'shuffle',
      });
      if (!found.length && (yield* grade4OrVanguard(c))) c.draw();
    }),
  ],
  // Pregiastone Dragon. Its two ways of returning differ only in whether Magnus has to be shown first. The
  // printed name counts: a vanguard that is "also regarded as" a jewel dragon only is so while rode upon.
  'D-PR/1223': [
    auto(
      when.event(
        'placed',
        'drop',
        (e, c) =>
          e.side === c.me && e.circle === 'V' && JEWELS.has.some((part) => c.name(e.uid).includes(part)),
      ),
      { if: (c) => c.unmoved && isNewName(c) && hasGrade3(MAGNUS)(c), may: true },
      (c) => {
        revealGrade3(c, MAGNUS);
        return c.call(c.self);
      },
    ),
    auto(
      when.boostEnds(),
      { cost: [move(1, 'rears', 'soul', JEWELS), moveSelf('soul')] },
      (c) => void c.draw(),
    ),
  ],
  // Jewel-embracing Dragon Fang, Drajeweled
  'D-TD02/001': [
    // Only for a card that rides on it, so not when this card is the one that rides.
    cont('VC', (c) => c.vg === c.self && c.alsoNamed(c.self, 'Demonic Jewel Dragon, Drajeweled')),
    crush(),
    cont('RC', (c) => {
      const spent = c.past('paid', (e) => e.side === c.me && e.what === 'soul' && e.cards.length >= 4);
      if (spent.length) c.give(c.self, { power: 5000 });
    }),
  ],
  // Steam Hunter, Altaterma
  'DZ-BT04/077': [
    auto(
      when.movedTo('drop', (e, c) => e.from === 'soul' && paidToVanguard(e, c, DRAJEWELED_3)),
      (c) => void c.soulCharge(2),
    ),
  ],
  // Demonic Jewel Dragon Emperor, Drajeweled Magnus. Other Drajeweled "increase or decrease" the [Power] once and
  // later bonuses still count; here it "becomes 0", and nothing raises it for the rest of the turn.
  'DZ-BT10/004': {
    abilities: [
      auto(when.phaseStarts('ride', 'VC'), function* (c) {
        c.toSoul(yield* c.choose(c.drop(), { n: 2, intent: 'gain' }));
      }),
      auto(when.phaseStarts('battle', 'VC'), { if: (c) => c.soul(DRAJEWELED).length > 0 }, (c) =>
        c.give(c.allUnits({ row: 'front' }), { power: 5000 }, 'turn'),
      ),
      auto(when.attacksVanguard('VC'), { cost: [fourGrades] }, function* (c) {
        c.set(yield* c.choose([c.oppVg], { intent: 'harm' }), { power: 0 }, 'turn');
        if (c.oppVgGrade < 3) return;
        c.give(c.self, { critical: 1 }, 'turn');
        if (c.damageCount < 4 && !c.personaRode) return;
        const unit = yield* c.choose(c.rears({ has: 'Demonic Jewel Dragon' }), {
          intent: 'help',
          prompt: 'Choose a rear-guard that may perform a drive check',
        });
        c.grant(unit, 'brilliance', 'turn');
      }),
    ],
    grants: {
      brilliance: auto(when.attacks('RC'), { cost: [discard(1)], limit: 'turn', text: 3 }, (c) => {
        c.flag(c.self, 'drives', 'battle');
        c.set(c.self, { drive: 1 }, 'battle');
      }),
    },
  },
  // Direful Doll, Corinna
  'DZ-BT11/050': {
    abilities: [
      auto(when.placed('RC', duringMy('main')), { if: (c) => c.vgIs(MAGNUS) }, function* (c) {
        const others = c.soul({ maxGrade: c.vgGrade, where: otherName(c) });
        c.later('turnEnd', 'toSoul', yield* c.callFrom(others, { upTo: true }));
      }),
      // Cards whose grade is in the soul already could be chosen too, but would stay where they are.
      auto(when.boosts(), { if: (c) => c.vgIs(MAGNUS) }, function* (c) {
        const missing = c.drop({ where: (u) => !c.soul({ grade: c.grade(u) }).length });
        c.toSoul(yield* c.choose(missing, { upTo: true, intent: 'gain' }));
      }),
    ],
    grants: { toSoul: later((c) => c.toSoul(c.targets)) },
  },
  // Mythisch of Purple Flames, Carvuneil
  'DZ-BT13/005': [
    auto(when.placedFrom('hand'), { if: hasGrade3(DRAJEWELED) }, function* (c) {
      if (!(yield* mayRevealGrade3(c, DRAJEWELED))) return;
      c.energyCharge(3);
      c.rule('me', { energyBlastOnly: JEWELS.has }, 'turn');
    }),
    auto(jewelsSpent(DRAJEWELED_3), { cost: [moveSelf('soul')] }, function* (c) {
      c.draw();
      if (!rearStood(c, 'battle')) yield* standRears(c, c.rears({ row: 'front' }));
    }),
  ],
});
