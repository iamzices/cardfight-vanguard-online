import { act, auto, cont, defineCards, play, when } from '#engine/abilities.ts';
import { counterBlast, discard, soulBlast } from '#engine/costs.ts';
import type { Ctx } from '#engine/ctx.ts';
import type { Filter } from '#engine/filter.ts';
import type { Flow } from '#engine/questions.ts';
import { attacking, byRevolDress, duringMy, otherName, rodeUponBy, searchDeckOr } from '../phrases.ts';
import { sinkRear, takeOrCall } from './common.ts';

const YOUTHBERK: Filter = { has: 'Youthberk' };
const YOUTH: Filter = { has: 'Youth' };
const FORM: Filter = { has: 'RevolForm' };
/** Cards that print the [RevolDress] ability. */
const REVOL_DRESS: Filter = { tag: 'revoldress' };

const GUST = 'Youthberk "RevolForm: Gust"';
const TEMPEST = 'Youthberk "RevolForm: Tempest"';
const ZEST = 'Youthberk "RevolForm: Zest"';

// ── The change of form ───────────────────────────────────────────────────────────────────────────

const formed = () => when.placed('VC', byRevolDress);
/** The same, seen from a rear-guard. */
const vanguardForms = () => when.event('placed', 'RC', byRevolDress);

/** "Ride it as [Stand], and it gets drive -2 until end of turn." */
function takeForm(c: Ctx, form: number): void {
  c.ride(form);
  c.give(form, { drive: -2 }, 'turn');
}

const PROMPT_FORM = 'Choose a RevolForm to ride';

/** "At the end of the battle this unit attacked, choose up to one card with "RevolForm" … from your hand". */
const revolDress = (text: number) =>
  auto(when.attackEnds('VC'), { if: (c) => c.hand(FORM).length > 0, text }, function* (c) {
    const form = yield* c.chooseOne(c.hand(FORM), {
      upTo: true,
      intent: 'gain',
      verb: 'Ride',
      prompt: PROMPT_FORM,
    });
    if (form !== null) takeForm(c, form);
  });

/** "At the end of your turn, choose a card with the [RevolDress] ability from your soul, and ride it as [Rest]." */
const revert = () =>
  auto(when.turnEnds('VC'), function* (c) {
    const prompt = 'Choose the Youthberk to change back into';
    const card = yield* c.chooseOne(c.soul(REVOL_DRESS), { intent: 'gain', verb: 'Ride', prompt });
    if (card !== null) c.ride(card, { rest: true });
  });

/** "Increase or decrease its drive to 1 until end of turn." */
const setDriveTo1 = (c: Ctx): void => c.give(c.vg, { drive: 1 - c.drive(c.vg) }, 'turn');

/** "If your soul has three or more cards with "RevolForm" in their different card names, [COST]…, and draw a card." */
function* tradeForCard(c: Ctx): Flow {
  const others = { where: (u: number) => !c.is(u, FORM) };
  if (c.distinct(c.soul(FORM), 'name') >= 3 && (yield* c.mayPay([soulBlast(1, others)]))) c.draw();
}

