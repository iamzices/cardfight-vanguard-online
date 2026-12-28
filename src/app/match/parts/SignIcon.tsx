import type { ReactNode } from 'react';
import {
  BoostIcon,
  CardsIcon,
  CheckIcon,
  CriticalIcon,
  DamageIcon,
  DropIcon,
  type IconProps,
  InterceptIcon,
  OrderIcon,
  PersonaIcon,
  PowerIcon,
  SentinelIcon,
  ShieldIcon,
  SwapIcon,
} from '../../ui/icons.tsx';
import type { Sign } from '../modes/types.ts';
import { AbilityIcon } from './AbilityIcon.tsx';

const SIGNS: Record<Sign, (props: IconProps) => ReactNode> = {
  check: CheckIcon,
  ability: AbilityIcon,
  boost: BoostIcon,
  critical: CriticalIcon,
  damage: DamageIcon,
  drop: DropIcon,
  intercept: InterceptIcon,
  move: SwapIcon,
  order: OrderIcon,
  perfect: SentinelIcon,
  persona: PersonaIcon,
  power: PowerIcon,
  shield: ShieldIcon,
  stack: CardsIcon,
  swap: SwapIcon,
};

/** The picture for a sign, which says in a circle or on a card what would happen there. */
export function SignIcon({ sign, ...props }: IconProps & { sign: Sign }) {
  const Icon = SIGNS[sign];
  return <Icon {...props} />;
}
