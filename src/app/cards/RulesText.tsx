import { Fragment, type ReactNode } from 'react';
import { isAbility, QUOTED_ABILITY } from '#engine/text.ts';
import type { TriggerKind } from '#engine/types.ts';
import { classes } from '../ui/classes.ts';
import {
  CriticalIcon,
  type IconProps,
  PowerIcon,
  RestIcon,
  ShieldIcon,
  StandIcon,
  TriggerIcon,
} from '../ui/icons.tsx';
import styles from './RulesText.module.css';
import {
  AbilityLabel,
  type AbilityType,
  CIRCLE_NAMES,
  type CircleLetter,
  CircleSign,
  CostSign,
  GenerationBreak,
  type Resource,
  ResourceSign,
  TurnLimit,
} from './symbols.tsx';

export interface RulesTextProps {
  /** A card's `text`, or one entry of it. */
  text: string | string[];
  /** Emphasises the nth ability, counting from 1 and leaving out notes and reminders. */
  highlight?: number;
  /** Abilities, counted the same way, that cannot be used again this turn. */
  used?: readonly number[];
  /** Makes every symbol a button that hands over the word it stands for, such as "Counter-Blast". */
  onTerm?: (term: string) => void;
}
type OnTerm = RulesTextProps['onTerm'];

/** Rules as they are printed, with the game's symbols in place of its bracketed words. */
export function RulesText({ text, highlight, used, onTerm }: RulesTextProps) {
  let count = 0;
  const entries = typeof text === 'string' ? [text] : text;
  return entries.map((entry, i) => {
    const ability = isAbility(entry) ? ++count : 0;
    const look = highlight !== undefined && (ability === highlight ? styles.lit : styles.dim);
    const [first = '', ...choices] = entry.split('\n').filter((line) => line.trim());
    return (
      // Printed entries never change or move, so their place is their identity.
      // biome-ignore lint/suspicious/noArrayIndexKey: see above
      <div key={i} className={classes(styles.entry, look)} data-used={used?.includes(ability) || undefined}>
        {ruling(first, onTerm)}
        {choices.length > 0 && (
          <ul className={styles.choices}>
            {choices.map((line) => (
              <li key={line}>{ruling(line.replace(/^[\s•-]+/, ''), onTerm)}</li>
            ))}
          </ul>
        )}
      </div>
    );
  });
}

/** Pieces of a fixed text, whose places never change. */
// biome-ignore lint/suspicious/noArrayIndexKey: see above
const list = (items: ReactNode[]): ReactNode => items.map((item, i) => <Fragment key={i}>{item}</Fragment>);

/** Abilities quoted in order to give them to something, and reminders in brackets. */
const ASIDES = new RegExp(
  `(${[
    QUOTED_ABILITY,
    /"(?:Boost|Intercept|Twin ?Drive|Triple ?Drive)"/,
    /\((?=[A-Z][a-z' ]+ )(?:[^()]|\([^()]*\)){22,}\)/,
  ]
    .map((part) => part.source)
    .join('|')})`,
);
/** One paragraph, from its larger parts to its smaller ones: asides, costs, and the symbols in each. */
function ruling(source: string, onTerm: OnTerm): ReactNode {
  const out: ReactNode[] = [];
  source.split(ASIDES).forEach((part, i) => {
    const inner = lines(costs(part, onTerm));
    // Every second part is an aside.
    if (i % 2 === 0) out.push(inner);
    else if (part.startsWith('(')) out.push(<i className={styles.note}>{inner}</i>);
    else out.push(<span className={styles.quoted}>{inner}</span>);
  });
  return list(out);
}

interface Piece {
  /** Words are a string. Everything else is a symbol. */
  content: ReactNode;
  /** Belongs to a cost, which is underlined from one bracket to the other. */
  paid?: boolean;
}