/** Youthberk: attack, change into a RevolForm, attack again. */
export default defineCards({
  // Youthberk "Skyfall Arms"
  'D-BT06/010': [
    revolDress(1),
    act('VC', { cost: [discard(1)], limit: 'turn' }, (c) =>
      takeOrCall(c, { look: 3, take: FORM, call: { maxGrade: 2 }, others: 'bottom' }),
    ),
  ],
  // Departure Towards the Dawn
  'D-BT06/051': [
    play({ cost: [counterBlast(1)] }, (c) =>
      takeOrCall(c, { look: 5, take: FORM, call: { maxGrade: 2 }, others: 'shuffle' }),
    ),
  ],
  // Youthberk "RevolForm: Tempest"
  'D-BT07/011': [
    auto(formed(), function* (c) {
      c.give(c.allUnits({ row: 'front' }), { power: 5000 }, 'turn');
      if (!(yield* c.mayPay([counterBlast(1)]))) return;
      const shown = c.reveal(c.top(2));
      const grades = shown.map((u) => c.grade(u));
      yield* sinkRear(c, grades.length ? c.oppRears({ grade: grades }) : []);
      c.toHand(shown);
    }),
    revert(),
  ],
  // Youthberk "RevolForm: Full Blast"
  'D-BT13/012': [
    auto(formed(), { cost: [counterBlast(1)] }, function* (c) {
      const [zest, gust, tempest] = [ZEST, GUST, TEMPEST].map((name) => c.soul({ name }).length > 0);
      if (zest) c.give(c.self, { critical: 1 }, 'turn');
      if (gust) c.give(c.self, { drive: 1 }, 'turn');
      if (tempest) yield* sinkRear(c);
      if (zest && gust && tempest) c.give(c.allUnits({ row: 'front' }), { power: 15_000 }, 'turn');
    }),
    revert(),
  ],
  // Witch of Extinguishment, Fergosa
  'D-BT13/030': [
    auto(when.placed('RC'), { if: (c) => c.vgIs(YOUTH), cost: [soulBlast(1)] }, function* (c) {
      yield* searchDeckOr(c, ['drop'], FORM, 'soul');
      yield* tradeForCard(c);
    }),
    // "If you have a … Youth" covers its own sentence only (11.2.2).
    auto(when.placed('RC'), { text: 1, if: (c) => !c.vgIs(YOUTH) }, tradeForCard),
    auto(vanguardForms(), (c) => c.give(c.self, { power: 5000 }, 'turn')),
  ],
  // Youthberk "Protofall Arms"
  'D-TD03/001': [
    // Only for a card that rides on it, so not when this card is the one that rides.
    cont('VC', (c) => c.vg === c.self && c.alsoNamed(c.self, 'Youthberk "Skyfall Arms"')),
    revolDress(2),
    cont('RC', (c) => {
      if (c.vgGrade >= 3 && c.placedThisTurn(c.vg)) c.give(c.self, { power: 5000 });
    }),
  ],
  // Determined to Break Away, Youth
  'D-TD03/003': [
    cont('VC/RC', (c) => {
      if (attacking(c)) c.give(c.self, { power: 2000 });
    }),
    auto(rodeUponBy({ name: 'Knight of Ardent Light, Youth' }), { cost: [soulBlast(1)] }, (c) =>
      takeOrCall(c, {
        look: 3,
        take: YOUTHBERK,
        call: { unit: true, maxGrade: 2 },
        others: 'bottom',
      }),
    ),
  ],
  // Youthberk "Skyfall Arms: Rebuild"
  'DZ-BT08/010': [
    auto(
      when.attackEnds('VC'),
      { if: (c) => c.hand(FORM).length > 0 || (c.drop(FORM).length > 0 && counterBlast(1).can(c)) },
      function* (c) {
        const fromDrop = c.drop(FORM).length > 0 && counterBlast(1).can(c);
        const [pick] =
          c.hand(FORM).length && fromDrop
            ? yield* c.option('Ride a RevolForm', ['From your hand', 'From your drop, for Counter-Blast 1'])
            : [fromDrop ? 1 : 0];
        if (pick === 1 && !(yield* c.mayPay([counterBlast(1)]))) return;
        const forms = pick === 1 ? c.drop(FORM) : c.hand(FORM);
        const form = yield* c.chooseOne(forms, {
          upTo: pick === 0,
          intent: 'gain',
          verb: 'Ride',
          prompt: PROMPT_FORM,
        });
        if (form !== null) takeForm(c, form);
      },
    ),
    auto(when.rodeUpon(duringMy('battle')), { cost: [discard(1)] }, setDriveTo1),
    cont('hand/soul', (c) => {
      if (c.vgIs({ ...FORM, grade: 3 }))
        c.reroute(c.vg, (_to, _by, successor) => (successor?.uid === c.self ? { to: 'bind' } : null));
    }),
  ],
  // Knight of Sworn Oath, Ednyfed
  'DZ-BT11/010': [
    auto(when.placed('RC'), { if: (c) => c.vgIs(YOUTH), cost: [counterBlast(1)] }, function* (c) {
      const call = { unit: true, maxGrade: c.vgGrade, where: otherName(c) };
      yield* takeOrCall(c, { look: 7, take: YOUTHBERK, call, open: true, others: 'shuffle' });
    }),
    auto(when.attacks('RC'), { cost: [soulBlast(1)], limit: 'turn' }, (c) => {
      const cards = c.bind(YOUTHBERK).length + (c.vgIs(YOUTHBERK) ? 1 : 0);
      c.give(c.self, { power: 5000 * cards }, 'turn');
    }),
  ],
});
