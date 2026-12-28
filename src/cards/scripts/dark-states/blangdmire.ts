import { act, auto, type Cost, cont, defineCards, later, note, when } from '#engine/abilities.ts';
import { counterBlast, either, energyBlast, move, retireSelf, soulBlast } from '#engine/costs.ts';
import type { Ctx } from '#engine/ctx.ts';
import type { Filter } from '#engine/filter.ts';
import type { Query } from '#engine/query.ts';
import type { Flow } from '#engine/questions.ts';
import { isNewName, moveFrom, otherName, ownColumn, rearStood, rodeUponBy, tookPart } from '../phrases.ts';

const BLANGDMIRE: Filter = { has: 'Blangdmire' };
const BLANGDMIRE_3: Filter = { has: 'Blangdmire', minGrade: 3 };
const FATED_ONE = 'DZ-BT02/004';
/** Fated One's second ability, which Nexus can take over. */
const DIVINE_SKILL = { def: FATED_ONE, key: '2' };

/** How many face down cards are in your bind zone. */
const voidSize = (c: Query): number => c.bind({ up: false }).length;

/** "[Bind N cards from soul face down]". */
const bindFromSoul = (n: number, filter?: Filter): Cost =>
  move(n, 'soul', 'bind', filter, { faceDown: true });

/** "Your opponent chooses two of their rear-guards, and binds them face down". */
function* devourTwo(c: Ctx): Flow {
  const chosen = yield* c.choose(c.oppRears(), {
    n: 2,
    by: 'opp',
    intent: 'lose',
    verb: 'Bind',
    prompt: 'Choose two of your rear-guards to be bound face down',
  });
  c.toBind(chosen, { faceDown: true });
}

/** "[Bind two or more, up to four cards from soul face down]". */
const bindTwoToFour = moveFrom('Bind 2 to 4 cards from soul face down', (c) => c.soul(), 'bind', {
  n: 4,
  min: 2,
  faceDown: true,
  verb: 'Bind',
  prompt: 'Bind two to four cards from your soul face down; with four, your opponent loses rear-guards',
});

/** "[Put that boosted rear-guard into soul]", as long as it is still the same unit. */
const boostedIntoSoul = moveFrom(
  'Put the boosted rear-guard into soul',
  (c) => [c.on('battleEnded').uid].filter((uid) => tookPart(c, uid)),
  'soul',
);

