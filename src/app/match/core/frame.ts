/**
 * What depends on the size of the screen alone: how large the cards are, and where everything on the table and around it
 * goes.
 *
 * Lengths are CSS pixels. A place is given by its centre, because cards turn and grow around it.
 */
import { RATIO } from '../../cards/art.ts';

export interface Point {
  x: number;
  y: number;
}
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** Centre, width and turn in degrees. The height follows from the card's proportions. */
export interface Pose {
  x: number;
  y: number;
  w: number;
  r: number;
}

/** The part of the screen a match has for itself. */
export interface Size {
  width: number;
  height: number;
  /** Space kept free of a phone's notch and home bar. */
  inset?: { top: number; right: number; bottom: number; left: number };
}

/** Everything that depends on the size of the screen alone. */
export interface Frame {
  portrait: boolean;
  width: number;
  height: number;
  /** Size of a card on the field. */
  w: number;
  h: number;
  /** Size of a rested card, which lies on its side: narrow screens make it a little smaller. */
  restW: number;
  /** Distance between columns, and of the row centres from the middle of the table. */
  col: number;
  front: number;
  back: number;
  /** Middle of the table. */
  cx: number;
  cy: number;
  /** Free height between the two front rows, where guardians go. */
  band: number;
  /**
   * One player's playmat, and how far from the middle of the table it begins. A phone is hardly wider than the table.
   */
  mat: { w: number; h: number; gap: number } | null;
  /** Cards in piles, and how far their columns are from the middle. */
  pileW: number;
  piles: number[];
  /** Area for the hand, and the size of the cards in it. */
  hand: Rect;
  handW: number;
  foeHand: Rect;
  foeHandW: number;
  /** Panel with the current question and its buttons. In landscape it grows upwards from the bottom. */
  dock: Rect;
  /** Name plates by whose they are: yours and the opponent's. */
  plates: { mine: Rect; foe: Rect };
  /** The line between the two halves, where the phases are shown. */
  rail: Rect;
  /** Free area for large cards and lists. */
  stage: Rect;
  /** Beside the table, where a card can be read without covering anything. Only on wide screens. */
  reader: Rect | null;
  /** Rows for what lasts for a player as a whole. Beside a small name plate it is only counted. */
  lasting: { mine: Rect; foe: Rect } | null;
}

/** There are two columns of piles on each side, which is enough for every zone. */
export const hasAllZones = ({ piles }: Frame): boolean => piles.length === 2;
/** On low screens the name plates only have room for a picture. */
export const hasNames = ({ plates }: Frame): boolean => plates.mine.w > 60;
const NO_INSET = { top: 0, right: 0, bottom: 0, left: 0 };
export const clamp = (n: number, low: number, high: number): number => Math.min(high, Math.max(low, n));
export const even = (n: number): number => Math.round(n / 2) * 2;
/** Card heights are whole and even, so that nothing at rest sits on half a pixel. */
export const heightOf = (w: number): number => even(w * RATIO);

// Heights as shares of a field card's height.
const ROW_GAP = 0.06;
const BAND = 0.5;
const FOE_HAND = 0.36;
const HAND_GAP = 0.1;
export const HAND_LIFT = 0.1;
/** Everything above the hand, and the hand itself. */
const FIELD = FOE_HAND + 0.05 + 4 + 2 * ROW_GAP + BAND + HAND_GAP;
const HAND = 1 + HAND_LIFT;
/** Hand cards never get smaller than this, because their numbers have to be read. */
const HAND_LEAST = 84;
/** Columns are as wide as a card on its side. A phone has less room, so there it shrinks a little. */
const COL_GAP = 0.05;
const REST_ON_PHONE = 0.88;
const PILE = 0.48;
const PILE_GAP = 0.12;

/** How far a playmat reaches beyond what lies on it. */
const MAT_EDGE = 12;
const LASTING_H = 46;
/** Narrower than this, a card and its text are no pleasure to read. */
const READER_LEAST = 200;
export const TOP_BAR = 44;
/** Narrowest strip beside the columns in portrait that still holds a pile. */
const STRIP = 46;

/** Half the width of the columns with two rows of piles on each side. */
const halfField = (h: number): number => 1.5 * (1 + COL_GAP) * h + 6 + 2 * (PILE + PILE_GAP) * h;

