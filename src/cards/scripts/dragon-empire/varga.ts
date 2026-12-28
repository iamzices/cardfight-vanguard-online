import { act, auto, cont, defineCards, later, note, when } from '#engine/abilities.ts';
import { counterBlast, either, energyBlast, soulBlast } from '#engine/costs.ts';
import type { Ctx } from '#engine/ctx.ts';
import type { Filter } from '#engine/filter.ts';
import type { Query } from '#engine/query.ts';
import {
  attackedGrade3,
  callByDamage,
  hasGrade3,
  moveFrom,
  revealGrade3,
  rodeOnKin,
  rodeUponBy,
  standsGuard,
  wasStood,
} from '../phrases.ts';

const VARGA: Filter = { has: 'Varga' };
const VARGA_3: Filter = { has: 'Varga', minGrade: 3 };
const MALWYRM = 'Malwyrm';
/** "If your vanguard is in the [Malwyrm] state". Only Varga Dragres "Rakshasa" can be. */
const malwyrm = (c: Query): boolean => c.inState(MALWYRM, c.vg);

/** "All other rear-guards in the same row as this unit have different card names from this unit." */
const aloneInRow = (c: Query): boolean => {
  const row = c.is(c.self, { row: 'front' }) ? 'front' : 'back';
  return !c.rears({ row, name: c.name(c.self), other: true }).length;
};

/** "Retire all front/back row rear-guards", your own as well as your opponent's. */
const clearRow = (c: Ctx, row: 'front' | 'back'): void => {
  c.retire([...c.rears({ row }), ...c.oppRears({ row })]);
};
/** The attack ability of every Varga. What it does at the end of the battle is in `grants.standAgain`. */
const assault = (c: Ctx): void => {
  clearRow(c, 'front');
  c.give(c.self, { power: 10_000 }, 'turn');
  c.later('battleEnd', 'standAgain', c.self);
};