/** Blangdmire: feed the soul to the void, erase the opponent's board and finally their vanguard's abilities. */
export default defineCards({
  // Fated One of Zero, Blangdmire
  [FATED_ONE]: [
    auto(when.attacksVanguard('VC'), { cost: [bindTwoToFour] }, function* (c) {
      if (yield* c.confirm('Draw a card?')) c.draw();
      if (c.paid.bind.length < 4) return;
      yield* devourTwo(c);
      c.give(c.self, { power: 5000 * Math.floor(voidSize(c) / 2) }, 'battle');
    }),
    // Nullifying a unit silences its whole text, abilities it was given and its Twin Drive. The abilities a
    // player was given ("you get …") stop too, but a state like Final Rush is not an ability.
    auto(
      when.guardStep('VC', (e, c) => e.uid === c.self),
      { if: (c) => voidSize(c) >= 8, may: true, limit: 'divine' },
      function* (c) {
        c.count('own divineZero', 1, 'fight');
        c.give(c.self, { critical: 1 }, 'turn');
        c.rule('opp', { noSentinels: true, noSentinelOrders: true }, 'turn');
        c.rule('opp', { nullified: true }, 'opponentTurn');
        for (const unit of yield* c.choose([c.oppVg], { intent: 'harm' })) {
          c.flag(unit, ['noCont', 'noAuto', 'noAct'], 'opponentTurn');
          c.give(unit, { drive: 1 - c.def(unit).drive }, 'opponentTurn');
        }
      },
    ),
  ],
  // Steam Raider, Zamuug
  'DZ-BT02/005': [
    auto(when.placed('RC'), { if: (c) => c.vgIs(BLANGDMIRE_3), cost: [counterBlast(1)] }, function* (c) {
      c.reveal(c.top(3));
      const kept = yield* c.dig({ look: 3, n: 3, into: 'soul', intent: 'gain', others: 'shuffle' });
      if (kept.length && (yield* c.confirm('Draw a card?'))) c.draw();
    }),
    auto(
      when.attacks('RC'),
      { if: (c) => c.vgIs(BLANGDMIRE_3) && c.critical(c.self) <= 1, cost: [energyBlast(3)] },
      (c) => c.give(c.self, { power: 5000, critical: 1 }, 'battle'),
    ),
  ],
  // Vacant Fang
  'DZ-BT02/079': [
    auto(rodeUponBy({ ...BLANGDMIRE, grade: 3 }), (c) => {
      const kept = c.reveal(c.top(3)).filter((uid) => c.grade(uid) >= 1);
      c.toSoul(kept);
      c.shuffle();
      if (kept.length >= 2) c.draw();
    }),
  ],
  // Hollow Raptor
  'DZ-BT02/083': [
    auto(rodeUponBy({ name: 'Vacant Fang' }), (c) => {
      const seen = c.reveal(c.top(3));
      const kept = seen.filter((uid) => c.grade(uid) >= 1);
      c.toSoul(kept);
      c.toBottom(seen.filter((uid) => !kept.includes(uid)));
      if (kept.length >= 2) c.draw();
    }),
  ],
  // Veidrock Dragon
  'DZ-BT04/005': {
    abilities: [
      auto(when.placedOutsideBattle(), function* (c) {
        c.soulCharge(1);
        const callable = c.soul({ maxGrade: 2, where: otherName(c) });
        if (!(yield* c.mayPay([counterBlast(1)], !callable.length))) return;
        const called = yield* c.callFrom(callable);
        if (!c.vgIs(BLANGDMIRE)) c.later('turnEnd', 'toSoul', called);
      }),
      cont('RC', (c) => {
        if (c.myTurn) c.give(c.self, { power: 10_000 * Math.floor(voidSize(c) / 4) });
      }),
    ],
    grants: { toSoul: later((c) => c.toSoul(c.targets)) },
  },
  // Steam Fighter, Urnanshe
  'DZ-BT04/048': {
    abilities: [
      auto(when.guards(), { if: (c) => c.vgIs(BLANGDMIRE_3), cost: [soulBlast(1)] }, (c) => {
        c.grant(c.self, 'vanish', 'battle');
        c.give(c.self, { shield: 10_000 }, 'battle');
      }),
    ],
    grants: {
      vanish: cont('GC', (c) =>
        c.reroute(c.self, (to) => (to === 'drop' ? { to: 'bind', up: false } : null)),
      ),
    },
  },
  // One Who Walks From Zero, Blangdmire Nexus
  'DZ-BT08/004': [
    cont('VC', (c) => {
      c.alsoNamed(c.self, 'Fated One of Zero, Blangdmire');
      const fated = c.soul({ name: 'Fated One of Zero, Blangdmire' }).length > 0;
      if (!c.myTurn || !(fated || c.soul({ name: c.name(c.self) }).length)) return;
      if (fated) c.grant(c.self, DIVINE_SKILL);
      c.give(c.rears({ row: 'front' }), { power: 5000 });
    }),
    act(
      'VC',
      {
        cost: [either([bindFromSoul(4)], [bindFromSoul(1, BLANGDMIRE_3)])],
        limit: 'turn',
      },
      function* (c) {
        yield* devourTwo(c);
        c.give(c.self, { power: 5000 * Math.floor(voidSize(c) / 2) }, 'turn');
        const [card] = yield* c.choose(c.bind({ up: false }), {
          upTo: true,
          intent: 'call',
          verb: 'Reveal',
          prompt: 'Reveal a face down card to call it, or choose nothing to draw a card',
        });
        if (card === undefined) {
          if (yield* c.confirm('Draw a card?')) c.draw();
          return;
        }
        c.reveal(card);
        // What a face down card is only counts once it has been revealed.
        if (c.def(card).grade <= 3) yield* c.call(card);
      },
    ),
  ],
  // Mythisch of Zero, Grivardhy. The first ability only matters when building a deck.
  'DZ-BT14/007': {
    abilities: [
      note(),
      note(),
      auto(
        when.phaseStarts('main', 'soul/drop', (_, c) => c.vgIs(BLANGDMIRE_3)),
        { if: (c) => c.unmoved && isNewName(c), may: true },
        function* (c) {
          c.later('turnEnd', 'toBottom', yield* c.call(c.self));
        },
      ),
      auto(
        when.phaseStarts('battle', 'RC', (_, c) => c.vgIs(BLANGDMIRE_3)),
        function* (c) {
          c.give(c.self, { power: 5000 }, 'turn');
          const unit = yield* c.choose(c.rears(), {
            intent: 'help',
            prompt: 'Choose a rear-guard that gets "Boost"',
          });
          c.flag(unit, 'boost', 'turn');
        },
      ),
      auto(
        when.vanguardAttackEnds('RC', (_, c) => c.vgIs(BLANGDMIRE_3)),
        { if: (c) => c.fight('own divineZero') > 0 && !rearStood(c, 'battle'), cost: [energyBlast(3)] },
        (c) => void c.stand(c.rears({ at: ownColumn(c) })),
      ),
    ],
    grants: { toBottom: later((c) => c.toBottom(c.targets)) },
  },
  // Steam Fighter, Daduusha
  'DZ-BT14/054': [
    auto(
      when.boostEnds((e, c) => e.uid !== c.vg),
      { if: (c) => c.vgIs(BLANGDMIRE_3), cost: [boostedIntoSoul, retireSelf()] },
      (c) => void c.draw(),
    ),
  ],
  // Steam Artist, Arwyum
  'DZ-BT02/050': {
    abilities: [
      auto(when.placed('RC'), function* (c) {
        if (!c.vgIs(BLANGDMIRE_3)) return void c.soulCharge(1);
        const look = c.top(2);
        const chosen = yield* c.choose(look, { n: 2, upTo: true, intent: 'gain', verb: 'To soul' });
        c.toSoul(chosen);
        if (chosen.length < 2) c.shuffle();
      }),
      auto(
        when.turnEnds('RC'),
        {
          // Each of Blangdmire's Divine Skills makes his [Critical] greater.
          if: (c) => c.is(c.self, { row: 'back' }) && c.vgIs(BLANGDMIRE) && c.turn('divine') > 0,
          cost: [retireSelf()],
        },
        (c) => {
          c.draw();
          const others = c.past(
            'retired',
            (e, { card }) => e.side === c.me && e.uid !== c.self && card?.name === c.name(c.self),
          );
          if (!others.length) c.gain('hesitate', 'opponentTurn');
        },
      ),
    ],
    grants: {
      // The opponent is to have this ability, but his Divine Skill has just nullified all of theirs.
      hesitate: auto(
        when.event('phase', 'RC', (e, c) => e.phase === 'ride' && e.side === c.opp),
        { text: 2 },
        function* (c) {
          const cards = yield* c.discard(1, { upTo: true, by: 'opp' });
          if (!cards.length) c.rule('opp', { rideOnly: [{ has: [] }], noStride: true }, 'turn');
        },
      ),
    },
  },
});
