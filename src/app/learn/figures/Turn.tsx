import { useState } from 'react';
import { Button } from '../../ui/Button.tsx';
import { Choice } from '../../ui/Choice.tsx';
import { ForwardIcon } from '../../ui/icons.tsx';
import { YOURS } from './cast.ts';
import shared from './figures.module.css';
import { MiniTable, type Piece } from './MiniTable.tsx';

interface Step {
  title: string;
  text: string;
  pieces: Piece[];
}

/** Cards that stay where they are all turn. */
const STILL: Piece[] = [
  { key: 'damage1', card: YOURS.draw, at: 'damage1' },
  { key: 'damage2', card: YOURS.grade1, at: 'damage2' },
  { key: 'soul', card: YOURS.grade1, at: 'soul' },
  { key: 'deck', card: YOURS.grade3, at: 'deck', down: true },
];
const HAND: Piece[] = [
  { key: 'attacker', card: YOURS.attacker, at: 'hand1' },
  { key: 'booster', card: YOURS.booster, at: 'hand2' },
  { key: 'heal', card: YOURS.heal, at: 'hand3' },
  { key: 'discard', card: YOURS.critical, at: 'hand4' },
];
const drawn = (at: Piece['at'], extra: Partial<Piece> = {}): Piece => ({
  key: 'drawn',
  card: YOURS.second,
  at,
  ...extra,
});
const before: Piece[] = [
  ...STILL,
  { key: 'old', card: YOURS.grade2, at: 'V' },
  { key: 'front', card: YOURS.grade2, at: 'FL' },
  { key: 'back', card: YOURS.grade1, at: 'BL' },
  { key: 'new', card: YOURS.grade3, at: 'ride' },
];
const after = (rest: boolean): Piece[] => [
  ...STILL,
  { key: 'old', card: YOURS.grade2, at: 'soul' },
  { key: 'front', card: YOURS.grade2, at: 'FL', rest },
  { key: 'back', card: YOURS.grade1, at: 'BL', rest },
  { key: 'new', card: YOURS.grade3, at: 'V', rest },
];
const called = (rest: boolean): Piece[] => [
  ...after(rest),
  { key: 'attacker', card: YOURS.attacker, at: 'FR', rest },
  { key: 'booster', card: YOURS.booster, at: 'BR', rest },
  drawn('BC', { rest }),
  { key: 'heal', card: YOURS.heal, at: 'hand3' },
  { key: 'discard', card: YOURS.critical, at: 'drop' },
];

/** A whole turn: the one in which the vanguard reaches grade 3. */
const STEPS: Step[] = [
  {
    title: 'Stand',
    text: 'Your units stand up.',
    pieces: [...before, ...HAND, drawn('deck', { down: true })],
  },
  { title: 'Draw', text: 'Draw a card.', pieces: [...before, ...HAND, drawn('hand5', { lit: true })] },
  {
    title: 'Ride',
    text: 'Discard a card, then ride the next grade. Once a turn.',
    pieces: [
      ...after(false).map((p) => (p.key === 'new' ? { ...p, lit: true } : p)),
      ...HAND.map((p) => (p.key === 'discard' ? { ...p, at: 'drop' as const } : p)),
      drawn('hand5'),
    ],
  },
  {
    title: 'Main',
    text: 'Call units up to your vanguard’s grade, play one order, use abilities.',
    pieces: called(false),
  },
  {
    title: 'Battle',
    text: 'The front row attacks. A unit behind it can boost. There is no battle in the very first turn.',
    pieces: called(true),
  },
  { title: 'End', text: '“Until end of turn” is over.', pieces: called(true) },
];

const PHASES = STEPS.map(({ title }, i) => ({ value: i, label: title }));

/** One turn, step by step, with the cards moving as they would on the table. */
export function Turn() {
  const [at, setAt] = useState(0);
  const step = STEPS[at]!;
  return (
    <div className={shared.figure}>
      <Choice label="Phase" options={PHASES} value={at} onChange={setAt} />
      <MiniTable nation="keter-sanctuary" pieces={step.pieces} label={`${step.title} phase`} />
      <div className={shared.controls}>
        <Button look="primary" onClick={() => setAt((at + 1) % STEPS.length)}>
          Next <ForwardIcon />
        </Button>
        <p className={shared.say} role="status">
          {step.text}
        </p>
      </div>
    </div>
  );
}
