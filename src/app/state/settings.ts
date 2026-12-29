import { LEVELS, type Level } from '#ai/level.ts';
import { type RoomRules, STANDARD_RULES } from '#match/protocol.ts';
import { createKept, type Fits, isFlag, isNumber, isOneOf, isRecord, isText, readFields } from './keep.ts';

export const SPEEDS = [1, 1.5, 2.5] as const;
export const TURN_ORDERS = ['random', 'first', 'second'] as const;
export type TurnOrder = (typeof TURN_ORDERS)[number];

/** What the player has set, kept in this browser. */
interface Settings {
  playerName: string;
  level: Level;
  /** Whether the player goes first or second against the computer. */
  turnOrder: TurnOrder;
  /** How many times faster than usual a match is shown. */
  speed: (typeof SPEEDS)[number];
  sound: boolean;
  /** 0 to 1. */
  volume: number;
  /** Pay costs with the suggested cards instead of asking each time. */
  autoPay: boolean;
  /** Resolve abilities that trigger together in the listed order instead of asking. */
  autoOrder: boolean;
  /** Suggest guards, and show how likely triggers are to break them. */
  guardHelp: boolean;
  /** For the next room this player opens. */
  roomRules: RoomRules;
}

const areRules: Fits<RoomRules> = (value): value is RoomRules =>
  isRecord(value) && isFlag(value.guardHelp) && isFlag(value.banList);

export const useSettings = createKept<Settings & { set: (change: Partial<Settings>) => void }>(
  'vanguard.settings',
  (set) => ({
    playerName: 'Player',
    level: 'easy',
    turnOrder: 'random',
    speed: 1,
    sound: true,
    volume: 0.6,
    autoPay: false,
    autoOrder: false,
    guardHelp: true,
    roomRules: STANDARD_RULES,
    set: (change) => set(change),
  }),
  {
    version: 2,
    read: (stored, version) => {
      const settings = readFields<Settings>(stored, {
        playerName: isText,
        level: isOneOf(LEVELS),
        turnOrder: isOneOf(TURN_ORDERS),
        speed: isOneOf(SPEEDS),
        sound: isFlag,
        volume: isNumber,
        autoPay: isFlag,
        autoOrder: isFlag,
        guardHelp: isFlag,
        roomRules: areRules,
      });
      // In version 1 this was on from the start, so only those who had turned it off have made a choice.
      if (version === 1 && settings.autoOrder) delete settings.autoOrder;
      return settings;
    },
  },
);
