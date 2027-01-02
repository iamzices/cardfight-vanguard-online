/**
 * Every game word with its meaning in a sentence or two, for the current Standard format. Used by the guide,
 * and by any screen that explains a word in place through `lookUp`.
 */
import { plain } from '../ui/text.ts';

export type TopicId = 'basics' | 'table' | 'turn' | 'battle' | 'triggers' | 'costs' | 'abilities' | 'special';

export interface GlossaryEntry {
  term: string;
  /** Other spellings and abbreviations people or cards use for the same thing. */
  also?: string[];
  topic: TopicId;
  meaning: string;
}

export const TOPICS: Record<TopicId, string> = {
  basics: 'Basics',
  table: 'Table',
  turn: 'Turn',
  battle: 'Battle',
  triggers: 'Triggers',
  costs: 'Costs',
  abilities: 'Card text',
  special: 'Special',
};

export const GLOSSARY: GlossaryEntry[] = [
  // The basics
  {
    term: 'Unit',
    topic: 'basics',
    meaning: 'A card that fights: your vanguard, your rear-guards, and the cards you guard with.',
  },
  {
    term: 'Vanguard',
    also: ['VG'],
    topic: 'basics',
    meaning:
      'The unit that stands for you, in the middle of your front row. When it is hit, you take damage.',
  },
  {
    term: 'Rear-guard',
    also: ['RG', 'rear-guards'],
    topic: 'basics',
    meaning:
      'Any of the up to five units around your vanguard. A rear-guard that is hit is retired; it never causes damage to you.',
  },
  {
    term: 'Grade',
    also: ['G'],
    topic: 'basics',
    meaning:
      'How advanced a card is, from 0 upwards. You can only call units and play orders up to the grade of your vanguard. Any unit in your hand may guard.',
  },
  {
    term: 'Nation',
    topic: 'basics',
    meaning: 'Where a card comes from. All cards of a deck share one nation; a few cards fit into any.',
  },
  {
    term: 'Ride line',
    also: ['line'],
    topic: 'basics',
    meaning:
      'The cards made to be ridden one after another, from grade 0 to 3, and the ones that support them.',
  },
  {
    term: 'Ride deck',
    topic: 'basics',
    meaning:
      'The small deck you ride from: one unit each of grade 0, 1, 2 and 3, and usually an Energy Generator. The grade 0 starts on the table.',
  },
  {
    term: 'Main deck',
    also: ['deck'],
    topic: 'basics',
    meaning:
      'The 50 cards you draw from, exactly 16 of them triggers. No name may appear more than four times, counting the ride deck.',
  },
  {
    term: 'Token',
    also: ['tokens', 'Shadow Army token', 'Plant token'],
    topic: 'basics',
    meaning:
      'A card made by an ability instead of coming from a deck: a unit that fights like any other rear-guard, a set order, or a persona. It disappears when it leaves the table.',
  },
  {
    term: 'Losing',
    also: ['win', 'winning', 'lose', 'deck out'],
    topic: 'basics',
    meaning:
      'You lose when you have six cards in your damage zone or when your deck runs out of cards. A few abilities let you win the match outright.',
  },

  // Places on the table
  {
    term: 'Vanguard circle',
    also: ['VC', '(VC)', 'V'],
    topic: 'table',
    meaning: 'The place of your vanguard: the middle of the front row.',
  },
  {
    term: 'Rear-guard circle',
    also: ['RC', '(RC)', 'R'],
    topic: 'table',
    meaning: 'One of the five places for rear-guards: two beside your vanguard and three behind.',
  },
  {
    term: 'Guardian circle',
    also: ['GC', '(GC)', 'G circle', 'guardian'],
    topic: 'table',
    meaning: 'Where cards go when you guard with them. They leave for the drop at the end of the battle.',
  },
  {
    term: 'Front row',
    topic: 'table',
    meaning:
      'Your vanguard and the rear-guards on its left and right. These units attack and can be attacked.',
  },
  {
    term: 'Back row',
    topic: 'table',
    meaning: 'The three places behind the front row. Units there usually boost, and cannot be attacked.',
  },
  {
    term: 'Column',
    topic: 'table',
    meaning: 'A place in the front row and the one behind it. Units boost and move only within their column.',
  },
  {
    term: 'Hand',
    topic: 'table',
    meaning: 'Cards to call, to ride and to pay with. In your opponent’s turn they are what you guard with.',
  },
  {
    term: 'Damage zone',
    also: ['damage'],
    topic: 'table',
    meaning:
      'Where your damage lies, face up. The sixth card there ends the match. Face-up damage also pays for abilities.',
  },
  {
    term: 'Soul',
    topic: 'table',
    meaning:
      'The cards under your vanguard. Every vanguard you ride over goes there, and abilities spend them.',
  },
  {
    term: 'Drop',
    also: ['drop zone'],
    topic: 'table',
    meaning:
      'The pile for cards that were discarded, retired, used up or healed. Both players may look through it.',
  },
  {
    term: 'Bind',
    also: ['bind zone', 'bound'],
    topic: 'table',
    meaning:
      'Set a card aside in the bind zone. It is out of play until something refers to it; some cards are bound face down.',
  },
  {
    term: 'Order zone',
    topic: 'table',
    meaning: 'Where set orders stay after you play them, and where some decks keep prisoners or allies.',
  },
  {
    term: 'Crest zone',
    also: ['crest'],
    topic: 'table',
    meaning: 'Where crests lie. For almost every deck that is the Energy Generator.',
  },
  {
    term: 'Remove',
    also: ['removed', 'remove from the game'],
    topic: 'table',
    meaning: 'Take a card out of the match completely. It does not go to the drop.',
  },

  // The turn
  {
    term: 'Turn',
    also: ['phase'],
    topic: 'turn',
    meaning: 'Stand, draw, ride, main, battle, end: always in this order. Then it is your opponent’s turn.',
  },
  {
    term: 'Mulligan',
    also: ['opening hand', 'redraw'],
    topic: 'turn',
    meaning:
      'Before the first turn you may put back any cards of your opening five and draw the same number. You do this once.',
  },
  {
    term: 'Stand phase',
    topic: 'turn',
    meaning: 'The start of your turn: all your rested units stand up again.',
  },
  {
    term: 'Ride phase',
    topic: 'turn',
    meaning: 'Your chance to ride once, usually up to the next grade.',
  },
  {
    term: 'Main phase',
    topic: 'turn',
    meaning:
      'Call units, move them within their column and use [ACT] abilities, in any order and as often as you like. You may also play one order.',
  },
  {
    term: 'Battle phase',
    topic: 'turn',
    meaning:
      'Attack with your standing front row units, one after another. Whoever goes first has no battle phase in their first turn.',
  },
  { term: 'End phase', topic: 'turn', meaning: 'Effects that last “until end of turn” stop here.' },
  {
    term: 'Ride',
    also: ['riding', 'rode', 'rode upon', 'rides'],
    topic: 'turn',
    meaning:
      'Place a new vanguard on top of the old one, which goes into the soul. From the ride deck you ride one grade higher and discard a card; from hand you ride the same grade or one higher, for free.',
  },
  {
    term: 'Superior ride',
    topic: 'turn',
    meaning: 'A ride caused by an ability instead of the normal one in your ride phase.',
  },
  {
    term: 'Persona ride',
    also: ['persona rode'],
    topic: 'turn',
    meaning:
      'Riding a grade 3 with this mark over a vanguard of the same name. You draw a card, and your front row gets +10,000 power until the end of the turn.',
  },
  {
    term: 'Call',
    also: ['calling', 'normal call'],
    topic: 'turn',
    meaning:
      'Put a unit from your hand on a rear-guard circle in your main phase, for free and as often as you like. A unit already there is retired.',
  },
  {
    term: 'Superior call',
    topic: 'turn',
    meaning: 'A call caused by an ability, often from the deck, soul or drop.',
  },
  {
    term: 'Move',
    topic: 'turn',
    meaning:
      'In your main phase, the two units of the left or right column may trade places. A single unit may step forward or back.',
  },

  // Battles
  {
    term: 'Attack',
    topic: 'battle',
    meaning:
      'Rest a unit in your front row and choose a unit in your opponent’s front row. If the attacker’s power is at least as high, it hits.',
  },
  {
    term: 'Power',
    topic: 'battle',
    meaning: 'How strong a unit is, both when it attacks and when it is attacked.',
  },
  {
    term: 'Hit',
    also: ['hits'],
    topic: 'battle',
    meaning:
      'An attack hits when its power equals or beats the defender’s. A hit vanguard takes damage; a hit rear-guard is retired.',
  },
  {
    term: 'Critical',
    also: ['crit'],
    topic: 'battle',
    meaning: 'How much damage a unit deals when it hits a vanguard. Normally 1.',
  },
  {
    term: 'Boost',
    also: ['boosted', 'booster'],
    topic: 'battle',
    meaning:
      'A unit in the back row rests to add its power to the attacker in front of it. Units of grade 0 and 1 can usually do this.',
  },
  {
    term: 'Guard',
    also: ['guarding', 'call to guard'],
    topic: 'battle',
    meaning:
      'When you are attacked, put cards from your hand on the guardian circle. Their shield is added to the defender’s power for this battle.',
  },
  {
    term: 'Shield',
    topic: 'battle',
    meaning: 'What a card adds when you guard with it. Most give 5,000, many triggers 15,000.',
  },
  {
    term: 'Intercept',
    also: ['intercepting'],
    topic: 'battle',
    meaning:
      'A rear-guard in your front row leaves its place to guard, adding its shield. Units of grade 2 can usually do this.',
  },
  {
    term: 'Sentinel',
    also: ['perfect guard', 'PG'],
    topic: 'battle',
    meaning:
      'A guardian that stops an attack completely, however strong it is, usually for one more card from your hand. A deck may have up to four.',
  },
  {
    term: 'Cannot be hit',
    topic: 'battle',
    meaning: 'The attack fails no matter how much power it has.',
  },
  {
    term: 'Drive check',
    also: ['drive checks', 'drive'],
    topic: 'battle',
    meaning:
      'When your vanguard attacks, reveal the top card of your deck, use its trigger if it has one, and put it in your hand.',
  },
  {
    term: 'Twin drive',
    also: ['twindrive'],
    topic: 'battle',
    meaning: 'Two drive checks for each attack. Vanguards of grade 3 have it.',
  },
  {
    term: 'Triple drive',
    topic: 'battle',
    meaning: 'Three drive checks for each attack. Vanguards of grade 4 have it.',
  },
  {
    term: 'Damage check',
    also: ['damage checks'],
    topic: 'battle',
    meaning:
      'For each damage you take, reveal the top card of your deck, use its trigger if it has one, and put it in your damage zone.',
  },
  {
    term: 'Stand',
    topic: 'battle',
    meaning:
      'A standing unit is upright and ready to attack or boost. To stand a unit means to turn it upright again.',
  },
  {
    term: 'Rest',
    also: ['rested'],
    topic: 'battle',
    meaning:
      'A rested unit lies on its side: it has already attacked or boosted. To rest a unit means to turn it.',
  },
  {
    term: 'Retire',
    also: ['retired'],
    topic: 'battle',
    meaning: 'Put a unit from the table into its owner’s drop.',
  },

  // Triggers
  {
    term: 'Trigger',
    also: ['triggers', 'trigger unit', 'trigger units'],
    topic: 'triggers',
    meaning:
      'A mark on 16 cards of every deck, at most four of them heal and one over. Revealed in a drive or damage check, it gives power until the end of the turn, and something extra.',
  },
  {
    term: 'Critical trigger',
    also: ['crit trigger'],
    topic: 'triggers',
    meaning:
      'In a drive or damage check it gives one of your units +10,000 power, and one +1 critical. They may be different units.',
  },
  {
    term: 'Draw trigger',
    also: ['draw'],
    topic: 'triggers',
    meaning: 'In a drive or damage check it gives one of your units +10,000 power, and you draw a card.',
  },
  {
    term: 'Front trigger',
    also: ['front'],
    topic: 'triggers',
    meaning: 'In a drive or damage check it gives all units in your front row +10,000 power.',
  },
  {
    term: 'Heal trigger',
    also: ['heal'],
    topic: 'triggers',
    meaning:
      'In a drive or damage check it gives one of your units +10,000 power. If you have at least as much damage as your opponent, one of your damage goes to the drop.',
  },
  {
    term: 'Over trigger',
    also: ['over', 'additional effect'],
    topic: 'triggers',
    meaning:
      'In a drive or damage check it gives one of your units 100 million power, and you draw a card. In a drive check its additional effect happens too. The card itself is removed.',
  },
  {
    term: 'Normal unit',
    also: ['normal units'],
    topic: 'triggers',
    meaning: 'A unit without a trigger.',
  },

  // Costs and resources
  {
    term: 'Cost',
    also: ['costs'],
    topic: 'costs',
    meaning:
      'What you pay to use an ability. You always pay all of it or none, and nobody makes you: without paying, the ability simply does not happen.',
  },
  {
    term: 'Counter-Blast',
    also: ['CB', 'counter blast'],
    topic: 'costs',
    meaning: 'Pay by turning that many face-up cards in your damage zone face down.',
  },
  {
    term: 'Counter-Charge',
    also: ['CC', 'counter charge'],
    topic: 'costs',
    meaning: 'Turn that many face-down cards in your damage zone face up, so that they can pay again.',
  },
  {
    term: 'Soul-Blast',
    also: ['SB', 'soul blast'],
    topic: 'costs',
    meaning: 'Pay by putting that many cards from your soul into your drop.',
  },
  {
    term: 'Soul-Charge',
    also: ['SC', 'soul charge'],
    topic: 'costs',
    meaning: 'Put that many cards from the top of your deck into your soul.',
  },
  {
    term: 'Energy',
    topic: 'costs',
    meaning: 'A resource you gather with an Energy Generator, up to ten, and spend on abilities.',
  },
  {
    term: 'Energy-Blast',
    also: ['EB', 'energy blast'],
    topic: 'costs',
    meaning: 'Pay with that much energy.',
  },
  {
    term: 'Energy-Charge',
    also: ['EC', 'energy charge'],
    topic: 'costs',
    meaning: 'Gain that much energy.',
  },
  {
    term: 'Energy Generator',
    topic: 'costs',
    meaning:
      'A crest in almost every ride deck. It comes into play with your first ride, with 3 energy if you went second, and gives you 3 at the start of every ride phase after that. Once a turn, 7 energy buys a card.',
  },
  {
    term: 'Discard',
    also: ['discarded'],
    topic: 'costs',
    meaning: 'Put a card from your hand into your drop.',
  },
  {
    term: 'Say Persona',
    topic: 'costs',
    meaning: 'Pay by saying the word “Persona” aloud, which the button does for you here.',
  },

  // Reading a card
  {
    term: 'AUTO',
    also: ['[AUTO]', 'automatic ability'],
    topic: 'abilities',
    meaning:
      'An ability that happens by itself when its moment comes, such as when the unit is placed or attacks. If it has a cost, you decide whether to pay.',
  },
  {
    term: 'ACT',
    also: ['[ACT]', 'activated ability'],
    topic: 'abilities',
    meaning: 'An ability you choose to use in your main phase, as often as you can pay for it.',
  },
  {
    term: 'CONT',
    also: ['[CONT]', 'continuous ability'],
    topic: 'abilities',
    meaning: 'An ability that is simply true for as long as its condition holds.',
  },
  {
    term: 'Once a turn',
    also: ['1/turn', '[1/turn]', 'once per turn'],
    topic: 'abilities',
    meaning: 'This ability of this unit can be used only once each turn, even if the unit stands up again.',
  },
  {
    term: 'Order',
    also: ['orders', 'normal order', 'normal orders'],
    topic: 'abilities',
    meaning:
      'A card you play for its effect, one each turn, if your vanguard’s grade is high enough. A normal order goes to the drop afterwards.',
  },
  {
    term: 'Set order',
    also: ['set orders'],
    topic: 'abilities',
    meaning: 'An order that stays in your order zone after it is played and keeps working from there.',
  },
  {
    term: 'Blitz order',
    also: ['blitz orders', 'blitz'],
    topic: 'abilities',
    meaning:
      'An order for your opponent’s turn. You play it when you are attacked, before or after you guard.',
  },
  {
    term: 'Trigger order',
    also: ['trigger orders', 'play effect'],
    topic: 'abilities',
    meaning:
      'An order that is also one of the 16 triggers of a deck. Many can guard like a trigger unit, and those that have an effect of their own are played like a normal order.',
  },
  {
    term: 'Regalis Piece',
    also: ['RegalisPiece', 'Regalis'],
    topic: 'abilities',
    meaning:
      'An especially strong order. You may only have one in your deck, and only play one in the whole match.',
  },
  {
    term: 'Unique Skill',
    topic: 'abilities',
    meaning:
      'A very strong ability of an Ace Unit. Like a Divine Skill, it can be used only once in the whole match.',
  },
  {
    term: 'Divine Skill',
    also: ['divine skills'],
    topic: 'abilities',
    meaning:
      'A very strong ability of a vanguard. All your cards together may use one only once in the whole match.',
  },
  {
    term: 'Fantôme Skill',
    topic: 'abilities',
    meaning:
      'A strong ability of a vanguard, such as Alphard’s. Most are paid for by binding Crimson Moon cards from your hand, soul or drop.',
  },
  {
    term: 'Also regarded as',
    also: ['regarded as'],
    topic: 'abilities',
    meaning: 'The card counts as having this other name too, for example for rides and persona rides.',
  },
  {
    term: 'Fight',
    also: ['1/fight', '[1/fight]'],
    topic: 'abilities',
    meaning:
      'The whole match. “Until end of this fight” means until somebody wins, and “1/Fight” means only once in a match.',
  },

  // Special to some decks
  {
    term: 'overDress',
    also: ['over dress'],
    topic: 'special',
    meaning:
      'Put this unit on top of the unit named on the card instead of on an empty place. It is then in the overDress state, which makes it stronger.',
  },
  {
    term: 'XoverDress',
    also: ['X-overDress', 'cross overDress'],
    topic: 'special',
    meaning:
      'Like overDress, but on top of two or more units at once, and on any of your rear-guard circles.',
  },
  {
    term: 'Stride',
    also: ['G unit', 'G deck', 'G zone', 'striding'],
    topic: 'special',
    meaning:
      'Once a turn, after riding, discard cards whose grades add up to 3 or more to place a G unit from your G zone on your grade 3 vanguard until the end of the turn. It has Triple Drive, and adds the name and power of the vanguard beneath. A card of yours has to say that you can stride.',
  },
  {
    term: 'Heart',
    also: ['heart card'],
    topic: 'special',
    meaning:
      'The vanguard beneath a G unit. It leads again when the G unit goes back at the end of the turn.',
  },
  {
    term: 'Generation Break',
    also: ['GB'],
    topic: 'special',
    meaning: 'This ability only works with that many of your G units face up, counting the one that leads.',
  },
  {
    term: 'Lock',
    also: ['locked card', 'locked', 'unlock'],
    topic: 'special',
    meaning:
      'Turn a rear-guard face down where it lies. It does nothing and nothing can take its place, until it stands up again at the end of its owner’s turn.',
  },
  {
    term: 'Dominate',
    also: ['dominated'],
    topic: 'special',
    meaning: 'One of your opponent’s units attacks for you.',
  },
  {
    term: 'Hollow',
    also: ['hollowed'],
    topic: 'special',
    meaning:
      'When this unit arrives, you may make it hollowed: it can do more, and is retired at the end of the turn.',
  },
  {
    term: 'Ritual',
    topic: 'special',
    meaning: 'This ability only works with that many grade 1 cards in your drop.',
  },
  {
    term: 'Shinken Hissatsu',
    topic: 'special',
    meaning: 'This ability only works with three or more cards in your damage zone.',
  },
  {
    term: 'Training',
    also: ['conducting Training', 'conducts Training', 'Kiwame'],
    topic: 'special',
    meaning:
      'With Training Equipment, one of your cards trains in the order zone until your ride deck is empty. Then you can ride its Kiwame form, and a crest makes all of your cards with that name grade 3 units with new abilities.',
  },
  {
    term: 'Event',
    topic: 'special',
    meaning:
      'A kind of set order. You can only play one while your order zone has no Event with another name.',
  },
  {
    term: 'Forge',
    topic: 'special',
    meaning:
      'Calls a unit from your deck once a turn. The more of them you have, the more units you can choose from.',
  },
  {
    term: 'Protection Charm',
    also: ['Protection Charm gauge'],
    topic: 'special',
    meaning:
      'A gauge of one of your rear-guards. In your opponent’s turn, you may discard it to keep that unit on its circle.',
  },
  {
    term: 'originalDress',
    also: ['original dress'],
    topic: 'special',
    meaning: 'A card under a unit that was placed with overDress. It goes to the drop when that unit leaves.',
  },
  {
    term: 'outerDress',
    also: ['outer dress'],
    topic: 'special',
    meaning: 'The unit that lies on top of an originalDress.',
  },
  {
    term: 'RevolDress',
    also: ['DrægDress'],
    topic: 'special',
    meaning:
      'Youthberk’s ability: after his attack he changes into another form from your hand and attacks again, then changes back at the end of the turn.',
  },
  {
    term: 'RevolForm',
    also: ['DrægForm'],
    topic: 'special',
    meaning: 'One of the forms Youthberk takes with RevolDress or DrægDress, each with its own strength.',
  },
  {
    term: 'Final Rush',
    topic: 'special',
    meaning:
      'A state that decks with Bruce enter, usually for one turn. Many of their units become stronger or stand up again while it lasts.',
  },
  {
    term: 'Final Burst',
    topic: 'special',
    meaning: 'A stronger Final Rush. It counts as Final Rush for every card that asks for it.',
  },
  {
    term: 'Alchemagic',
    topic: 'special',
    meaning:
      'Play two normal orders as one: add one from your drop to the one you are playing, pay both costs and get both effects.',
  },
  {
    term: 'World',
    also: ['worlds', 'Dark Night', 'Abyssal Dark Night'],
    topic: 'special',
    meaning:
      'Set orders that bring on the night. With one in your order zone it is Dark Night, with two or more Abyssal Dark Night, as long as only Worlds are there.',
  },
  {
    term: 'Shadow Army',
    topic: 'special',
    meaning: 'A token with 15,000 power that can boost, called by decks that play Worlds.',
  },
  {
    term: 'Prison',
    also: ['imprison', 'imprisoned'],
    topic: 'special',
    meaning:
      'A set order that holds your opponent’s cards. They can buy prisoners free in their main phase, as printed on the prison.',
  },
  {
    term: 'Strategy',
    also: ['Strategies', 'strategic'],
    topic: 'special',
    meaning:
      'A kind of set order that decks with Avantgarda put in place and then spend for their abilities.',
  },
  {
    term: 'Product',
    also: ['Operate', 'operated'],
    topic: 'special',
    meaning:
      'Machines that decks with Welstra keep in the order zone. To operate one means to use its “Operate” ability.',
  },
  {
    term: 'TS',
    also: ['Brave Knights'],
    topic: 'special',
    meaning:
      'A machine of the Brave Knights. Each has a pilot, who can come back from your drop when it is called, and makes it stronger from the place behind.',
  },
  {
    term: 'Base',
    also: ['Scout', 'scouted'],
    topic: 'special',
    meaning:
      'A kind of set order, such as the home of the Galactic B-Heroes. To scout a card means to put it there face up, ready to be called later.',
  },
  {
    term: 'Music',
    topic: 'special',
    meaning:
      'An order that stays on the circle behind your vanguard for the rest of the turn. The unit there is retired, and Music goes to the drop when you call one over it.',
  },
  {
    term: 'Attack card',
    also: ['Attack cards', 'Hitting Attack', 'Pinching Attack', 'Throwing Attack'],
    topic: 'special',
    meaning:
      'A set order of a Mushiking deck. When one of your beetles attacks, you can rest an Attack card to use it. The better it suits that beetle, the more it does.',
  },
  {
    term: 'Finishing Attack',
    also: ['Super Finishing Attack'],
    topic: 'special',
    meaning:
      'How a Mushiking beetle fights. An Attack card compares its own conditions with the Skill, the Finishing Attack, and the Super Finishing Attack of the beetle that attacks.',
  },
  {
    term: 'Memory',
    topic: 'special',
    meaning:
      'The order zone of a deck with the Quintuplets, once their crest is there. Only cards of the five sisters stay in it, and many abilities count the different names among them.',
  },
  {
    term: 'Grimoire',
    topic: 'special',
    meaning:
      'A mark on the set orders that Frieren collects in her order zone. Each does something when it arrives there, and Frieren can use that again.',
  },
  {
    term: 'Dragontree marker',
    also: ['marker', 'markers', 'Dragontree'],
    topic: 'special',
    meaning: 'A marker on one of your rear-guard circles. Some decks grow stronger with every one of them.',
  },
  {
    term: 'Malwyrm',
    topic: 'special',
    meaning:
      'A state that Varga Dragres enters when he rides over a different form of himself. It lasts for the rest of the match.',
  },
  {
    term: 'Glitter',
    topic: 'special',
    meaning:
      'The mark of those who seek the Fire Regalis, such as Tamayura or Rorowa. An ability behind this mark and a name only works while your vanguard is the Glitter of that name.',
  },
  {
    term: 'Ace Unit',
    topic: 'special',
    meaning: 'A mark on units so strong that a deck may only have one card with it.',
  },
  {
    term: 'Mental Pollution',
    topic: 'special',
    meaning:
      'A state that Sybilt puts rear-guards in. They are stronger for a turn, and retire when it ends.',
  },
  {
    term: 'Happy Toys',
    topic: 'special',
    meaning: 'A mark on the toys that belong to Heartluru. Other cards look for it.',
  },
  {
    term: 'Prisoner',
    topic: 'special',
    meaning: 'A mark on the prisoners of Gehenasia, who go with Seza. Other cards look for it.',
  },
  {
    term: 'Arms',
    also: ['Arm', 'Armed'],
    topic: 'special',
    meaning:
      'A card that arms your vanguard shares its circle and lends it its abilities. There is room for one of each kind: Right Deity Arms, Left Deity Arms, Völundr, and the Items of Buddyfight. A new vanguard takes the Arms over if it fits what they ask for.',
  },
  {
    term: 'Völundr',
    topic: 'special',
    meaning:
      'The mark of a fighter and the Valkyrie who becomes his weapon. With a name behind it, you can call the unit, or play it as an order that arms the vanguard of that name.',
  },
  {
    term: 'D-Legion',
    also: ['Legion', 'Mate Unit', 'Seek Mate'],
    topic: 'special',
    meaning:
      'Against a vanguard of grade 3 or greater, put four cards from your drop back into your deck, and a partner from there joins your vanguard. Both attack together with the sum of their power. Each vanguard can do so once.',
  },
  {
    term: 'Alchemix',
    topic: 'special',
    meaning: 'Several rear-guards with different names go under a token and become one body with it.',
  },
  {
    term: 'DressBoost',
    topic: 'special',
    meaning: 'An ability of a boosting unit. It gives power for each Arms your vanguard is armed with.',
  },
  {
    term: 'Gauge',
    also: ['gauge zone', 'regress gauge', 'Arma gauge', 'ArmaArms'],
    topic: 'special',
    meaning:
      'A card in the gauge zone. Liael’s cards count their regress gauges, and an Arma gauge strengthens the unit it belongs to. In Buddyfight, gauges are paid for orders, abilities, and call costs: each one goes to your drop zone.',
  },
  {
    term: 'Flag',
    also: ['Raise the Flag', 'say Raise the Flag', 'say Raise the Flag!', 'Buddyfighter'],
    topic: 'special',
    meaning:
      'The starting vanguard of a Buddyfight deck. It names the World whose cards you can use, and makes you a Buddyfighter, who can play Arms and has a Buddy Monster.',
  },
  {
    term: 'Buddy Monster',
    also: ['Buddy Call'],
    topic: 'special',
    meaning:
      'The unit of your ride deck that you put into the order zone when the fight begins. Every card with its name is your Buddy Monster, and a Buddy Call brings one from the order zone to the field.',
  },
  {
    term: 'Call Cost',
    topic: 'special',
    meaning:
      'What has to be paid whenever a unit is called to a rear-guard circle, also by an ability. A unit that is not paid for goes to the drop zone.',
  },
  {
    term: 'Buddy Soul',
    topic: 'special',
    meaning:
      'The cards beneath a rear-guard or a set order of Buddyfight. They move with it, and go to the drop zone when it leaves.',
  },
  {
    term: 'Soulguard',
    topic: 'special',
    meaning:
      'When an attack or an effect would remove this unit from its circle, you may put a card of its Buddy Soul into the drop zone to keep it there.',
  },
  {
    term: 'Link Attack',
    topic: 'special',
    meaning: 'Units in this state add their power to the attack of your other unit until the battle ends.',
  },
  {
    term: 'Double Attack',
    topic: 'special',
    meaning:
      'At the end of its attack, you may pay the cost to stand this rear-guard again, if your grade 3 or greater vanguard is still standing.',
  },
  {
    term: 'Shadow Dive',
    topic: 'special',
    meaning: 'While this unit attacks, your opponent cannot intercept.',
  },
  {
    term: 'Spectral Strike',
    topic: 'special',
    meaning:
      'When its attack hits a rear-guard, your opponent’s vanguard takes one damage, unless your own vanguard has the higher grade.',
  },
  {
    term: 'Impact order',
    also: ['Impact', 'Impact orders', 'Final phase', 'declare final phase', 'declare the final phase'],
    topic: 'special',
    meaning:
      'A finishing move of Buddyfight. It is not played like other orders: you use it from your hand at the end of your turn, and that is the final phase. Most Impact orders say that you can use only one in a match.',
  },
  {
    term: 'Sinastery',
    topic: 'special',
    meaning:
      'The last ability on a Prisoner. It is used when another one says so, and Seza can use those of Prisoners paid from your soul.',
  },
  {
    term: 'Plant',
    topic: 'special',
    meaning: 'A grade 0 token with 5,000 power that can boost.',
  },
  {
    term: 'OverSoul',
    also: ['Over Soul'],
    topic: 'special',
    meaning:
      'A mark on abilities of shamans. To pay for one, you put a rear-guard that it names, mostly a spirit, into your soul. Other cards ask whether your vanguard has used one this turn.',
  },
  {
    term: 'Horohoro Order',
    also: ['Jeanne Order', 'Lyserg Order'],
    topic: 'special',
    meaning: 'An order with the name of that shaman printed next to its type.',
  },
  {
    term: 'Skeleton Army',
    topic: 'special',
    meaning: 'A grade 0 token with 5,000 power that can boost, called by decks with Faust VIII.',
  },
  {
    term: 'Dangerous Skill',
    topic: 'special',
    meaning:
      'An ability of the cards that go with Dangerous Grandpa. It is used when he binds the card from your deck.',
  },
  {
    term: 'Retry',
    topic: 'special',
    meaning:
      'When a card lets a unit with this ability retry, it stands up again and gets 5,000 power, but its next attack has a critical and a drive of 1. Each unit can do so once a turn.',
  },
  {
    term: 'Version Up',
    topic: 'special',
    meaning: 'This ability only works if you persona rode this turn or have four or more damage.',
  },
  {
    term: 'Deal',
    topic: 'special',
    meaning:
      'A state that Black puts rear-guards in if you have Camera-chan. They are stronger for a turn, and can stand up again after his attack.',
  },
  {
    term: 'Oversized!',
    topic: 'special',
    meaning:
      'The state of both halves of Dekka-kun while the upper body stands in front of the lower body. Your opponent cannot choose them, and they guard together.',
  },
  {
    term: 'Explosive Growth',
    topic: 'special',
    meaning:
      'Call this unit onto one that its text describes, and that one is not retired. It stays beneath as the growth factor.',
  },
  {
    term: 'Growth Factor',
    topic: 'special',
    meaning:
      'A unit beneath one that was called onto it with Explosive Growth. It goes wherever that unit goes, unless it is left on its circle.',
  },
  {
    term: 'Zombie state',
    topic: 'special',
    meaning:
      'A state of units that Black called from your drop. One of them can stand up again after his attack, and all of them retire at the end of the turn.',
  },
  {
    term: 'Arcana',
    also: ['Arcana marker', 'Arcana markers'],
    topic: 'special',
    meaning:
      'The name behind this word belongs to the unit. It does nothing by itself, but some cards put markers with that name into your order zone, and other abilities count them.',
  },
  {
    term: 'Persona',
    topic: 'special',
    meaning:
      'A mark on the abilities that give a unit its persona, a token that lends it power and skills. Other cards can ask for it.',
  },
  {
    term: 'Persona Gauge',
    also: ['Persona token', 'Persona tokens'],
    topic: 'special',
    meaning:
      'The persona of a unit, which lies in the gauge zone. That of a rear-guard disappears when the unit leaves the field or is locked. That of your vanguard passes to the next one when you ride.',
  },
  {
    term: 'Skill',
    topic: 'special',
    meaning:
      'Something a persona can do for its unit. Whenever that unit attacks, you may use one skill of its personas, and pay the cost if there is one. On a Mushiking beetle, it is a word that Attack cards look at.',
  },
  {
    term: 'Awaken',
    also: ['awakened'],
    topic: 'special',
    meaning:
      'Put the persona named behind this word beside the one that the unit has. The unit then has the power and the skills of both.',
  },
  {
    term: 'Transfigure',
    also: ['transfigured'],
    topic: 'special',
    meaning:
      'Like awaken, but only while three or more markers in your order zone have the name of the unit’s Arcana.',
  },
  {
    term: 'Transform',
    also: ['transformed'],
    topic: 'special',
    meaning: 'The same as transfigure, on the personas of P5.',
  },
];