/** The largest area between these edges that has the middle of the table in its own middle. */
function stageArea(left: number, right: number, cx: number, top: number, bottom: number): Rect {
  const half = Math.min(cx - left, right - cx);
  return {
    x: Math.round(cx - half),
    y: Math.round(top),
    w: Math.round(2 * half),
    h: Math.round(bottom - top),
  };
}

function landscape({ width, height, inset = NO_INSET }: Size): Frame | null {
  const H = height - inset.top - inset.bottom;
  const shared = (H - 8) / (FIELD + HAND);
  // On a phone held sideways the field gives way, so that the hand can keep its size.
  const low = shared < HAND_LEAST;
  const room = low ? (H - 8 - HAND_LEAST * 0.95) / FIELD : shared;
  const w = Math.floor(clamp(room, 48, 250) / RATIO / 2) * 2;
  const h = heightOf(w);
  // On very wide screens everything stays together in the middle.
  const content = Math.min(width - inset.left - inset.right, H * 2.1);
  const left = inset.left + (width - inset.left - inset.right - content) / 2;
  const margin = clamp(content * 0.012, 8, 20);
  const half = halfField(h);
  // Beside the table, which should stand in the middle of the screen, unless that makes the controls too narrow.
  const free = content / 2 - half - 2 * margin;
  const dockW = Math.round(clamp(Math.min(content * 0.24, Math.max(free, 264)), 216, 340));
  if (content < 2 * half + dockW + 3 * margin) return null;

  const right = left + content;
  const dockX = right - dockW - margin;
  const col = Math.round((1 + COL_GAP) * h + 4);
  const cx = Math.round(clamp(left + content / 2, left + margin + half, dockX - margin - half));
  const band = Math.round(BAND * h);
  const top = inset.top + 4;
  const foeBack = top + (FOE_HAND + 0.05 + 0.5) * h;
  const front = Math.round(band / 2 + h / 2);
  const back = Math.round(front + (1 + ROW_GAP) * h);
  const cy = Math.round(foeBack + back);
  const pileW = even(PILE * h);
  const first = 1.5 * col + PILE_GAP * h + pileW / 2;
  const handTop = cy + back + h / 2 + HAND_GAP * h;
  // Low screens have no room for names.
  const small = h < 90;
  const plateH = small ? 36 : 48;
  const plateW = small ? 44 : Math.round(clamp(cx - half - left, Math.min(content * 0.18, 236), 236));
  const bottom = height - inset.bottom;
  // A small plate has the number of cards sticking out of it.
  const handLeft = left + margin + plateW + (small ? 24 : 8);
  const plates = {
    mine: { x: left + margin, y: bottom - margin - plateH, w: plateW, h: plateH },
    foe: { x: left + margin, y: inset.top + margin, w: plateW, h: plateH },
  };
  const beside = Math.round(cx - half - left - 2 * margin - MAT_EDGE);
  const beneath = plates.foe.y + plateH + 8;
  const above = plates.mine.y - 8;
  // Next to each player's plate if there is room, otherwise in the free column over the controls.
  const spacious = beside >= READER_LEAST;
  const side = {
    x: spacious ? left + margin : dockX,
    w: spacious ? Math.min(beside, 360) : dockW,
    h: LASTING_H,
  };
  const lasting = spacious
    ? { foe: { ...side, y: beneath }, mine: { ...side, y: above - LASTING_H } }
    : { foe: { ...side, y: inset.top + 68 }, mine: { ...side, y: inset.top + 76 + LASTING_H } };
  const row = small ? 0 : LASTING_H + 8;
  return {
    portrait: false,
    width,
    height,
    w,
    h,
    restW: w,
    col,
    front,
    back,
    cx,
    cy,
    band,
    mat: {
      w: Math.round(2 * (half + MAT_EDGE)),
      h: Math.round(back + h / 2 + HAND_GAP * h * 0.6 - 14),
      gap: 14,
    },
    pileW,
    piles: [first, first + pileW + PILE_GAP * h].map(Math.round),
    hand: { x: handLeft, y: handTop, w: dockX - margin - handLeft, h: bottom - handTop },
    handW: low ? even(HAND_LEAST / RATIO) : w,
    foeHand: { x: cx - 1.5 * col, y: inset.top, w: 3 * col, h: FOE_HAND * h },
    foeHandW: even(w * 0.66),
    dock: { x: dockX, y: inset.top + 60, w: dockW, h: bottom - margin - inset.top - 60 },
    plates,
    rail: { x: Math.round(cx - 1.5 * col), y: cy - 9, w: 3 * col, h: 18 },
    stage: stageArea(left + margin, dockX - margin, cx, inset.top + 16, handTop - 8),
    lasting: small ? null : lasting,
    reader: spacious ? { ...side, y: beneath + row, h: above - beneath - 2 * row } : null,
  };
}

