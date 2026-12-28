import { act, auto, cont, defineCards, later, when } from '#engine/abilities.ts';
import { counterBlast, discard, soulBlast } from '#engine/costs.ts';
import type { Query } from '#engine/query.ts';
import { perform, sameName } from '../phrases.ts';

const hasOboro = (c: Query): boolean =>
  c.g.s.players[c.me].crest.some((uid) => c.is(uid, { name: 'Demon Stealth Dragon, Shiranui "Oboro"' }));

/** Shiranui: the opponent's own units attack for the one who dominates them. */
export default defineCards({
  // The crest: Demon Stealth Dragon, Shiranui "Oboro"
  'D-SS09/T01': {
    partly: true,
    abilities: [
      cont(
        'crest',
        (c) => {
          if (!c.myTurn) return;
          const { battle } = c;
          const units = c.oppUnits({
            where: (uid) =>
              (battle?.dominated && battle.attacker === uid) || c.arrival(uid)?.by?.side === c.me,
          });
          c.flag(units, 'noCont', 'noAuto');
          c.give(units, { power: 5000 });
        },
        { text: 4 },
      ),
    ],
  },
  // Evil-eye Hades Emperor, Shiranui "Mukuro"
  'D-SS09/017': {
    partly: true,
    abilities: [
      act(
        'VC',
        { text: 1, limit: 'turn', if: (c) => c.generationBreak(2), cost: [soulBlast(1)] },
        function* (c) {
          const units = yield* c.choose(c.oppRears(), { intent: 'harm' });
          if (!units.length) return;
          c.dominate(units, 'vanguard');
          c.later('battleEnd', 'turnsOnThem');
        },
      ),
    ],
    grants: { turnsOnThem: later((c) => c.dominate(c.oppVg, 'rears')) },
  },
  // Enma Stealth Rogue, Mujinlord
  'DZ-BT12/001': {
    partly: true,
    abilities: [
      act(
        'VC',
        {
          text: 1,
          limit: 'turn',
          if: (c) => c.generationBreak(3),
          cost: [counterBlast(1), soulBlast(1), discard(1)],
        },
        function* (c) {
          const n = c.gzone({ up: true, where: (uid) => sameName(c, uid, c.self) }).length;
          const helped = yield* c.choose([...c.rears(), ...c.oppRears()], { n, upTo: true, intent: 'help' });
          c.give(helped, { power: 5000 }, 'turn');
          const units = yield* c.choose(c.oppRears(), { intent: 'harm' });
          if (!units.length) return;
          c.dominate(units, 'others');
          // The duration is that of the battle, the only one that follows before anything else can happen.
          c.set(units, { drive: 1 }, 'turn');
          c.flag(units, 'drives', 'turn');
          c.later('battleEnd', 'retires', units);
        },
      ),
    ],
    grants: { retires: later((c) => void c.retire(c.targets)) },
  },
  // Stealth Beast, Tamahagane "Metsu"
  'DZ-BT12/020': {
    partly: true,
    abilities: [
      auto(when.placed('RC'), { text: 1, if: hasOboro }, function* (c) {
        const card = c.top(1);
        yield* c.show(card, 'The top card of your deck');
        yield* perform(c, {
          'Put it into soul': () => c.toSoul(card),
          'Bind it face down': () => c.toBind(card, { faceDown: true }),
        });
        if (c.vgGrade >= 3) c.give(c.self, { power: 5000 }, 'turn');
      }),
    ],
  },
});