/** Varga Dragres: sweep the front rows away, then stand up and attack again and again. */
export default defineCards({
  // Obduracy Glaive Dragon
  'DZ-BT01/051': [
    cont('RC', (c) => {
      if (!c.myTurn || !c.is(c.self, { row: 'front' }) || !aloneInRow(c)) return;
      c.flag(c.self, 'cannotBeRetired', 'cannotBeRetiredByYou');
      c.give(c.self, { power: 10_000 });
    }),
    cont('RC', (c) => {
      if (c.vgIs(VARGA_3)) c.flag(c.self, 'boost');
    }),
  ],
  // Unparalleled Drekasleif, Varga Dragres "Rakshasa"
  'DZ-BT05/001': {
    abilities: [
      auto(rodeOnKin(VARGA, MALWYRM), (c) => {
        c.enterState(MALWYRM, 'fight', c.self);
        const byThisRide = c.past('personaRode', (e, at) => e.uid === c.self && at.life === c.life);
        if (!byThisRide.length) c.personaRide();
      }),
      auto(
        when.attacksVanguard('VC', (_, c) => malwyrm(c)),
        { limit: 'turn' },
        assault,
      ),
      auto(
        when.attackEnds('VC'),
        {
          // Open as soon as her own ability has stood her: then it adds the drive, but no attack.
          if: (c) => wasStood(c, (e) => e.by?.uid === c.self && e.by.def === c.ref.def),
          cost: [counterBlast(1)],
          limit: 'divine',
        },
        (c) => {
          c.stand(c.self);
          c.give(c.self, { drive: 2 }, 'turn');
        },
      ),
    ],
    grants: {
      standAgain: later(function* (c) {
        if (!(yield* c.mayPay([counterBlast(1)]))) return;
        clearRow(c, 'back');
        c.stand(c.targets);
        c.give(c.targets, { drive: -2 }, 'turn');
      }),
    },
  },
  // Mythisch of Unparalleled, Zalva Dragnia
  'DZ-BT14/003': [
    auto(when.placedFrom('hand'), { cost: [soulBlast(1)] }, (c) =>
      c.dig({ look: 7, filter: { ...VARGA, unit: true }, into: 'hand', others: 'shuffle' }),
    ),
    note(),
    cont('RC', (c) => {
      if (!c.myTurn || !c.vgIs(VARGA_3)) return;
      c.give(c.self, { power: 5000 });
      if (aloneInRow(c)) c.flag(c.self, 'boost', 'cannotBeRetiredByYou');
    }),
    auto(
      when.event('stood', 'RC', (e, c) => e.uid === c.vg && c.phase === 'battle'),
      { if: (c) => c.vgIs(VARGA_3), limit: 'turn' },
      function* (c) {
        c.give(c.self, { power: 5000 }, 'turn');
        if (aloneInRow(c) && c.fight('divine') && (yield* c.mayPay([energyBlast(3)])))
          c.set(c.self, { critical: 2 }, 'turn');
      },
    ),
  ],
  // Unparalleled Rakshasa Dragon, Varga Dragres "Heavenwake"
  'DZ-BT17/001': {
    abilities: [
      cont('VC', (c) => c.personaWith(c.self, { ...VARGA, grade: 3 })),
      act(
        'VC',
        {
          cost: [
            moveFrom('Bind a "Varga" from hand or soul', (c) => [...c.soul(VARGA), ...c.hand(VARGA)], 'bind'),
          ],
          limit: 'turn',
        },
        (c) => callByDamage(c, c.drop({ sentinel: false })),
      ),
      auto(when.attacksVanguard('VC'), { cost: [counterBlast(1)], limit: 'turn' }, assault),
      auto(
        attackedGrade3,
        {
          if: (c) =>
            c.attacksBy(c.self) >= 2 && (c.damageCount >= 4 || c.oppDamageCount >= 4 || c.personaRode),
          cost: [counterBlast(1)],
          limit: 'divine',
        },
        (c) => {
          c.stand(c.self);
          c.set(c.self, { drive: 2 }, 'turn');
        },
      ),
    ],
    grants: {
      standAgain: later((c) => {
        c.stand(c.targets);
        c.give(c.targets, { power: 5000, drive: -2 }, 'turn');
        if (c.oppVgGrade >= 3) c.give(c.rears({ row: 'front' }), { power: 5000 }, 'turn');
      }),
    },
  },
  // Boulder Axe Dragon, "Fugen"
  'DZ-BT17/074': {
    abilities: [
      auto(rodeUponBy({ ...VARGA, grade: 3 }), function* (c) {
        yield* c.call(c.self);
        // Which of the vanguard's abilities it is for settles itself: the first one that is paid for.
        c.discount(c.vg, { counter: 1, kind: 'auto', once: true }, 'turn');
      }),
      auto(when.attacksVanguard('RC'), { if: (c) => c.vgIs(VARGA_3) }, (c) => {
        c.give(c.self, { power: 5000 }, 'battle');
        c.later('battleEnd', 'spend');
      }),
    ],
    grants: {
      // The draw does not depend on the unit still being there.
      spend: later((c) => {
        c.retire(c.self);
        c.draw();
      }),
    },
  },
  // Valorous Blade Dragon
  'DZ-BT17/080': [
    standsGuard(VARGA_3),
    cont('GC', (c) => {
      if (c.vgIs(VARGA_3)) c.give(c.self, { shield: 5000 });
    }),
  ],
  // Stealth Beast, Yamihyouri
  'D-PR/1072': [
    auto(
      when.placedOutsideBattle(),
      {
        if: hasGrade3(VARGA),
        cost: [
          either(
            [counterBlast(1)],
            // The other way to pay only opens once your vanguard is grade 3.
            [{ ...energyBlast(3), can: (c) => c.vgGrade >= 3 && energyBlast(3).can(c) }],
          ),
        ],
      },
      function* (c) {
        revealGrade3(c, VARGA);
        yield* c.dig({ look: 5, filter: { maxGrade: c.vgGrade }, into: 'call', others: 'shuffle' });
      },
    ),
    cont('RC', (c) => {
      if (c.myTurn && c.vgIs(VARGA_3)) c.give(c.self, { power: 5000 });
    }),
  ],
});