/** Marks the costs. A choice is written `[COST][A] or [B]`, so an `or` after the bracket still belongs to it. */
function costs(source: string, onTerm: OnTerm): Piece[] {
  const sign = /\[COST\](?=\s*\[)/.exec(source);
  if (!sign) return symbols(source, onTerm);
  const behind = sign.index + sign[0].length;
  const start = source.indexOf('[', behind);
  let depth = 0;
  let end = start;
  for (; end < source.length - 1; end++) {
    if (source[end] === '[') depth++;
    if (source[end] === ']' && --depth <= 0 && !/^\s*(&|or \[)/.test(source.slice(end + 1))) break;
  }
  const cost = [{ content: '[' }, ...symbols(source.slice(start + 1, end), onTerm), { content: ']' }];
  return [
    ...symbols(source.slice(0, behind), onTerm),
    ...cost.map((piece) => ({ ...piece, paid: true })),
    ...costs(source.slice(end + 1), onTerm),
  ];
}

/** A space that takes up no room. */
const GAP = '\u200b';
/** The first word, the last one, and whatever lies between their spaces. */
const WORDS = /^([^\s\u200b]*)(?:([\s\u200b](?:.*[\s\u200b])?)([^\s\u200b]*))?$/s;

/**
 * Lets a line end at a space and nowhere else. By itself a browser also breaks on either side of a symbol, so that the
 * next line may begin with a comma or a bracket.
 */
function lines(pieces: Piece[]): ReactNode {
  const out: ReactNode[] = [];
  let tied: ReactNode[] = [];
  const untie = (): void => {
    out.push(tied.length > 1 ? <span className={styles.tied}>{list(tied)}</span> : tied[0]);
    tied = [];
  };
  for (const { content, paid } of pieces) {
    const show = (part: ReactNode): ReactNode =>
      paid ? <span className={styles.payment}>{part}</span> : part;
    const [, first, between, last] = (typeof content === 'string' && WORDS.exec(content)) || [null, content];
    if (first) tied.push(show(first));
    if (between) {
      untie();
      out.push(show(between));
    }
    if (last) tied.push(show(last));
  }
  untie();
  return list(out);
}

const STATS: Record<string, (props: IconProps) => ReactNode> = {
  Power: PowerIcon,
  Shield: ShieldIcon,
  Critical: CriticalIcon,
};

/** Everything that is more than plain words. In a longer cost the single symbols have no brackets of their own. */
const SYMBOLS = new RegExp(
  [
    /\[(?<type>AUTO|ACT|CONT)\](?:(?<zone>[^:"\n]{0,60}?)(?<colon>:))?/,
    /\[(?<cost>COST)\]/,
    /\((?<circles>(?:VC|RC|GC)(?:\/(?:VC|RC|GC))*)\)/,
    /\[?(?<res>Counter|Soul|Energy)-(?<verb>Blast|Charge)(?: (?<n>\d+))?\]?/,
    /\[(?<kind>Draw|Front|Heal|Over|Critical(?=\] trigger))\]/,
    /\[(?<stat>Power|Shield|Critical)\](?: ?(?<amount>[+-]\d+))?/,
    /\[(?<turn>Stand|Rest)\]/,
    /\[(?<limit>\d)\/turn\]/,
    /\[Generation Break (?<strides>\d)\]/,
    /\[(?<title>(?:Divine|Unique|Fantôme|Dangerous) Skill|Ace Unit|Regalis ?Piece|Stride|D-Legion|ArmaArms|DressBoost|DrægDress)\]/,
    /\[(?<mark>Glitter|Malwyrm|Mental Pollution|Prisoner|Retry|Version Up|Deal|Oversized!|Explosive Growth)\]/,
    /[[<]?(?<keyword>X?overDress|RevolDress)[\]>]?/,
    /\[(?<word>[^[\]]+)\]/,
    /(?<stray>[[\]])/,
  ]
    .map((part) => part.source)
    .join('|'),
  'g',
);

/** Straight quotes to curly ones. Names may themselves contain quotes, so each is judged by its neighbours. */
const curl = (s: string): string =>
  s
    .replace(/(^|[\s([/:-])"/g, '$1“')
    .replace(/"/g, '”')
    .replace(/(^|[\s(])'/g, '$1‘')
    .replace(/'/g, '’');

function symbols(source: string, onTerm: OnTerm): Piece[] {
  const out: Piece[] = [];
  let last = 0;
  for (const match of source.matchAll(SYMBOLS)) {
    if (match.index > last) out.push({ content: curl(source.slice(last, match.index)) });
    out.push({ content: symbol(match.groups ?? {}, onTerm) });
    // No space is printed after the colon of an ability, but a narrow line has to end there.
    if (match.groups?.type) out.push({ content: GAP });
    last = match.index + match[0].length;
  }
  if (last < source.length) out.push({ content: curl(source.slice(last)) });
  return out;
}

function symbol(g: Record<string, string | undefined>, onTerm: OnTerm): ReactNode {
  if (g.type) {
    const type = g.type as AbilityType;
    return (
      <span className={styles.tied}>
        <Term word={type} onTerm={onTerm}>
          <AbilityLabel type={type} />
        </Term>
        {g.zone && zone(g.zone, onTerm)}
        {g.colon}
      </span>
    );
  }
  if (g.cost)
    return (
      <Term word="Cost" onTerm={onTerm}>
        <CostSign />
      </Term>
    );
  if (g.circles)
    return list(
      g.circles.split('/').flatMap((circle, i) => [
        i > 0 && '/',
        <Term key={circle} word={CIRCLE_NAMES[circle[0]!.toUpperCase() as CircleLetter]} onTerm={onTerm}>
          <CircleSign letter={circle[0]!.toUpperCase() as CircleLetter} />
        </Term>,
      ]),
    );
  if (g.res && g.verb) {
    return (
      <Term word={`${g.res}-${g.verb}`} onTerm={onTerm}>
        <ResourceSign resource={g.res as Resource} verb={g.verb as 'Blast' | 'Charge'} n={g.n} />
      </Term>
    );
  }
  if (g.kind) {
    const kind = g.kind.toLowerCase() as TriggerKind;
    return (
      <Term word={`${g.kind} trigger`} onTerm={onTerm}>
        <TriggerIcon kind={kind} title={kind} className={styles.icon} />
      </Term>
    );
  }
  if (g.stat) {
    const Icon = STATS[g.stat]!;
    return (
      <Term word={g.stat} onTerm={onTerm}>
        <Icon title={g.stat} className={styles.icon} />
        {g.amount}
      </Term>
    );
  }
  if (g.turn) {
    const Icon = g.turn === 'Stand' ? StandIcon : RestIcon;
    return (
      <Term word={g.turn} onTerm={onTerm}>
        <Icon title={g.turn.toLowerCase()} className={styles.icon} />
      </Term>
    );
  }
  if (g.limit) return <TurnLimit n={g.limit} />;
  if (g.strides)
    return (
      <Term word="Generation Break" onTerm={onTerm}>
        <GenerationBreak n={g.strides} />
      </Term>
    );
  const keyword = g.keyword ?? g.title ?? g.mark;
  if (keyword)
    return (
      <Term word={keyword} look={styles.keyword} onTerm={onTerm}>
        {keyword}
      </Term>
    );
  if (g.word)
    return (
      <Term word={g.word} onTerm={onTerm}>
        {curl(g.word)}
      </Term>
    );
  return null;
}

/** Where an ability works, between the printed lens-shaped brackets, and behind them what else it depends on. */
function zone(source: string, onTerm: OnTerm): ReactNode {
  const [, place, limits = ''] = /^(.*?)((?:\[[^\]]+\]|Ritual \d)*)$/.exec(source.trim()) ?? [];
  return (
    <>
      {/* The space is for screen readers; the brackets keep their own distance. */}
      <span className="visually-hidden"> </span>
      {place && <span className={styles.zone}>{lines(symbols(place, onTerm))}</span>}
      {lines(symbols(limits, onTerm))}
    </>
  );
}

/** A symbol or game word: a plain mark, or a button when there is somewhere to explain it. */
function Term({
  word,
  look,
  onTerm,
  children,
}: {
  word: string;
  look?: string;
  onTerm: OnTerm;
  children: ReactNode;
}) {
  const className = classes(styles.term, look);
  return onTerm ? (
    <button type="button" className={className} onClick={() => onTerm(word)}>
      {children}
    </button>
  ) : (
    <span className={className}>{children}</span>
  );
}