const byWord = new Map<string, GlossaryEntry>();
for (const entry of GLOSSARY)
  for (const word of [entry.term, ...(entry.also ?? [])]) byWord.set(plain(word), entry);

/** Finds the meaning of a word as it appears on cards or screens: "Counter-Blast 2", "(VC)", "rear-guards". */
export function lookUp(word: string): GlossaryEntry | undefined {
  const wanted = plain(word);
  return (
    byWord.get(wanted) ??
    byWord.get(wanted.replace(/ \d+$/, '')) ??
    byWord.get(wanted.replace(/s$/, '')) ??
    byWord.get(wanted.replace(/ (?:zone|ability|state)$/, ''))
  );
}

/** Matches at the start of a word first, then anywhere in the word, then in the meaning. */
export function searchGlossary(text: string): GlossaryEntry[] {
  // "Rear-guard", "rear guard" and "rearguard" are one word.
  const joined = (words: string): string => plain(words).replaceAll(' ', '');
  const wanted = joined(text);
  const rank = ({ term, also = [], meaning }: GlossaryEntry): number => {
    const words = [term, ...also].map(joined);
    if (words.some((word) => word.startsWith(wanted))) return 0;
    if (words.some((word) => word.includes(wanted))) return 1;
    return joined(meaning).includes(wanted) ? 2 : 3;
  };
  return GLOSSARY.map((entry) => ({ entry, rank: rank(entry) }))
    .filter((found) => found.rank < 3)
    .sort((a, b) => a.rank - b.rank)
    .map((found) => found.entry);
}
