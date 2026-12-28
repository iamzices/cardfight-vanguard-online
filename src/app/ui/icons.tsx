import { type ReactNode, useId } from 'react';
import type { TriggerKind } from '#engine';

/**
 * The icon set. Everything sits on a 24-unit grid, is 1em tall and, except for the triggers, takes the colour of
 * the text around it. Controls are drawn with one heavy line; signs that are printed on cards look like those.
 */
export interface IconProps {
  /** Read out by screen readers. Leave it out when the text beside the icon already says it. */
  title?: string;
  className?: string;
}

function Svg({ title, className, children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      className={className}
      role="img"
      aria-label={title}
      aria-hidden={!title}
    >
      {children}
    </svg>
  );
}

/** A drawing made of heavy lines with sharp ends and corners. */
const Line = ({ d, w = 2.4 }: { d: string; w?: number }) => (
  <path d={d} fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="square" />
);
/** A solid shape, a little larger than its outline, so that it is as heavy as the lines. */
const Solid = ({ d, soft = 1 }: { d: string; soft?: number }) => (
  <path d={d} fill="currentColor" fillRule="evenodd" stroke="currentColor" strokeWidth={soft} />
);
/** A small diamond, as on the circles of the table. */
const Dot = ({ x, y, r = 2 }: { x: number; y: number; r?: number }) => (
  <path d={`M${x} ${y - r}l${r} ${r}-${r} ${r}-${r}-${r}z`} fill="currentColor" />
);

const icon = (children: ReactNode) => (props: IconProps) => <Svg {...props}>{children}</Svg>;
const lines = (...d: string[]) => icon(<Line d={d.join('')} />);

/* Controls */

export const BackIcon = lines('M14.8 5 7.8 12l7 7');
export const ForwardIcon = lines('M9.2 5l7 7-7 7');
export const CloseIcon = lines('M5.8 5.8l12.4 12.4M18.2 5.8 5.8 18.2');
export const CheckIcon = lines('M4.6 12.8l5 5L19.6 6.8');
export const SearchIcon = lines('M4.2 10.6a6.4 6.4 0 1 0 12.8 0 6.4 6.4 0 0 0-12.8 0M15.4 15.4l4.6 4.6');
export const FilterIcon = lines(
  'M4 7.4h7M20 7.4h-.4M15.4 4.2l3.2 3.2-3.2 3.2-3.2-3.2z',
  'M4 16.6h.4M13 16.6h7M8.6 13.4l3.2 3.2-3.2 3.2-3.2-3.2z',
);
export const PlusIcon = lines('M12 4.6v14.8M4.6 12h14.8');
export const MinusIcon = lines('M4.6 12h14.8');
export const UndoIcon = lines('M8.6 4.4 4.2 8.8l4.4 4.4M5.2 8.8h11.6l3 3v4.8l-3 3H9');
export const TrashIcon = lines('M4 6.8h16M9 6.4V3.6h6v2.8', 'M6 7.2l1 12.8h10l1-12.8');
export const PencilIcon = lines('M4.4 19.6l.8-4.6L16.8 3.4l3.8 3.8L9 18.8zM13.4 7.2l3.4 3.4');
export const CopyIcon = lines('M12 8.8h8.2v8.4l-3 3H9v-8.4z', 'M15 4.4V3.8H6.8l-3 3V15h.6');
export const ShareIcon = lines('M12 14.6V5M7.6 8.2 12 3.8l4.4 4.4', 'M4.6 13.4V20h14.8v-6.6');
/** The mark of GitHub, as GitHub draws it. */
export const GitHubIcon = icon(
  <path
    d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"
    fill="currentColor"
    transform="translate(1 1) scale(1.375)"
  />,
);
export const MenuIcon = lines('M4 6.6h16M4 12h16M4 17.4h16');
export const SettingsIcon = icon(
  <Solid d="M9.91 5L9.97 2.4h4.06L14.09 5l1.38.58 1.88-1.8 2.87 2.87-1.8 1.88L19 9.91l2.6.06v4.06l-2.6.06-.58 1.38 1.8 1.88-2.87 2.87-1.88-1.8-1.38.58-.06 2.6H9.97L9.91 19l-1.38-.58-1.88 1.8-2.87-2.87 1.8-1.88L5 14.09l-2.6-.06V9.97L5 9.91l.58-1.38-1.8-1.88 2.87-2.87 1.88 1.8zM12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8z" />,
);
const SPEAKER = 'M3.6 9.6v4.8h3.6l4.8 4V5.6l-4.8 4z';
export const SoundIcon = icon(
  <>
    <Solid d={SPEAKER} soft={2} />
    <Line d="M15.8 9.2a4 4 0 0 1 0 5.6M18.6 6.2a8.2 8.2 0 0 1 0 11.6" />
  </>,
);
export const MuteIcon = icon(
  <>
    <Solid d={SPEAKER} soft={2} />
    <Line d="M16.2 9.6l4.8 4.8M21 9.6l-4.8 4.8" />
  </>,
);
export const InfoIcon = icon(
  <>
    <Line d="M3.4 12a8.6 8.6 0 1 0 17.2 0 8.6 8.6 0 0 0-17.2 0M12 11.4v4.8" />
    <Dot x={12} y={7.7} />
  </>,
);
/** A light bulb: this is what somebody with experience would do. */
export const IdeaIcon = lines(
  'M9.2 16.4c0-1.8-.7-2.7-1.7-3.8a6.3 6.3 0 1 1 9 0c-1 1.1-1.7 2-1.7 3.8z',
  'M9.6 19.4h4.8M10.8 22h2.4',
);
export const WarningIcon = icon(
  <>
    <Line d="M12 3.8 21 19.4H3zM12 9.8v4" />
    <Dot x={12} y={16.6} r={1.4} />
  </>,
);
export const CardsIcon = icon(
  <>
    <Solid d="M10.2 5.4h8.4v14.4h-8.4z" soft={2.4} />
    <Line d="M6.2 6.6 3.8 7.3l3.4 11.9" />
  </>,
);
export const BookIcon = lines('M12 6.8 8.6 4.6H3.6v13.2h5l3.4 2.2 3.4-2.2h5V4.6h-5zv12');
/** Two arrows passing each other: this can be exchanged for another. */
export const SwapIcon = lines('M4 8.2h13.4M14.8 3.8l4.4 4.4-4.4 4.4M20 16H6.6M9.2 11.6 4.8 16l4.4 4.4');
export const ShuffleIcon = lines(
  'M3.6 17.2h3.6l7.2-10.4h4.4M3.6 6.8h3.6l1.6 2.3M12.8 14.9l1.6 2.3h4.4',
  'M17 3.8l3 3-3 3M17 14.2l3 3-3 3',
);

