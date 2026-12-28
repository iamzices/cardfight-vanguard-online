import { act, auto, type Cost, cont, defineCards, when } from '#engine/abilities.ts';
import { costNow, counterBlast, energyBlast, moveSelf, soulBlast } from '#engine/costs.ts';
import type { Ctx } from '#engine/ctx.ts';
import type { Filter } from '#engine/filter.ts';
import type { Flow } from '#engine/questions.ts';
import type { Counter } from '#engine/state.ts';
import { alsoRegardedAs, intoSoulOrDrop, takeOneOf } from '../phrases.ts';

const MEDIELL: Filter = { has: 'Mediell' };
const MEDIELL_3: Filter = { has: 'Mediell', minGrade: 3 };

// ── The vanguards' [ACT] ─────────────────────────────────────────────────────────────────────────
//
// Two rear-guards change the original [ACT] of a vanguard for the turn: Phyllis its cost, Noelia how many cards
// it brings back.

const cheaper = (uid: number): Counter => `own cheaper.${uid}`;
const generous = (uid: number): Counter => `own generous.${uid}`;

/** The printed cost, or "[Counter-Blast 1]" once it has become that. */
const soloCost = (label: string, ...printed: Cost[]): Cost =>
  costNow(label, (c) => (c.turn(cheaper(c.self)) ? [counterBlast(1)] : printed));

/** "Choose a card from your drop, call it to (RC)": two cards after Noelia's help. */
const revive = (c: Ctx): Flow<number[]> => c.callFrom(c.drop(), { n: c.turn(generous(c.self)) ? 2 : 1 });

/** Mediell: bring idols back from the drop zone, stronger when the top card of the deck is the right one. */
export default defineCards({
  // Fondant Solace, Mediell
  'D-LBT03/005': [
    act('VC', { cost: [soloCost('Counter-Blast 2', counterBlast(2))], limit: 'turn' }, function* (c) {
      const [card] = c.reveal(c.top(1));
      if (card === undefined) return;
      if (c.is(card, { normal: true })) {
        c.toHand(card);
        c.give(yield* revive(c), { critical: 1 }, 'turn');
      } else if (c.is(card, { trigger: true })) {
        c.counterCharge(1);
        yield* revive(c);
      }
    }),
  ],
  // Meddlesome Wellness Committee, Phyllis
  'D-LBT03/022': [
    act('RC', { idle: (c) => !c.vgIs(MEDIELL_3), cost: [soulBlast(2)], limit: 'turn' }, (c) => {
      if (!c.vgIs(MEDIELL_3)) return;
      c.give(c.vg, { power: 5000 }, 'turn');
      c.count(cheaper(c.vg));
    }),
    auto(
      when.event(
        'placed',
        'RC',
        (e, c) => e.side === c.me && e.uid !== c.self && e.circle !== 'V' && e.from === 'drop',
      ),
      (c) => c.give(c.self, { power: 5000 }, 'turn'),
    ),
  ],
  // Refresh Breeze, Ailu
  'D-LBT03/072': [
    cont('GC', (c) => {
      if (c.vgIs(MEDIELL) && c.battle?.targets.includes(c.vg)) c.give(c.self, { shield: 5000 });
    }),
  ],
  // Heartsome Smile, Noelia
  'D-LBT04/023': [
    act('RC', { if: (c) => c.vgIs(MEDIELL), cost: [moveSelf('soul')] }, (c) => c.count(generous(c.vg))),
  ],
  // Graceful Delight, Rusiety
  'D-PR/1114': [
    auto(when.placed('RC'), { if: (c) => c.vgIs(MEDIELL), cost: [counterBlast(1)] }, function* (c) {
      for (const other of yield* takeOneOf(c, 2)) yield* intoSoulOrDrop(c, other);
    }),
    auto(
      when.vanguardAttacks('RC', (_, c) => c.vgIs(MEDIELL_3)),
      { cost: [energyBlast(3)] },
      (c) => void c.stand(c.self),
    ),
  ],
  // Constellate Solace, Mediell
  'DZ-LBT01/003': [
    ...alsoRegardedAs('Fondant Solace, Mediell', 0),
    cont('VC', (c) => {
      if (c.myTurn && c.drop({ ...MEDIELL, grade: 3 }).length)
        c.give(c.allUnits({ row: 'front' }), { power: 5000 });
    }),
    act(
      'VC',
      {
        cost: [soloCost('Counter-Blast 1, Soul-Blast 1', counterBlast(1), soulBlast(1))],
        limit: 'turn',
      },
      function* (c) {
        const called = yield* revive(c);
        const [card] = c.reveal(c.top(1));
        if (card === undefined || !c.is(card, { normal: true })) return;
        c.draw();
        c.give(called, { critical: 1 }, 'turn');
      },
    ),
  ],
  // Like a Candy, Cukkrovi
  'DZ-LBT01/054': [
    auto(when.placed('RC'), { if: (c) => c.vgIs(MEDIELL) }, function* (c) {
      const prompt = 'Choose this card to discard it, or leave it on top of your deck';
      const card = yield* c.chooseOne(c.top(1), { upTo: true, intent: 'arrange', verb: 'Discard', prompt });
      if (card === null) return;
      c.toDrop(card);
      c.give(c.self, { power: 5000 }, 'turn');
    }),
  ],
  // Aren't I Great to be Attending? Livora
  'DZ-SS01/Re33': [
    cont('RC', (c) => {
      if (!c.vgIs({ has: ['Haseritt', 'Mediell'] }) || !c.placedThisTurn(c.self)) return;
      // By the printed icon: a filter would already see them as normal units.
      c.flag(
        [...c.rears(), ...c.deck()].filter((u) => c.def(u).trigger),
        'countsAsNormal',
      );
    }),
    cont('RC', (c) => {
      if (c.myTurn && c.vgIs({ has: ['Haseritt', 'Mediell'], minGrade: 3 }))
        c.give(
          c.sameColumn(c.self).filter((u) => u !== c.vg),
          { power: 5000 },
        );
    }),
  ],
});
