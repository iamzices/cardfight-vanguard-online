/** Reads a `PlayerView` the way a person looks at a table: whose card is that, what is it, how strong is it. */
import { findCard } from '#cards/pool.ts';
import type { CardDef, CardView, Circle, PlayerView, Side, SideView, Source, Zone } from '#engine';
import { armsOf } from '#engine/beside.ts';
import { printedAbilities } from '#engine/text.ts';
import { canGuard, hasGrade, isMusic } from '#engine/types.ts';
import type { PlayerInfo } from '#match/protocol.ts';
import { shortName } from '../../cards/names.ts';
import { amount } from '../../ui/numbers.ts';
import { CIRCLE_NAMES, listed, zoneName } from './words.ts';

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
  zoneName(uid: number): string {
    return zoneName(this.zone(uid), this.view.sides[this.card(uid)?.side ?? this.you]);
  }
  name(uid: number): string {
    const def = this.def(uid);
    return def ? shortName(def) : 'a card';
  }
  unitAt(side: Side, circle: Circle): number | null {
    return this.view.sides[side].circles[circle];
  }
  beneath(uid: number): number[] {
    return beneath(this.view, uid);
  }
  /** The card that this one lies beneath. */
  above(uid: number): number | undefined {
    return Object.values(this.view.cards).find((card) => this.beneath(card.uid).includes(uid))?.uid;
  }
  /** The cards of a zone without those that lie beneath a unit, which are not in its pile. */
  pile(side: Side, zone: Zone): number[] {
    const uids = this.view.sides[side][zone as 'drop'];
    return zone === 'gauge' ? uids.filter((uid) => this.above(uid) === undefined) : uids;
  }
  /** The kinds of gauges that belong to this very card, each with how many there are. */
  gaugesOf(uid: number): [name: string, n: number][] {
    const gauges = this.view.sides.flatMap((side) =>
      side.gauge.map((below) => this.view.cards[below]?.gauge),
    );
    const names = gauges.flatMap((gauge) => (gauge?.of === uid ? `${gauge.name} gauge` : []));
    return [...new Set(names)].map((name) => [name, names.filter((other) => other === name).length]);
  }
  /** What can be said about a unit in words: the states it is in, and its Arcana. */
  statesOf(uid: number): string[] {
    const { states = [], arcana = [] } = this.view.cards[uid] ?? {};
    return [...states, ...arcana.map((name) => `Arcana: ${name}`)];
  }
  /** What stands on a unit: its states, and with its Arcana how many markers of that name its player has. */
  signs(uid: number): string[] {
    const { states = [], arcana = [], side = this.you } = this.view.cards[uid] ?? {};
    const markers = this.view.sides[side].order.map((marker) => this.def(marker)?.name);
    return [
      ...states,
      ...arcana.map((name) => {
        const n = markers.filter((other) => other === name).length;
        return n > 0 ? `${name} ×${n}` : name;
      }),
    ];
  }
  vanguard(side: Side): number | null {
    return this.unitAt(side, 'V');
  }
  isOnField(uid: number): boolean {
    return this.view.cards[uid]?.zone === 'circle';
  }
  /** Whoever goes first has no battle phase on their first turn, unless a unit of theirs can attack even then. */
  get hasBattle(): boolean {
    const units = Object.values(this.mine.circles).flatMap((uid) => this.view.cards[uid ?? 0] ?? []);
    return this.view.turn > 1 || units.some(({ flags }) => flags?.includes('attacksOnFirstTurn'));
  }
  /** Nothing can be called or moved to a circle with a locked card. */
  isLocked(side: Side, circle: Circle): boolean {
    const uid = this.unitAt(side, circle);
    return uid !== null && this.view.cards[uid]?.locked === true;
  }
  /** Music on a circle is no unit: it has no power, and makes way without being retired. */
  isMusic(uid: number): boolean {
    const def = this.def(uid);
    return def !== undefined && isMusic(def);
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
  /** Cards that are to guard, with the units that go along with them. */
  guards(uids: number[]): number[] {
    return [...new Set(uids.flatMap((uid) => [uid, this.view.cards[uid]?.companion ?? uid]))];
  }
  /** What cards add to a unit that they guard. */
  shieldFor(target: number, uids: number[]): number {
    return this.isPowerSet(target) ? 0 : this.guards(uids).reduce((sum, uid) => sum + this.shield(uid), 0);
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
    const parts = [def.name];
    if (hasGrade(def)) parts.push(`grade ${this.grade(uid)}`);
    if (def.trigger) parts.push(`${def.trigger} trigger`);
    if (card.beside === 'arms') parts.push('armed');
    else if (def.kind === 'order') parts.push(`${def.order} order`);
    if (card.zone === 'circle' && card.circle) {
      if (!isMusic(def)) parts.push(`${amount(this.power(uid))} power`);
      if (!isMusic(def) && this.critical(uid) !== 1) parts.push(`critical ${this.critical(uid)}`);
      parts.push(`${card.side === this.you ? 'your' : 'opposing'} ${CIRCLE_NAMES[card.circle]}`);
      if (card.rest) parts.push('rested');
      if (card.under) parts.push(`over ${listed(card.under.map((below) => this.name(below)))}`);
      if (card.buddySoul) parts.push(this.soulOf(card.buddySoul));
      parts.push(...this.statesOf(uid), ...this.gaugesOf(uid).map(([name]) => name));
      if (this.isSafe(uid)) parts.push('cannot be hit');
    } else {
      if (def.kind === 'unit' && card.beside !== 'arms') parts.push(`${amount(def.power)} power`);
      if (canGuard(def) && (card.zone === 'hand' || card.zone === 'gc'))
        parts.push(`${amount(this.shield(uid))} shield`);
      if (card.buddySoul) parts.push(this.soulOf(card.buddySoul));
    }
    return parts.join(', ');
  }
  /** "Buddy Soul: Drum Bunker Dragon and a card". */
  soulOf(uids: number[]): string {
    return `Buddy Soul: ${listed(uids.map((uid) => this.name(uid)))}`;
  }
}

/** What lies beneath a card and belongs to it: its originalDress, its Buddy Soul, and the gauges of a rear-guard. */
export function beneath({ cards, sides }: PlayerView, uid: number): number[] {
  const { under = [], buddySoul = [], side, circle } = cards[uid] ?? {};
  const gauges = side !== undefined && circle && circle !== 'V' ? sides[side].gauge : [];
  return [...under, ...buddySoul, ...gauges.filter((below) => cards[below]?.gauge?.of === uid)];
}

/** Whether a card that is neither here nor there is an order being played. Units can be played as Arms (17.9). */
export const isPlayed = ({ cards }: PlayerView, uid: number): boolean =>
  cards[uid]?.beside === 'arms' || findCard(cards[uid]?.def ?? '')?.kind === 'order';

/** The printed ability a question is about. Orders, and units played as Arms, have one text for everything they do. */
export function abilityText({ def: id, text }: Pick<Source, 'def' | 'text'>): string | null {
  const def = findCard(id);
  if (!def) return null;
  if (text === null) return def.kind === 'order' || armsOf(def) ? def.text.join('\n') : null;
  return printedAbilities(def)[text - 1] ?? null;
}
