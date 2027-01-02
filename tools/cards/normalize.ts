/** Turns one raw catalogue entry into a clean card. The sources are typed by hand, so be forgiving. */
import type { CardDef, Nation, OrderKind, TriggerKind } from '#engine/types.ts';
import { MISTAKES, orderMarks, powerOf } from './prints.ts';

export interface RawProduct {
  productId: number;
  name: string;
  imageCount?: number;
  extendedData?: { name: string; value: string }[];
}

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  nbsp: ' ',
  '#39': "'",
  rsquo: "'",
  ldquo: '"',
  rdquo: '"',
  bull: '•',
};

const decode = (s: string): string =>
  s.replace(/&(#x?[0-9a-f]+|\w+);?/gi, (all, key: string) => {
    if (ENTITIES[key]) return ENTITIES[key];
    if (/^#x/i.test(key)) return String.fromCodePoint(Number.parseInt(key.slice(2), 16));
    if (key.startsWith('#')) return String.fromCodePoint(Number.parseInt(key.slice(1), 10));
    return all;
  });

/** A card with what only these tools need to know about it. */
export interface Entry extends CardDef {
  /** The product it is filed under. */
  set: string;
  /** The catalogue's number for its picture, or where the official list has one. */
  art?: number | string;
}

/** Names that an erratum changed or that the catalogue garbles, in names and texts. */
const RENAMED: [RegExp, string][] = [
  [/\bVANGAURD\b/g, 'VANGUARD'],
  [/\bLunar New year\b/g, 'Lunar New Year'],
  [/\bWeepl Feygen\b/g, 'Weepl Fegen'],
  [/\bGalactic Hero,/g, 'Galactic B-Hero,'],
  [/"Hero"/g, '"B-Hero"'],
  [/\bHero Base "A\.E\.G\.I\.S\."/g, 'Galactic Base "A.E.G.I.S."'],
  [/\bMegacolony Battler\b[+?]?/g, 'Megacolony Battler+'],
  [/\bL(?:e|è|v®)Vre♡?S(?:oe|œ)urS\b/gi, 'LèVre♡SœurS'],
  [/\bFLMMe-Glam\b/g, 'FL∀MMe-Glam'],
  [/\bMaelstrom "Reverse"/g, 'Maelstrom "Яeverse"'],
  [/\[Fant[oô]me ?Skill\]/gi, '[Fantôme Skill]'],
  [/\bFantome\b/g, 'Fantôme'],
  [/\[Fantôme\](?!\w)/g, '<Fantôme>'],
  [/\bDraeg(?=force|Form|Dress)/g, 'Dræg'],
  [/\bAnlarcciael\b/g, 'Anlarcciæl'],
  [/\bPRISM\b/g, 'PR♥ISM'],
  [/\bPrettyDemoncoord!/g, 'Pretty♡Demoncoord!'],
  [/\bTr!plexTr!ck\b/g, 'Tr!ple×Tr!ck'],
  [/\bWonderous Melodies\b/g, 'Wondrous Melodies'],
  [/\bTrick&Treat!/g, 'Trick & Treat!'],
  [/\bSYSTEM CODE: ?X-ceed\b/g, 'SYSTEM CODE: X-ceed'],
  [/\bLyrical ShootingStarS .*Special Issue\b/g, 'Lyrical ShootingStarS ☆ Special Issue'],
];
const rename = (text: string): string =>
  RENAMED.reduce((renamed, [from, to]) => renamed.replace(from, to), text);

/** `King of Knights, Alfred (SP) - D-BT01/SP01EN` → `King of Knights, Alfred` */
export const canonicalName = (name: string): string =>
  rename(decode(name))
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    // What the catalogue adds, but not "(Current)" and "(Future)", which are printed.
    .replace(/\s*\((?!.*VC\)|Current\)|Future\))[^)]*(?:\)|$)/g, '')
    .replace(/\s+-\s+[A-Z0-9-]+\/\S+$/, '')
    .replace(/\[\/?span\]/g, '')
    .replace(/\s+(?=,)|(?<=\s)\s+/g, '')
    .trim();