function portrait({ width, height, inset = NO_INSET }: Size, tall: boolean): Frame {
  const H = height - inset.top - inset.bottom;
  const W = width - inset.left - inset.right;
  const handH = clamp(H * 0.148, 86, 150);
  const handArea = handH + 16;
  const dockSmall = 60;
  const dockTall = 148;
  const rows = H - TOP_BAR - dockSmall - handArea - 14;
  const least = 4 + 2 * ROW_GAP + 0.42;
  const byHeight = rows / least;
  const byWidth = ((W - 2 * STRIP) / 3 - 4) / (REST_ON_PHONE + COL_GAP);
  const w = Math.floor(Math.min(byHeight, byWidth) / RATIO / 2) * 2;
  const h = heightOf(w);
  const col = Math.round((REST_ON_PHONE + COL_GAP) * h + 4);
  const spare = Math.max(0, rows - least * h);
  const band = Math.round(0.42 * h + Math.min(spare * 0.6, 0.6 * h));
  const front = Math.round(band / 2 + h / 2);
  const back = Math.round(front + (1 + ROW_GAP) * h);
  const top = inset.top + TOP_BAR + 6;
  // A taller panel first uses spare height; the rest pushes the table up, under the opponent's bar.
  const slack = spare - (band - 0.42 * h);
  const push = tall ? Math.max(0, dockTall - dockSmall - slack) : 0;
  const cy = Math.round(top + slack / 2 + back + h / 2 - push - (tall ? slack / 2 : 0));
  const strip = (W - 3 * col) / 2;
  const two = strip > 2 * (PILE + 0.09) * h;
  const pileW = even(two ? PILE * h : Math.min(strip - 8, ((2 + ROW_GAP) * h - 10) / 3 / RATIO));
  const cx = Math.round(inset.left + W / 2);
  const first = two ? 1.5 * col + 0.09 * h + pileW / 2 : 1.5 * col + strip / 2;
  const bottom = height - inset.bottom;
  const handTop = Math.round(bottom - handArea);
  const dockH = tall ? dockTall + Math.max(0, Math.min(slack - (dockTall - dockSmall), 20)) : dockSmall;
  const dockW = Math.min(W - 12, 600);
  const dock = { x: Math.round(cx - dockW / 2), y: Math.round(handTop - dockH - 2), w: dockW, h: dockH };
  return {
    portrait: true,
    width,
    height,
    w,
    h,
    restW: even(w * REST_ON_PHONE),
    col,
    front,
    back,
    cx,
    cy,
    band,
    mat: null,
    pileW,
    piles: two ? [first, first + pileW + 0.09 * h].map(Math.round) : [Math.round(first)],
    hand: { x: inset.left + 6, y: handTop, w: W - 12, h: handArea },
    handW: even(handH / RATIO),
    foeHand: { x: inset.left + 112, y: inset.top + 6, w: Math.min(72, W * 0.14), h: TOP_BAR - 12 },
    foeHandW: 20,
    dock,
    plates: {
      mine: { x: inset.left + 8, y: handTop - 2, w: 96, h: 20 },
      foe: { x: inset.left, y: inset.top, w: W, h: TOP_BAR },
    },
    rail: { x: Math.round(cx - 1.5 * col), y: cy - 9, w: 3 * col, h: 18 },
    stage: stageArea(inset.left + 8, inset.left + W - 8, cx, inset.top + TOP_BAR + 10, dock.y - 10),
    reader: null,
    lasting: null,
  };
}

/** The table lies crosswise if there is room for it, and upright otherwise. */
export const frameFor = (size: Size, tall = false): Frame => landscape(size) ?? portrait(size, tall);
