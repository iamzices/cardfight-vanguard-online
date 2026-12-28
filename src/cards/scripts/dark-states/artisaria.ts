import { auto, defineCards, when } from '#engine/abilities.ts';
import { counterBlast } from '#engine/costs.ts';
import { bindMoons } from '../phrases.ts';

/** Artisaria "Fantôme": with her whole front row at rest, she gets another battle phase. */
export default defineCards({
  // Steam Diva, Artisaria "Fantôme"
  'DZ-BT16/004': {
    partly: true,
    abilities: [
      auto(
        when.attackEnds('VC'),
        {
          text: 3,
          if: (c) => c.units({ row: 'front' }).every((uid) => c.card(uid).rest),
          cost: [counterBlast(1), bindMoons()],
          limit: 'turn',
        },
        (c) => c.extraBattlePhase(),
      ),
    ],
  },
});