/* Units */

/** The broad curved blade that stands for power in the rules. */
export const PowerIcon = icon(
  <Solid
    d="M2.6 3.4 9.9 2.1 17.2 13.5 14 16.7 5.7 11.7 2.2 9.8zM4.7 5 4.5 8.6 6.9 9.9 10.3 7 8.8 4.3zM21.1 10.6 22.6 12.4 19.6 15.4 22.9 19.5 20 22.3 16.3 18.7 13.4 21.7 11.5 20.1 18.1 13.6z"
    soft={0.5}
  />,
);
export const ShieldIcon = icon(
  <Solid
    d="M2.6 5.2 8.9 5 12 2.3 15.1 5 21.4 5.2C21.4 13.6 18 19.2 12 22.2 6 19.2 2.6 13.6 2.6 5.2zM5.3 7.4 6.6 9.2H17.4L18.7 7.4zM7.2 11 12 14.9 16.8 11 15.9 14.7 12 18 8.1 14.7z"
    soft={0.6}
  />,
);
export const CriticalIcon = icon(
  <Solid
    d="M12 10.6L9.7 6 12 .8 14.3 6zM13.2 11.3L16 7 21.7 6.4 18.3 11zM13.2 12.7L18.3 13 21.7 17.6 16 17zM12 13.4L14.3 18 12 23.2 9.7 18zM10.8 12.7L8 17 2.3 17.6 5.7 13zM10.8 11.3L5.7 11 2.3 6.4 8 7z"
    soft={0.5}
  />,
);
/** One check: a card turned up from the deck. */
export const DriveIcon = icon(
  <Solid
    d="M6 2h12a1.5 1.5 0 0 1 1.5 1.5v17A1.5 1.5 0 0 1 18 22H6a1.5 1.5 0 0 1-1.5-1.5v-17A1.5 1.5 0 0 1 6 2zM12 5.5 7.2 11h3v7.5h3.6V11h3z"
    soft={0}
  />,
);
/** Two arrows that cross on their way up. */
export const TwinDriveIcon = icon(
  <Solid
    d="M7.8 1.8 12.2 6.8H9.6V8.6L20 14.6V22.2H16.4V16.6L6 10.6V6.8H3.4zM16.2 1.8 20.6 6.8H18V10.6L15.6 12 12.3 10.1 14.4 8.6V6.8H11.8zM8.6 12.2 11.8 14.1 7.6 16.6V22.2H4V14.6z"
    soft={0}
  />,
);
export const BoostIcon = icon(
  <Solid
    d="M12 1.8 22.2 10 20.4 12.6 14 7.7V18.8H10V7.7L3.6 12.6 1.8 10zM8.3 11.6V22.2H5.4V15.4L3.9 16.5 2.8 14.9zM15.7 11.6V22.2H18.6V15.4L20.1 16.5 21.2 14.9z"
    soft={0}
  />,
);
export const InterceptIcon = icon(
  <Solid
    d="M2.8 5.8H6.7V15.3L15.3 9.5 13.7 7.2 22.6 6.2 20.7 14.7 19.1 12.5 3.9 22.6H2.8zM9.6 1.8H13.2V8.2L9.6 10.6z"
    soft={0}
  />,
);
/** A shield with battlements: nothing gets through. */
export const SentinelIcon = icon(
  <Solid d="M4.4 3.2h3.4v2.6h2.5V3.2h3.4v2.6h2.5V3.2h3.4v8.4c0 4.5-3 7.7-7.6 9.5-4.6-1.8-7.6-5-7.6-9.5zM10.3 9.4v6.8h3.4V9.4z" />,
);
/** The winged mask of a persona ride. */
export const PersonaIcon = icon(
  <Solid
    d="M12 .8 14.3 8 13.2 18.4 12 23.2 10.8 18.4 9.7 8zM15.2 9.4 19.6 5.2V10.8L16.3 13 19.6 14.2V18.8L16.1 16 17.6 21.8 14.3 17.2zM8.8 9.4 4.4 5.2V10.8L7.7 13 4.4 14.2V18.8L7.9 16 6.4 21.8 9.7 17.2zM21 9.8 23.2 12 21 14.2zM3 9.8 .8 12 3 14.2z"
    soft={0}
  />,
);
/** A card between two brackets, its arrow pointing the way it stands. */
const CARD =
  'M5.2 1.8H18.8A2.4 2.4 0 0 1 21.2 4.2V19.8A2.4 2.4 0 0 1 18.8 22.2H5.2A2.4 2.4 0 0 1 2.8 19.8V4.2A2.4 2.4 0 0 1 5.2 1.8zM6.9 3.5V20.5H17.1V3.5zM12 6.3 15.3 12.3H8.7z';
