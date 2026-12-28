/** Reads a `PlayerView` the way a person looks at a table: whose card is that, what is it, how strong is it. */
import { findCard } from '#cards/pool.ts';
import type { CardDef, CardView, Circle, PlayerView, Side, SideView, Source, Zone } from '#engine';
import { printedAbilities } from '#engine/text.ts';
import type { PlayerInfo } from '#match/protocol.ts';
import { shortName } from '../../cards/names.ts';
import { amount } from '../../ui/numbers.ts';
import { CIRCLE_NAMES, listed } from './words.ts';

export class Board {
  readonly view: PlayerView;
  readonly players: readonly [PlayerInfo, PlayerInfo];

  constructor(view: PlayerView, players: readonly [PlayerInfo, PlayerInfo]) {
    this.view = view;
    this.players = players;
  }

  get you(): Side {
    return this.view.you;
  }
  get foe(): Side {
    return this.view.you === 0 ? 1 : 0;
  }
  get mine(): SideView {
    return this.view.sides[this.you];
  }
  get theirs(): SideView {
    return this.view.sides[this.foe];
  }
  get yourTurn(): boolean {
    return this.view.active === this.you;
  }
  playerName(side: Side): string {
    return side === this.you ? 'You' : this.players[side].name;
  }

  card(uid: number): CardView | undefined {
    return this.view.cards[uid];
  }
  /** The printed card, when you may know what it is. */
  def(uid: number): CardDef | undefined {
    const id = this.view.cards[uid]?.def;
    return id === undefined ? undefined : findCard(id);
  }
  /** You know nothing at all about the cards in a deck. */
  zone(uid: number): Zone {
    return this.view.cards[uid]?.zone ?? 'deck';
  }
  name(uid: number): string {
    const def = this.def(uid);
    return def ? shortName(def) : 'a card';
  }
  unitAt(side: Side, circle: Circle): number | null {
    return this.view.sides[side].circles[circle];
  }
  /** The unit this card lies beneath. */
  unitOver(uid: number): number | undefined {
    return Object.values(this.view.cards).find(({ under }) => under?.includes(uid))?.uid;
  }
  vanguard(side: Side): number | null {
    return this.unitAt(side, 'V');
  }
  isOnField(uid: number): boolean {
    return this.view.cards[uid]?.zone === 'circle';
  }
  /** Nothing can be called or moved to a circle with a locked card. */
  isLocked(side: Side, circle: Circle): boolean {
    const uid = this.unitAt(side, circle);
    return uid !== null && this.view.cards[uid]?.locked === true;
  }
  /** Something stands between this unit and the attack: guardians, or a ward that lets nothing through. */
  isDefended(uid: number): boolean {
    const card = this.view.cards[uid];
    return !!card && (this.view.sides[card.side].gc.length > 0 || this.isSafe(uid));
  }
  /** Nothing can hit it during this battle. */
  isSafe(uid: number): boolean {
    return this.view.cards[uid]?.flags?.includes('cannotBeHit') ?? false;
  }
  power(uid: number): number {
    return this.view.cards[uid]?.power ?? this.def(uid)?.power ?? 0;
  }
  /** What a card adds when it guards. The match works this out, abilities included. */
  shield(uid: number): number {
    return this.view.cards[uid]?.shield ?? this.def(uid)?.shield ?? 0;
  }
  /** An effect has set its power, and no shield is added to that. */
  isPowerSet(uid: number): boolean {
    return this.view.cards[uid]?.flags?.includes('powerIsSet') ?? false;
  }
  /** What cards add to a unit that they guard. */
  shieldFor(target: number, uids: number[]): number {
    return this.isPowerSet(target) ? 0 : uids.reduce((sum, uid) => sum + this.shield(uid), 0);
  }
  grade(uid: number): number {
    return this.view.cards[uid]?.grade ?? this.def(uid)?.grade ?? 0;
  }
  critical(uid: number): number {
    return this.view.cards[uid]?.critical ?? this.def(uid)?.critical ?? 1;
  }
  /** Drive checks it performs when it attacks. */
  drive(uid: number): number {
    return this.view.cards[uid]?.drive ?? 0;
  }

  /** "Nehalem, grade 1, 8,000 power, front left, rested": how a screen reader introduces a card. */
  describe(uid: number): string {
    const card = this.card(uid);
    const def = this.def(uid);
    if (!card) return 'Card';
    if (!def)
      return card.side === this.you ? 'Face-down card' : `One of ${this.playerName(card.side)}’s cards`;
    if (card.locked) return `${def.name}, locked`;
    const parts = [def.name, `grade ${this.grade(uid)}`];
    if (def.trigger) parts.push(`${def.trigger} trigger`);
    if (def.kind === 'order') parts.push(`${def.order} order`);
    if (card.zone === 'circle' && card.circle) {
      parts.push(`${amount(this.power(uid))} power`);
      if (this.critical(uid) !== 1) parts.push(`critical ${this.critical(uid)}`);
      parts.push(`${card.side === this.you ? 'your' : 'opposing'} ${CIRCLE_NAMES[card.circle]}`);
      if (card.rest) parts.push('rested');
      if (card.under) parts.push(`over ${listed(card.under.map((below) => this.name(below)))}`);
      parts.push(...(card.states ?? []));
      if (this.isSafe(uid)) parts.push('cannot be hit');
    } else if (def.kind === 'unit') {
      parts.push(`${amount(def.power)} power`);
      if (card.zone === 'hand' || card.zone === 'gc') parts.push(`${amount(this.shield(uid))} shield`);
    }
    return parts.join(', ');
  }
}

/** The printed ability a question is about. Orders have one text for everything they do. */
export function abilityText({ def: id, text }: Pick<Source, 'def' | 'text'>): string | null {
  const def = findCard(id);
  if (!def) return null;
  if (text === null) return def.kind === 'order' ? def.text.join('\n') : null;
  return printedAbilities(def)[text - 1] ?? null;
}
