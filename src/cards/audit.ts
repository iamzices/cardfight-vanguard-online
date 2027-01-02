/**
 * Compares scripts with printed text. It cannot prove a script right, but it catches the usual slips:
 * a missing ability, a wrong cost or zone, a forgotten [1/turn].
 */
import type { CardDef } from '#engine';
import { type Ability, type CardScript, whereOf } from '#engine/abilities.ts';
import { armsOf } from '#engine/beside.ts';
import { playEffects, printedAbilities, withoutQuoted } from '#engine/text.ts';

const BLASTS = ['Counter-Blast', 'Soul-Blast', 'Energy-Blast'];

/** Words of an effect. A cost that comes after one of them is offered in the middle of the ability. */
const EFFECT =
  /\b(gets?|you may|draw|retire|chooses?|call|search|look|put|perform|reveal|until|bind|discard|imprisons?|Charge|boost this unit)\b/i;

/** Whether an ability has not done anything yet where a part of its text begins. */
export const comesFirst = (text: string, at: number): boolean =>
  !EFFECT.test(
    text
      .slice(0, at)
      .replace(/\([^)]*\)|"[^"]*"/g, '')
      // The timing itself may speak of drawing, calling and so on.
      .replace(/^.*?\](?:\([A-Z/]+\))?(?:\[1\/turn\])?:?\s*(?:When|At|After)[^,]*,/i, ''),
  );

/** The first cost of an ability, if it comes before any effect. */
function firstCost(text: string): string | null {
  const match = /\[?COST\]?\s*(\[.*?\](?=\s*,|\s+or\b|\s*\.|$)|[^,]*)/.exec(text);
  return match && comesFirst(text, match.index) ? match[1]! : null;
}

/** "(RC)", "Front Row (VC)", "Drop" and so on, right after the kind of an ability. */
const ZONE =
  /\[(?:AUTO|ACT|CONT)\]\s*(?:Back Row Center|Front Row|Back Row)?\s*(?:\((VC|RC|GC)\)|(Drop|Hand|Soul))(?!\/)/i;

/** What is wrong with the scripts of one printed ability. */
function auditAbility(text: string, scripts: Ability[]): string[] {
  if (!scripts.length) return [`is not scripted: ${text.slice(0, 90)}`];
  if (scripts.every((a) => a.kind === 'note')) return [];
  const issues: string[] = [];

  const kind = /\[(AUTO|ACT|CONT)\]/.exec(text)![1]!.toLowerCase();
  const main = scripts.find((a) => a.kind === kind) ?? scripts[0]!;
  // Releasing prisoners is printed as a continuous ability, but is something the opponent does. An order may quote one.
  const lends = /additional trigger effect/.test(text);
  if (!lends && !scripts.some((a) => a.kind === kind || a.kind === 'play' || a.options.foreign))
    issues.push(`is ${kind.toUpperCase()} but scripted as ${scripts.map((a) => a.kind)}`);

  const head = text.slice(0, 80);
  const limited = (limit: string): boolean => scripts.some((a) => a.options.limit === limit);
  if (/\[1\/turn\]/i.test(head) && !limited('turn')) issues.push('[1/turn] is printed, but not scripted');
  if (!/\[1\/turn\]/i.test(head) && main.options.limit === 'turn')
    issues.push('[1/turn] is scripted, but not printed');
  if (/Divine Skill\]?\s*[-–]/i.test(head) && !limited('divine')) issues.push('is a Divine Skill');

  const [, circle, pile] = ZONE.exec(text) ?? [];
  const zone = (circle ?? pile)?.toLowerCase();
  const where = whereOf(main);
  if (zone && where && !where.toLowerCase().split('/').includes(zone))
    issues.push(`works on ${zone.toUpperCase()}, scripted for ${where}`);

  const cost = firstCost(text);
  // What players only say aloud takes nothing.
  if (cost && !cost.startsWith('[say ') && main.kind !== 'cont') {
    const label = (main.options.cost ?? []).map((c) => c.label).join(' + ');
    if (!label) issues.push(`cost missing: ${cost}`);
    for (const blast of BLASTS) {
      const printed = new RegExp(`${blast.replace('-', '[- ]')}[ (]*(\\d+)`, 'i').exec(cost)?.[1];
      const scripted = new RegExp(`${blast} (\\d+)`).exec(label)?.[1];
      if (printed && label && scripted !== printed)
        issues.push(`${blast} ${printed} printed, ${scripted ?? 'none'} scripted`);
    }
  }
  return issues;
}

export function auditCard(card: CardDef, script: CardScript): string[] {
  const printed = printedAbilities(card).map(withoutQuoted);
  const { abilities } = script;
  const issues = printed.flatMap((text, i) => {
    const scripts = abilities.filter((a) => a.text === i + 1);
    return auditAbility(text, scripts).map((issue) => `ability ${i + 1} ${issue}`);
  });
  for (const { text } of abilities)
    if (text !== null && text > printed.length)
      issues.push(`script has an ability ${text}, but only ${printed.length} are printed`);
  const has = (kind: Ability['kind']): boolean => abilities.some((a) => a.kind === kind);
  const isPlayed =
    card.order !== 'set' &&
    !armsOf(card) &&
    playEffects(card).length > 0 &&
    !card.text.some((entry) => entry.includes('This card cannot be played'));
  if (card.kind === 'order' && isPlayed && !has('play')) issues.push('order has no play effect');
  if (card.trigger === 'over' && !has('over')) issues.push('over trigger has no additional effect');
  return issues;
}