export const StandIcon = icon(<Solid d={CARD} soft={0} />);
/** The same card turned on its side. */
export const RestIcon = icon(
  <g transform="rotate(90 12 12)">
    <Solid d={CARD} soft={0} />
  </g>,
);

/* Zones and resources */

export const SoulIcon = icon(
  <Solid d="M12.6 1.8c.4 4.6 6.8 6.8 6.8 12.8a7.4 7.4 0 0 1-14.8 0c0-3 1.5-4.8 2.9-7 .8 1.1 1.4 1.7 2.3 2.1-.2-3 .8-5.9 2.8-7.9zM12.2 12.2c-1.3 1.4-2.2 2.3-2.2 3.9a2.2 2.2 0 0 0 4.4 0c0-1.6-1.1-2.5-2.2-3.9z" />,
);
/** A stack that has grown to its mark. */
export const GaugeIcon = icon(
  <>
    <Solid d="M4.4 15.8h15.2v4.4H4.4z" soft={1.6} />
    <Solid d="M4.4 9.8h15.2v4.2H4.4z" soft={1.6} />
    <Solid d="M4.4 3.8h8.8V8H4.4z" soft={1.6} />
  </>,
);
export const DamageIcon = icon(
  <>
    <Solid d="M6 3.8h5.8L9.8 9l2.4 3.4-2.8 3 1 4.8H6z" soft={1.8} />
    <Solid d="M15.2 3.8H18v16.4h-4.4l-.8-4 2.8-3.2L13.2 9.4z" soft={1.8} />
  </>,
);
export const DropIcon = icon(
  <>
    <g transform="rotate(-22 12 9)">
      <Solid d="M8.2 3h7.6v11.2H8.2z" soft={2} />
    </g>
    <Line d="M3.8 20.2h16.4" w={2.8} />
  </>,
);
/** A card set apart from the rest. */
export const BindIcon = icon(
  <>
    <Line d="M2.8 12a9.2 9.2 0 1 0 18.4 0 9.2 9.2 0 0 0-18.4 0" w={2.2} />
    <Solid d="M9.6 7.8h4.8v8.4H9.6z" soft={1.6} />
  </>,
);
export const OrderIcon = icon(
  <>
    <Solid d="M4.6 3.4h14.8v1.6H4.6zM4.6 19h14.8v1.6H4.6z" soft={2.4} />
    <Solid d="M6.4 7.6h11.2v8.8H6.4zM8.4 9.2v1.8h7.2V9.2zM8.4 13v1.8h4.4V13z" soft={0} />
  </>,
);
/** The letters of the three costs in their printed frames: a hexagon for counters and energy, a ring for soul. */
const HEXAGON = 'M12 .9 21.6 6.45V17.55L12 23.1 2.4 17.55V6.45zM12 3.6 4.7 7.8V16.2L12 20.4 19.3 16.2V7.8z';
export const EnergyIcon = icon(
  <Solid d={`${HEXAGON}M8.6 6.6H15.8V8.7H10.9V11H15.2V13H10.9V15.3H15.9V17.4H8.6z`} soft={0} />,
);
export const HandIcon = icon(
  <>
    <Solid d="M8.8 4h6.4v15.4H8.8z" soft={2} />
    <Solid d="M5.6 5.6 3.2 6.4l2.4 9zM18.4 5.6l2.4.8-2.4 9z" soft={1.8} />
  </>,
);
export const CounterBlastIcon = icon(
  <Solid
    d={`${HEXAGON}M15.9 9.9H13.7C13.5 8.7 12.9 8.2 12 8.2 10.7 8.2 10.2 9.3 10.2 12S10.7 15.8 12 15.8C12.9 15.8 13.5 15.3 13.7 14.1H15.9C15.7 16.6 14.3 17.8 12 17.8 9.2 17.8 7.9 15.9 7.9 12S9.2 6.2 12 6.2C14.3 6.2 15.7 7.4 15.9 9.9z`}
    soft={0}
  />,
);
export const SoulBlastIcon = icon(
  <Solid
    d="M12 1A11 11 0 1 1 12 23 11 11 0 0 1 12 1zM12 3.4A8.6 8.6 0 1 0 12 20.6 8.6 8.6 0 0 0 12 3.4zM15.6 9.5H13.4C13.3 8.5 12.9 8.1 12 8.1 11.1 8.1 10.7 8.5 10.7 9.2 10.7 10 11.3 10.3 12.9 11 15 11.9 15.9 12.7 15.9 14.5 15.9 16.6 14.5 17.8 12 17.8 9.5 17.8 8.2 16.6 8.1 14.2H10.3C10.4 15.4 10.9 15.9 12 15.9 13 15.9 13.5 15.5 13.5 14.6 13.5 13.8 13.1 13.5 11.5 12.8 9.3 11.9 8.4 11.1 8.4 9.3 8.4 7.4 9.7 6.2 12 6.2 14.3 6.2 15.5 7.3 15.6 9.5z"
    soft={0}
  />,
);