/** Slips of the keyboard in single texts, and what the cards have in their place. */
const TYPOS: [RegExp, string][] = [
  // What the prints say where the catalogue has lost or garbled something
  [
    /(if you did not ride this turn, this unit gets \[Power\] \+10000\/\[Critical\] \+1)\.$/m,
    '$1 until end of turn.',
  ],
  [/\bwhen your opponent would and until end of that battle, (?=when)/, ''],
  [/(rear-guard with "Putzen Schwestern" in its card name by) 0\.$/m, '$1 (1).'],
  [
    /\[COST\]\[Counter-Blast 1\] (?=choose up to the same number of your units with "Putzen)/,
    '[COST][Counter-Blast 1], ',
  ],
  [/\bregared as\b/, 'regarded as'],
  [
    /^(\[ACT\]\(RC\):\[COST\]\[Put this unit into (?:your )?soul\], choose one of your vanguards, and it gets \[Power\] \+5000)\.$/m,
    '$1 until end of turn.',
  ],
  [
    /\(Plant tokens are grade 0\/(?:POWER |\[Power\])5000\/(?: 1 Critical|\[Critical\]1) and have boost\)/,
    '(Plant tokens are grade 0/[Power] 5000/[Critical] 1 and have boost)',
  ],
  [/^MateUnit@-("[^"]+")\(/m, '[Mate Unit] - $1 ('],
  [/""Intercept""/, '"Intercept"'],
  [/\band Counter-Charge (\d)\./, 'and [Counter-Charge $1].'],
  [/\bif you operate a Product this turn\b/, 'if you operated a Product this turn'],
  [/^AUTO2?:/m, '[AUTO]:'],
  [/\bput in into\b/, 'put it into'],
  [/\bIf you have grade 3 or greater vanguard/, 'If you have a grade 3 or greater vanguard'],
  [/\] or, choose a card from your drop\b/, '] or choose a card from your drop'],
  [/(in your order zone, )\[Shield\]( them, and their drive becomes 0)/, '$1[Stand]$2'],
  [/^\[AUTO\](?=Back Row Right \(RC\):This unit gets "Intercept")/m, '[CONT]'],
  [/`$/, ''],
  [/"B53 (?=until)/, '" '],
  [/"Boost"B128/, '"Boost"'],
  [/\\\[CONT\]/, '[CONT]'],
  [/ \[COST\]\[Sou;-Blast 2\]/, ', [COST][Soul-Blast 2]'],
  [/\bTear Dragon vanguards/, '<Tear Dragon> vanguards'],
  [/\bPOWER-(?=\d)/g, '[Power] -'],
  [/(?<!\[)\bPOWER ?(?=was|\+\d)/gi, '[Power] '],
  [/\bis place on\b/, 'is placed on'],
  [/\bthis units boosts\b/, 'this unit boosts'],
  [/\bthis cards gets\b/, 'this card gets'],
  [/\bthat battler\b/, 'that battle'],
  [/\brear-guiards\b/, 'rear-guards'],
  [/\bSHIELD(?=\+\d)/, '[Shield] '],
  [/\bhave this unit gets\b/, 'have this unit get'],
  [/\bcall this to an open\b/, 'call this card to an open'],
  [/^CONT: /, '[CONT]:'],
  [/"Hydragrum"\s+and\b/, '<Hydragrum> and'],
  [/«([^»]+)»/g, '<$1>'],
  [/(?<=opponent's cards) (?=this unit gets)/, ' are imprisoned in your Prison, '],
  [/\[(AUTO|ACT|CONT)\]:\((VC|RC|GC)\):/, '[$1]($2):'],
  [/\bplaced on by your\b/, 'placed by your'],
  [/\bgrade 3 Mermaid,/, 'grade 3 <Mermaid>,'],
  [/(?<!<)\bDinodragon from\b/g, '<Dinodragon> from'],
  [/(?<=[a-z])\.\.(?=\n|$| )/g, '.'],
  [/\bCounter Blast (?=cost\b)/g, '[Counter-Blast] '],
  [/(?<=\bcost (?:for|of) |\bG unit )Stride\b/g, '[Stride]'],
  [/\bAuto (?=abilities\b)/, '[AUTO] '],
  [/(?<=\[Counter-Blast\][^.\n]* by )(?:\[1\]|1;|1\b)/g, '(1)'],
  [/\b(shuffle the deck|at the end of that turn|abilities by \(1\))$/gm, '$1.'],

  [/\bthis unit gets \+(?=\d{4})/g, 'this unit gets [Power] +'],
  [/ "\[Counter-Blast 1\]", choose/, ' [COST][Counter-Blast 1], choose'],
  [/\s*<\s*\n\s*(?=[\w ]+>)/g, ' <'],
  [/\n(?=> )/g, ''],
  [/<Dino Dragon>/g, '<Dinodragon>'],
  [/"\[Soul-Blast 1 ("[^"]+")" (?=for this cost\b)/, '"[Soul-Blast 1 $1]" '],
  [/\bOver@ (?=trigger\b)/, '[Over] '],
];
/** Printings of one card differ in capitals and spacing; this is what makes two names "the same". */
export const nameKey = (name: string): string =>
  name
    .toLowerCase()
    .replace(/[^\p{L}\p{N}+=!?#&]+/gu, ' ')
    .trim();

/** Only real markup: `<Prayer Dragon>` is how the cards print a race, and must survive. */
const HTML_TAG = /<[/.]?(?:em|strong|b|i|u|span|a|font|sup|sub|small|h\d|img|tr|td|table|tbody)\b[^>]*>/gi;
/** Catalogue remarks about reprints that are not part of the card. */
const REMARK =
  /^(?:This card (?:name has been|name features|has received an errata|was eratta'd)|\(This card's name and card text|Errata (?:Disclaimer|exchange))/;

const ABILITY = /^(?:[^\n[\]]{0,40}[-–:]?\s*(?<!"))?(?:\[[^\]\n]{1,30}\]\s*[-–]?\s*)?\[(AUTO|ACT|CONT)\]/;

const BLAST = '(?:Counter|Soul|Energy)-Blast';
/**
 * A cost stands in one pair of brackets: `[COST][Counter-Blast 1 & Soul-Blast 1]`. The catalogue often closes them
 * after the first part, opens them again before the next, or both.
 */
const mendCost = (rest: string): string =>
  rest
    .replace(/\bCOST ?\[/g, '[COST][')
    .replace(/\[COST\]\]? (?=\[)/g, '[COST]')
    .replace(new RegExp(`\\[COST\\]\\[\\[(?=${BLAST})`, 'g'), '[COST][')
    .replace(new RegExp(`(\\[COST\\]\\[${BLAST})\\] (?=(?:one|any|two)\\b)`, 'g'), '$1 ')
    .replace(new RegExp(`(${BLAST} \\d+)\\]\\]`, 'g'), '$1]')
    .replace(new RegExp(`(?<=\\[|& )(${BLAST})\\] ?(\\d+)`, 'g'), '$1 $2')
    .replace(new RegExp(`(${BLAST} \\d+)\\]?(?: ?& ?|, (?=\\[${BLAST}))\\[?(?=${BLAST})`, 'g'), '$1 & ')
    .replace(new RegExp(`(${BLAST} \\d+)\\] ?& ?(?=[^[\\]]*(?:\\[[^\\]]*\\][^[\\]]*)*\\])`, 'g'), '$1 & ')
    .replace(/& (Rest|Stand)\]/g, '& [$1]')
    // "[COST][Soul-Blast 1] card with … name]", "[COST][Rest] this unit]"
    .replace(
      new RegExp(`(\\[COST\\]\\[[^[\\]]*${BLAST} \\d+)\\] ?(?=(?:"[^[\\]]*"|[^[\\].,!])+\\])`, 'g'),
      '$1 ',
    )
    .replace(/\[COST\](?=\[Rest\] [^[\]]+\])/g, '[COST][')
    // "[COST][Soul-Blast] up to two cards]"
    .replace(new RegExp(`(\\[COST\\]\\[${BLAST})\\] (?=up to )`, 'g'), '$1 ')
    // "[COST][Energy-Blast 3] or [Soul-Blast 1] card with … name]", "… or [Rest] two Sound Systems from …]"
    .replace(new RegExp(`(\\] or \\[${BLAST} \\d+)\\] (?=[^[\\],]+\\])`, 'g'), '$1 ')
    .replace(/\] or (?=\[Rest\] [^[\],]+\])/g, '] or [')
    .replace(new RegExp(`(\\[COST\\]\\[[^[\\]]+) or (?=\\[${BLAST} \\d+\\],)`, 'g'), '$1] or ');

const CIRCLE = /^(?:(Front|Back) Row ?)?(Center|Middle|Left|Right)? ?(VC|RC|GC)$/i;
const title = (words: string): string => words.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());

/**
 * What stands between the kind of an ability and its colon, in one spelling: the zones, how often, and what else has
 * to be so. `[AUTO] (Back Row Center RC/Drop) [1/turn]` → `[AUTO]Back Row Center (RC)/Drop[1/turn]`
 */
function heading(whole: string, kind: string, rest: string): string {
  const limit = /\[?\b(\d)\/turn\b\]?/i.exec(rest);
  const terms = rest.match(/\[?\b(?:Generation Break|Ritual) \d+\]?|\[ArmaArms\]/gi) ?? [];
  const places = [limit?.[0], ...terms]
    .reduce<string>((left, part) => left.replace(part ?? '', ''), rest)
    .replace(/[()[\]]/g, ' ')
    .split('/')
    .map((place) => place.replace(/\s+/g, ' ').trim());
  const zones = places.map((place) => {
    const [, row, side, circle] = CIRCLE.exec(place) ?? [];
    if (!circle)
      return /^(?:(?:Order|Bind|Damage|Gauge|Trigger) Zone|(?:Ride )?Deck|Hand|Drop|Soul|)$/i.test(place)
        ? title(place)
        : null;
    const where = [row && `${title(row)} Row`, side && title(side).replace('Middle', 'Center')].filter(
      Boolean,
    );
    return `${where.map((word) => `${word} `).join('')}(${circle.toUpperCase()})`;
  });
  if (zones.includes(null)) return whole;
  return `[${kind}]${zones.join('/')}${limit ? `[${limit[1]}/turn]` : ''}${terms.join('')}:`;
}

/** Every heading in a text, also those of abilities that are quoted in it. */
export const mendHeadings = (text: string): string =>
  text.replace(/\[(AUTO|ACT|CONT)\]([^:"\n]{0,60}):/g, heading);

/** The letters of a text that a source has in HTML. */
export const plain = (html: string): string =>
  decode(
    html
      .replace(/\r/g, '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/?(?:p|li|ul|div)\b[^>]*>/gi, '\n')
      .replace(HTML_TAG, ''),
  );

/** Splits printed text into one entry per ability or note and irons out the many spellings of the sources. */
export function entriesOf(printed: string): string[] {
  const text = printed
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/„Éª|ãƒ»|・/g, '•')
    .replace(/\[(AUTO|ACT|CONT):/g, '[$1]:')
    .replace(/‚ë†/g, '1')
    .replace(/‚Äê/g, '-')
    .replace(/\{(?=[VRG]C\))/g, '(')
    .replace(/< ([^<>\n]+?) >/g, '<$1>')
    .replace(/(?<=[\s(])"([^"\n]*?) "(?=[\s,.)])/g, '"$1"')
    .replace(/ /g, ' ')
    .replace(/\[(Auto|Act|Cont|Cost)\b/g, (_, w: string) => `[${w.toUpperCase()}`)
    // A quotation mark too many or too few
    .replace(/^\s*"(\[CONT\][\s\S]*)"\s*$/, '$1')
    .replace(/in its card name",/g, 'in its card name,')
    .replace(/ gets (?=\[(?:AUTO|ACT|CONT)\])/g, ' gets "')
    .replace(/\[(STAND|REST)\]/g, (_, w: string) => `[${w[0]}${w.slice(1).toLowerCase()}]`)
    .replace(/\b(AUTO|ACT|CONT)\]\s*\[\((VC|RC|GC|VC\/RC)\)\]/g, '$1]($2)')
    .replace(/\[(AUTO|ACT|CONT)\((VC|RC|GC|VC\/RC)\)\]?/g, '[$1]($2)')
    .replace(/\[(AUTO|ACT|CONT)\] \[(?=\((?:VC|RC|GC)\))/g, '[$1]')
    .replace(/^(?=(?:AUTO|ACT|CONT)\])/gm, '[')
    .replace(/\((VC)\/\((RC)\)/g, '($1/$2)')
    .replace(
      /\[(Counter|Soul|Energy)[- ](Blast|Charge)[- ]*(?:\((\d+)\)|(\d+))?\]?\s*(\d+)?\]/g,
      (_, a, b, c, d, e) => {
        const n = c ?? d ?? e;
        return `[${a}-${b}${n ? ` ${n}` : ''}]`;
      },
    )
    .replace(/\[(Power|Shield|Critical)\]\s*([+-])\s*(\d)/g, '[$1] $2$3')
    .replace(/\[?\bCOST ?(?=\[)/g, '[COST]')
    .replace(/\[COST\] ?.*/g, mendCost)
    .replace(/\[1\/turn\]/gi, '[1/turn]')
    .replace(/\b(Counter|Soul|Energy) (Blast|Charge) \((\d+)\)/g, '$1-$2 $3')
    .replace(/^\[?Regalis ?Piece\]? ?\((You may [^)\n]*)\)?\n?/gm, '[Regalis Piece] ($1)\n')
    // Some headings lack their colon.
    .replace(/(\[(?:AUTO|ACT|CONT)\]\([VRG]C\)(?:\/\([VRG]C\))?(?:\[1\/turn\])?)(?=[A-Z]|\[COST)/g, '$1:')
    .replace(/(?<=\)) ?(?=(?:Generation Break|Ritual) \d)/g, '')
    .replace(/(?<=\))(Generation Break \d+) ?/g, '[$1]')
    .replace(/[ \t\u00a0\u2000-\u200b\u3000]+/g, ' ')
    .replace(/(\[(?:AUTO|ACT|CONT)\][^:"\n]{0,30}): /g, '$1:')
    .replace(/ (?=[,.](?:\s|$))/gm, '')
    // Abilities that follow another one on the same line
    .replace(/(?<=\.) ?(?=\[(?:AUTO|ACT|CONT)\](?:\((?:VC|RC|GC)|:))/g, '\n')
    .replace(/(?<=[a-z0-9]\.) ?(?=(?:Black Wings|White Wings|Powerful) ?[(—–-])/g, '\n')
    // The name of a skill in front of its ability, and when it is active
    .replace(
      /(^ ?|")([A-Z][a-z]+(?: ?[A-Z][a-z]+| or more)?)(?: ?(\([^)\n]*\)))?(?: ?[-–—] ?|(?<=\)|Overcharge) )(?=\[(?:AUTO|ACT|CONT)\])/gm,
      (_, start: string, skill: string, when?: string) => `${start}${skill}${when ? ` ${when}` : ''} - `,
    );
  const mended = TYPOS.reduce((so, [from, to]) => so.replace(from, to), text);

  const out: string[] = [];
  for (const raw of mended.split('\n')) {
    const line = raw.trim();
    // The catalogue writes a dash where nothing is printed.
    if (!line || line === '-' || REMARK.test(line)) continue;
    const previous = out.at(-1);
    // Anything else goes on with the entry before it, unless that was reminder text.
    const starts =
      ABILITY.test(line) ||
      /^(\((?!(?:VC|RC|GC)\))|Play this|This card can be played|(?:Additional|Play) Effect|\[Glitter\]|\[Ace Unit\]|\[Regalis Piece\]|Black Wings|White Wings|Powerful ?[—–-]|Left Deity|Right Deity|Skill\d|(?:Super )?Finishing Attack:)/.test(
        line,
      );
    if (
      previous === undefined ||
      starts ||
      (/^(\[Regalis Piece\] )?\(/.test(previous) && !ABILITY.test(previous))
    )
      out.push(line);
    else out[out.length - 1] = `${previous}\n${line}`;
  }
  return out;
}

/** The usual printed power for a grade, used where the catalogue left the field empty. */
const USUAL_POWER = [6000, 8000, 10000, 13000] as const;

const num = (s: string | undefined): number => {
  const n = Number.parseInt((s ?? '').replace(/[^\d-]/g, ''), 10);
  return Number.isFinite(n) ? n : 0;
};

function triggerOf(fields: string, text: string): TriggerKind | undefined {
  if (/\+\s?100 Million/i.test(text) && /\[Over\]/i.test(text)) return 'over';
  const named = /(Critical|Draw|Front|Heal|Over)(?: Trigger)?/i.exec(fields.replace('Dront', 'Front'));
  if (named) return named[1]!.toLowerCase() as TriggerKind;
  if (/revealed as a trigger/i.test(text)) {
    if (/heal it/i.test(text)) return 'heal';
    if (/front row units get/i.test(text)) return 'front';
    if (/draw a card! Then/i.test(text)) return 'draw';
    if (/\[Critical\] ?\+1/i.test(text)) return 'critical';
  }
  if (/up to four \[Heal\]/i.test(text)) return 'heal';
  return undefined;
}

/** Marks that many cards mention. The ones that carry them print them at the start of a line. */
export const marksOf = (text: string[]): string[] =>
  ['Glitter', 'Regalis Piece', 'Ace Unit', 'Prisoner', 'Happy Toys']
    .filter((mark) =>
      new RegExp(`^\\[?${mark}\\]?\\s*(-|\\(|$)|This card is a \\[${mark}\\]`, 'im').test(text.join('\n')),
    )
    .map((mark) => mark.toLowerCase());

/**
 * `D-BT02/001EN` → `D-BT02/001`. The numbers of special printings go on after the "EN", and those of the three cards
 * that come in several versions as well: `DZ-SS05/104EN-B` → `DZ-SS05/104B`.
 */
export function numberOf(printed: string, set: string): string {
  const number = printed
    .trim()
    .replace(/^\W+/, '')
    .replace(/\s.*$/, '')
    .replace(/(?<=^DZ-SS05\/10[4-6])EN-/, '')
    .replace(/EN(?:-\w+)?$/, '')
    .replace(/^(?=PR\/)/, 'D-')
    .replace(/^D-PR-/, 'D-PR/');
  // The cards of D-SS03 are filed under the numbers of D-SS02.
  return set === 'D-SS03' ? number.replace('D-SS02/', 'D-SS03/') : number;
}

export function normalizeCard(product: RawProduct, set: string, nation: Nation | null): Entry | null {
  const ext = Object.fromEntries((product.extendedData ?? []).map((e) => [e.name, e.value]));
  if (!ext.Number) return null;
  const name = canonicalName(product.name);
  const text = entriesOf(rename(plain(ext.Description ?? '')));
  const flat = text.join('\n');
  const unit = `${ext.Unit ?? ''}`;
  const skill = `${ext['Skill Icon'] ?? ''} ${ext['Imaginary Gift'] ?? ''}`;
  const id = numberOf(ext.Number, set);
  const mistake = MISTAKES[id];
  const grade = mistake?.grade ?? num(ext.Grade);
  // Orders are often filed as ordinary units, but only orders have no power, no critical and a "play" text.
  const looksLikeOrder =
    mistake?.kind !== 'unit' &&
    num(ext.Power) === 0 &&
    num(ext.Critical) === 0 &&
    !/trigger|token|marker|crest|creast/i.test(`${unit}${ext.Trigger ?? ''}`) &&
    !/represents a|marker, and cannot/i.test(flat);
  const card: Entry = {
    id,
    name,
    nation,
    kind: 'unit',
    grade,
    power: num(ext.Power),
    shield: num(ext.Shield),
    critical: num(ext.Critical) || 1,
    drive: 1,
    text,
    set,
    rarity: (ext.Rarity ?? '').trim(),
    lines: [],
  };
  if (product.imageCount) card.art = product.productId;

  const tags = new Set<string>();
  if (/crest|creast/i.test(unit)) card.kind = 'crest';
  else if (
    mistake?.kind === 'order' ||
    (mistake?.kind !== 'unit' && /order/i.test(unit) && !/trigger order/i.test(unit)) ||
    looksLikeOrder
  ) {
    card.kind = 'order';
    const printed = /order/i.test(unit) ? /(normal|set|blitz)/i.exec(unit)?.[1]?.toLowerCase() : undefined;
    card.order = (mistake?.order ??
      printed ??
      (/set order is played|after playing a set order/i.test(flat) ? 'set' : 'normal')) as OrderKind;
    for (const mark of orderMarks(id)) tags.add(mark);
  }
  if (/token/i.test(unit)) card.token = true;
  for (const mark of marksOf(text)) tags.add(mark);
  if (/Regalis Piece/i.test(`${skill}${unit}`)) tags.add('regalis piece');
  if (tags.size) card.tags = [...tags];
  if (/^\[CONT\]:? ?Sentinel/im.test(flat)) card.sentinel = true;

  if (card.kind === 'unit') {
    const trigger = card.token
      ? undefined
      : (mistake?.trigger ?? triggerOf(`${ext.Trigger ?? ''} ${/trigger/i.test(unit) ? unit : ''}`, flat));
    if (trigger) card.trigger = trigger;
    // A trigger may really have 0 power, but an empty field on any other unit is a gap, and the whole column of
    // DZ-BT08 is scrambled: there the usual power of the grade is the printed one.
    if (trigger ? ext.Power === undefined : card.power === 0 || set === 'DZ-BT08')
      card.power = trigger ? 5000 : card.sentinel ? 6000 : (USUAL_POWER[grade] ?? 13_000);
    card.power = powerOf(id) ?? card.power;
    if (ext.Race && ext.Race !== 'None') card.race = ext.Race.trim();
    if (ext.Clan && !/^(none|n\/a|-)$/i.test(ext.Clan)) card.clan = ext.Clan.trim();
    // Every print has the icon of its grade, whatever else the catalogue may say.
    if (grade <= 1) card.boost = true;
    else if (grade === 2) card.intercept = true;
    else {
      if (/Triple/i.test(skill)) card.drive = 3;
      else if (/Twin/i.test(skill) || grade === 3) card.drive = 2;
      if (mistake?.persona ?? /Persona Ride/i.test(skill)) card.persona = true;
    }
    // Units for the G zone. Standard also has grade 4 units that go in the deck.
    if (/^G\b/i.test(unit)) {
      card.stride = true;
      card.drive = 3;
      card.shield = null;
    }
    // Grade 3 units have no shield, except for a few that are made to guard.
    const guards =
      /^\[(AUTO|CONT|ACT)\][^:\n]{0,20}\(GC\)|this unit is (put|placed) on (\(RC\) or put on )?\(GC\)/im.test(
        flat,
      );
    if (card.shield === 0 && !card.sentinel && grade >= 3 && !guards) card.shield = null;
    if (mistake?.shield !== undefined) card.shield = mistake.shield;
  } else {
    card.power = 0;
    card.shield = null;
    card.critical = 0;
  }
  return card;
}
