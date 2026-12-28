import { type Ability, auto, cont, defineCards, when } from '#engine/abilities.ts';
import { counterBlast, energyBlast, moveSelf, soulBlast } from '#engine/costs.ts';
import type { Ctx } from '#engine/ctx.ts';
import type { Filter } from '#engine/filter.ts';
import { isFront } from '#engine/types.ts';
import {
  anyOf,
  byVanguard,
  circlesInColumn,
  duringMyTurn,
  hasGrade3,
  revealGrade3,
  ridesGrade4FromDeck,
  unmoved,
} from '../phrases.ts';
import { inMyColumn, mayGoHome, otherReturned, takeBack } from './common.ts';

/** "When this card is discarded from hand during your turn, you may put this card into soul." */
const slipsIntoSoul = (): Ability =>
  auto(when.discarded(duringMyTurn), { if: unmoved, may: true }, (c) => c.toSoul(c.self));

const KAIRI: Filter = { has: 'Kairi' };
const KAIRI_3: Filter = { has: 'Kairi', minGrade: 3 };
const ASTESICE: Filter = { has: 'Astesice' };
const MERMAID: Filter = { race: 'Mermaid' };
const PRISM: Filter = { name: 'Prism Pearl & Twinkle Powder' };

/** "When your other front row rear-guard is returned to hand by the ability of your … "Kairi"". */
const calledBack = otherReturned(
  (e, c) => e.circle !== null && isFront(e.circle) && byVanguard(e, c, KAIRI_3),
);

/**
 * "[Stand] all of your rear-guards in the same column as this unit": those of them that rest. That includes the unit
 * itself. If it has gone back to hand too, the column it left counts, even if it has been called to another one since
 * (11.13.1).
 */
function tiredInColumn(c: Ctx): number[] {
  const circle = c.unmoved
    ? c.card(c.self).circle
    : c.past('moved', (e, at) => e.uid === c.self && at.life === c.life + 1)[0]?.circle;
  return circle ? c.rears({ at: circlesInColumn(circle), stand: false }) : [];
}

/** Kairi: when she attacks, tired rear-guards go back to your hand and fresh ones take their place. */
export default defineCards({
  // Next Step, Laplume
  'D-LBT02/022': [
    auto(when.placed('RC'), { if: (c) => c.vgIs(ASTESICE) }, function* (c) {
      const called = yield* c.callFrom(c.soul({ ...ASTESICE, maxGrade: 2 }), {
        upTo: true,
        open: true,
        rest: true,
      });
      if (c.myTurn && c.phase === 'battle') c.stand(called);
    }),
  ],
  // Soaring Bubble, Penelopp
  'D-LBT04/011': [
    cont('RC', (c) => {
      if (c.myTurn && c.vgIs(KAIRI_3)) c.give(c.self, { power: 5000 });
    }),
    auto(
      calledBack,
      { idle: (c) => c.vgGrade < 4 && !tiredInColumn(c).length, cost: [soulBlast(1)], limit: 'turn' },
      (c) => {
        c.stand(tiredInColumn(c));
        if (c.vgGrade >= 4) c.give(c.allUnits({ row: 'front' }), { power: 5000 }, 'turn');
      },
    ),
  ],
  // Astesice, Kairi
  'D-LTD01/001': [
    auto(when.attacks('VC'), { idle: (c) => !c.rears().length, cost: [soulBlast(1)] }, (c) =>
      takeBack(c, c.rears(), 2),
    ),
    auto(when.attackEnds('VC'), { if: (c) => c.personaRode }, (c) =>
      c.callFrom(c.hand(), { n: 2, upTo: true, differentRows: true }),
    ),
  ],
  // Looking Up Pranks, Azmie
  'D-PR/162': [
    auto(
      when.vanguardAttacks('RC', (e, c) => c.is(e.uid, KAIRI)),
      { cost: [counterBlast(1)] },
      function* (c) {
        // Kairi may have taken her back already; another call from hand is possible all the same.
        c.toHand(c.self);
        const called = yield* c.callFrom(c.hand({ name: 'Looking Up Pranks, Azmie' }), {
          upTo: true,
          open: true,
        });
        if (called.length) c.give(c.vg, { power: 5000 }, 'turn');
      },
    ),
  ],
  // Resonance of Reflection, Appeleile
  'DZ-BT08/018': [
    auto(when.placed('RC'), { if: hasGrade3(MERMAID), cost: [counterBlast(1)] }, function* (c) {
      revealGrade3(c, MERMAID);
      const taken = yield* c.dig({
        look: 7,
        filter: anyOf(c, { ...MERMAID, normal: true, sentinel: false }, PRISM),
        into: 'hand',
        others: 'shuffle',
      });
      if (!taken.length) c.counterCharge(1);
    }),
    auto(
      calledBack,
      { idle: (c) => !tiredInColumn(c).length, cost: [energyBlast(4)], limit: 'turn' },
      (c) => void c.stand(tiredInColumn(c)),
    ),
  ],
  // Tender Push, Appuil
  'DZ-BT14/069': [
    auto(
      otherReturned((e, c) => inMyColumn(c, e.circle)),
      { if: (c) => c.vgIs(ASTESICE), cost: [moveSelf('soul')] },
      (c) => void c.draw(),
    ),
  ],
  // Refined Sense, Riefa
  'DZ-LBT02/040': {
    abilities: [
      slipsIntoSoul(),
      auto(when.placed('RC'), { if: (c) => c.vgIs(KAIRI_3) }, (c) => {
        c.give(c.self, { power: 5000 }, 'turn');
        if (byVanguard(c.on('placed'), c, KAIRI)) c.grant(c.self, 'leave', 'turn');
      }),
    ],
    grants: { leave: mayGoHome() },
  },
  // To The Stars of Horizon Rising in The Night Sky, Yasmin
  'DZ-SS01/Re32': [
    ridesGrade4FromDeck(KAIRI),
    cont('GC', (c) => {
      if (c.vgIs({ ...KAIRI, grade: 4 })) c.give(c.self, { shield: 10_000 });
    }),
  ],
});