/* Triggers */

/** The stamps on the printed trigger blocks, seen from above, each in its own colour. `null` is all colours. */
const TRIGGERS: Record<TriggerKind, { sign: string; color: string | null; edge: string }> = {
  critical: {
    sign: 'M12 1L14.8 7.2 21.5 6.5 17.6 12 21.5 17.5 14.8 16.8 12 23 9.2 16.8 2.5 17.5 6.4 12 2.5 6.5 9.2 7.2z',
    color: '#ffd83a',
    edge: '#6b4c00',
  },
  draw: {
    sign: 'M2.1 2.1L14.9 2.1L14.9 11L6.4 11L6.4 13.4L14.9 13.4L14.9 21.9L2.1 21.9L2.1 19L10.8 19L10.8 16.5L2.1 16.5L2.1 7.7L10.8 7.7L10.8 5.2L2.1 5.2zM17.2 2.1L21.9 2.1L21.9 21.9L17.2 21.9z',
    color: '#ff8062',
    edge: '#6d1208',
  },
  front: {
    sign: 'M2.1 2.5L3.3 0.7L8.3 0.7L9.3 2.9L12 2.9L13 0.7L18.2 0.7L19.2 2.9L21.9 2.9L21.9 6.2L2.1 6.2zM2.1 7.7L11.8 7.7L11.8 21.9L8.3 21.9L8.3 16.1L5.8 16.1L5.8 21.9L2.1 21.9zM13.2 7.7L16.1 7.7L16.1 16.7L13.2 16.7zM18.2 7.7L21.9 7.7L21.9 21.9L13.6 21.9L14.7 18.4L18.2 18.4zM5.2 10.8L8.7 10.8L8.7 9.5L5.2 9.5zM5.2 13.9L8.7 13.9L8.7 12.6L5.2 12.6z',
    color: '#f56bb4',
    edge: '#65053f',
  },
  heal: {
    sign: 'M2.1 2.1L7.5 2.1L7.5 5L2.1 5zM2.1 7.5L7.5 7.5L7.5 10.6L2.1 10.6zM4.8 12.8L7.5 12.8L7.5 21.9L2.1 21.9L2.1 18.6L4.8 18.6zM10.4 2.1L16.1 2.1L14.5 7.9L17.4 7.9L17.4 4.8L21.9 4.8L21.9 11.2L9.1 11.2zM9.1 12.8L21.9 12.8L21.9 21.9L9.1 21.9zM13.2 18.6L17.8 18.6L17.8 15.9L13.2 15.9z',
    color: '#5fdc95',
    edge: '#08401f',
  },
  over: {
    sign: 'M4.8 1.7L7.9 1.7L7.9 3.3L11 3.3L11 5.8L7.9 5.8L7.9 7.3L11.6 7.3L11.6 9.9L8.3 9.9L8.3 12.4L11.6 12.4L11.6 15.3L8.3 15.3L8.3 18.4L21.9 18.4L21.9 21.9L2.1 21.9L2.1 18.8L5.2 18.8L5.2 9.9L2.1 9.9L2.1 7.3L4.8 7.3L4.8 5.8L2.5 5.8L2.5 3.3L4.8 3.3zM2.1 11.6L4 11.6L4 17.2L2.1 17.2zM13 2.1L21.9 2.1L21.9 9.7L18.2 9.7L18.2 5L16.3 5L16.3 9.7L13 9.7zM13 11.2L21.9 11.2L21.9 16.9L13 16.9zM16.1 14.9L18.6 14.9L18.6 13.2L16.1 13.2z',
    color: null,
    edge: '#4d0c26',
  },
};
/** A trigger's sign in its own colours, readable on light, dark and coloured grounds. */
export const TriggerIcon = ({ kind, ...props }: IconProps & { kind: TriggerKind }) => {
  // An id of its own, because a gradient that several icons share is lost when the first of them is hidden.
  const rainbow = useId();
  const { sign, color, edge } = TRIGGERS[kind];
  return (
    <Svg {...props}>
      {!color && (
        <linearGradient id={rainbow} x2="1" y2="1">
          <stop stopColor="#5aa9ff" />
          <stop offset=".3" stopColor="#7fe3b0" />
          <stop offset=".55" stopColor="#ffe66a" />
          <stop offset=".78" stopColor="#ffa257" />
          <stop offset="1" stopColor="#ff5f86" />
        </linearGradient>
      )}
      <path
        d={sign}
        fill={color ?? `url(#${rainbow})`}
        stroke={edge}
        strokeWidth={1.6}
        strokeLinejoin="round"
        paintOrder="stroke"
      />
      {kind === 'critical' && (
        <path
          d="M12 12L12 1 14.8 7.2zM12 12L21.5 6.5 17.6 12zM12 12L21.5 17.5 14.8 16.8zM12 12L12 23 9.2 16.8zM12 12L2.5 17.5 6.4 12zM12 12L2.5 6.5 9.2 7.2z"
          fill="#fff3a6"
        />
      )}
    </Svg>
  );
};
