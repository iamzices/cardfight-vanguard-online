/**
 * The cards of six years say the same thing in slightly different words: "put it into your hand", "put it into hand",
 * "add it to your hand". Here every entry of a card's text gets the newest wording, so that the phrases of the reader
 * need to know only that one. Nobody but the reader sees the result.
 */
import { FACES } from '../pool.ts';

/** In brackets there are zones, which count, and reminders, which do not. */
const ZONE =
  /^\((?:(?:Front|Back) Row )?(?:VC|RC|GC|Hand|Drop|Soul|Order Zone|Bind Zone|Damage Zone|Ride Deck)[^ ]*\)$/i;

/** "(Active if you have three or more damage)": some reminders are the only place that says when an ability works. */
const CONDITION = /^\((?:This ability is )?active (?:if|when) /i;

/** What these mean is known, and so their reminders say nothing new. */
const KNOWN = /(\[Generation Break \d\]|\bRitual \d+) ?\((?:[^()]|\([^()]*\))*\)/g;

/** What belongs to the name of a card, such as "(Upper Body)". */
const IN_NAMES = new Set(FACES.flatMap(({ name }) => name.match(/\([^()]*\)/g) ?? []));

const withoutReminders = (entry: string): string =>
  entry.replace(KNOWN, '$1').replace(/ ?\((?:[^()]|\([^()]*\))*\)/g, (words: string, at: number) => {
    const inside = words.trim();
    // That is only so if an ability follows.
    if (CONDITION.test(inside))
      return /^\s*(?:[-–—:]|\[)/.test(entry.slice(at + words.length)) ? ` ${inside}` : '';
    return ZONE.test(inside) || IN_NAMES.has(inside) || !inside.includes(' ') ? words : '';
  });

type Change = string | ((...found: string[]) => string);
const CHANGES: [RegExp, Change][] = [
  [/\bon\(/g, 'on ('],
  [/\],(?=\w)/g, '], '],
  [/\bAddtional\b/g, 'Additional'],
  [
    /(?<=units in front of this unit,.*)\bif there are (\w+) or more units,/gi,
    'if there are $1 or more units in front of this unit,',
  ],
  [/\b(If you put a card, shuffle (?:the|your) deck)\. (If you chose [^.]*\.)/g, '$2 $1.'],
  // What a later sentence adds to a choice
  [
    /\bnormal units\b([^.]*)\. (If [^.]*), when you would choose cards from drop, you can also choose trigger units instead of only normal units/g,
    'normal units or, $2, trigger units$1',
  ],
  [
    /\bblitz order\b([^.]*)\. (If [^.]*), you may search for a ((?:set|normal) order) instead of a blitz order/g,
    'blitz order or, $2, $3$1',
  ],
  // Races and nations stand in other brackets, unless they are a part of a name.
  [/(^|[ (])'([A-Z][a-z]+)'/g, '$1<$2>'],
  [/"(Dark States|Ghost|Prayer Dragon|Hydragrum)"(?! in )/g, '<$1>'],
  [/\bPlay this card (?=with|if)\b/gi, 'Play this '],
  [
    /\bduring that battle, nullify all abilities of that attacking rear-guard, and it gets\b/gi,
    'until end of that battle, that unit loses all of its abilities, and gets',
  ],
  [
    /\bThen! If you are! An elementary student, or ([^!]+)! Search for\b/g,
    'If you are an elementary student, or $1, search for',
  ],
  [/\bback row center column(?: \(RC\))?/gi, 'back row center (RC)'],
  [/\bchoose a rear-guard\b(?=[^,.]* in your back row center\b)/gi, 'choose one of your rear-guards'],
  [/\bfrom among the cards you looked(?: at)?\b/gi, 'from among them'],
  [/\bperform "([^"]+)" or "([^"]+)"(?=\.|$)/gi, 'perform one of the following.\n$1.\n$2'],
  [/\bby card abilities during this turn\b/gi, "by a card's ability this turn"],
  [/\byour units did not\b/gi, 'your unit did not'],
  [/\bwith a (?=")/g, 'with '],
  [/\bwith"/g, 'with "'],
  [/\bactivate all of the effects below\b/gi, 'perform all of the following'],
  [/\bif you hand has\b/gi, 'if hand has'],
  [/\b100 Million\b/gi, '100000000'],
  [/\breduced by \((\d)\)/gi, 'reduced by $1'],
  [/\bput it on top of the deck\b/gi, 'put it on the top of the deck'],
  [/\n[·•] ?/g, '\n'],
  // A line of a list that is an ability of its own
  [/^• ?(?=(?:\[[^\]]+\] ?- ?)?\[(?:AUTO|ACT|CONT)\])/i, ''],
  [/<critical(?: triggers?)?>/gi, 'critical trigger'],
  // Brackets, and spaces around them
  [/^((?:\[[^\]]+\]|[A-Za-zô ]+)(?: ?\(active [^()]*\))?) ?- ?(?=\[(?:AUTO|ACT|CONT)\])/i, '$1 - '],
  [/\]\((Hand|Drop|Soul)\)/gi, ']$1'],
  [/\[(Soul|Counter|Energy)-(Charge|Blast)\] ?(\d+)/gi, '[$1-$2 $3]'],
  [/ {2,}/g, ' '],
  [/ !/g, '!'],
  [
    /\byou have an? ([^,.]*?\bcard) in (?:your )?(soul|drop|order zone)( with [^,.]*)?(?=[,.])/gi,
    '$2 has a $1$3',
  ],
  // Conditions of their own that some cards write into the head of an ability and others behind it
  [/:? ?Ritual (\d+) ?: ?/g, '[Ritual $1]:'],
  [
    /^(\[AUTO\][^:]*)(:.*?),? and you did not resolve the \[AUTO\] ability of a card with the same card name as this (?:unit|card) this turn,/i,
    '$1[1/turn with this card name]$2,',
  ],
  // What has happened to the unit this turn is a condition for an [ACT] ability.
  [/(\[ACT\][^:]*:) ?When this unit is (placed [^,]*? this turn,)/i, '$1If this unit was $2'],
  [/""([A-Za-z][^"]+)""/g, '"$1"'],
  // "[COST][choose two …, and put them …]" is no different from "[COST][put two … …]"
  [/(?<=[[&] ?)choose (an?|two|three) ([^,\]]*?), and (put|discard|retire|bind) (?:it|them)\b/gi, '$3 $1 $2'],
  // A cost of several parts, which old prints put into brackets of their own
  [/(\d)\] ?& ?\[(?=(?:Counter|Soul|Energy)-Blast)/g, '$1 & '],
  [/(\d)\] ?& ?(?=[a-z[])/gi, '$1 & '],
  [/(\[Soul-Blast \d)\] (trigger units?) or \[/gi, '$1 $2 or '],
  [/\bif it (?:isn't|is not|if not)\b/gi, 'if it is not'],
  [/\b(discard it|put it into \w+) if not\b/gi, '$1 if it is not'],
  [
    /\bif ((?:it|that [^,."]+) is (?:"[^"]*"|[^,."])+), ([^,.]+), and if (?:it is )?not, ([^,.]+)/gi,
    '$2 if $1, and $3 if it is not',
  ],
  // At the end of the battle, "it" is no longer the zone that the condition at the beginning was about.
  [
    /(\b(drop|soul|bind|order zone) has \w+ or more [^.]*, at the end of that battle, [^.]*\bif) it has\b/gi,
    '$1 $2 has',
  ],
  // It is the end of the battle already.
  [/^(\[AUTO\][^:]*:at the end of the battle\b.*?), at the end of that battle, /i, '$1, '],
  [/\baccording to your bind zone's cards\b/gi, 'according to the cards in your bind zone'],
  // Zones that are the player's own unless the text says otherwise
  [
    /\b(?:your|the|their) (hand|soul|drop zone|drop|damage zone|bind zone|bind|order zone|memory|ride deck|crest zone|trigger zone)\b/gi,
    '$1',
  ],
  [/\bdrop zone\b/gi, 'drop'],
  [/\bbind zone\b/gi, 'bind'],
  [/\byour deck\b/gi, 'the deck'],
  [/\b(?:into|to) (hand|soul|drop|bind|damage zone|order zone)\b/gi, 'into $1'],
  [
    /\b(put(?: (?:"[^"\n]*"|[^.,"\n])*?)?) in (hand|soul|drop|bind|damage zone|order zone|crest zone|trigger zone)\b(?! into\b)/gi,
    '$1 into $2',
  ],
  [/\b(top|bottom) of deck\b/gi, '$1 of the deck'],
  [/\bfrom deck\b/gi, 'from the deck'],
  [/\badd (it|them) into hand/gi, 'put $1 into hand'],
  [/\blook at (\w+) cards from the top of the deck/gi, 'look at the top $1 cards of the deck'],
  [/\blook at the top (\w+) cards? from the deck/gi, 'look at the top $1 cards of the deck'],
  [/\blook at top card\b/gi, 'look at the top card'],
  [/\bto (?:a |your |an? open )?\(RC\)(?= as \[Rest\])/gi, 'to (RC)'],
  [/\bto (?:a|your) \(RC\)/gi, 'to (RC)'],
  [/\bplaced on \(GC\)/gi, 'put on (GC)'],
  [/\bopponent's card's (effects?)\b/gi, "opponent's card $1"],
  [/\bduring your opponent's turn\b/gi, "during your opponent's turn"],
  [/\buntil the end of\b/gi, 'until end of'],
  [/\bat the end of the battle that\b/gi, 'at the end of the battle'],
  [/\ball your\b/gi, 'all of your'],
  [/\b(imprisons?) (it|them) in your prison\b/gi, '$1 $2'],
  [/\bchoose up to one\b/gi, 'choose up to one'],
  [/\bduring (ride|main|battle) phase\b/gi, 'during the $1 phase'],
  [
    /\b(choose (?:a|an|one|two|up to \w+) unit cards?) from (\w+) with ("[^"]+") in (?:its|their) card names?/gi,
    '$1 with $3 in its card name from $2',
  ],
  [/\b(over|xover)dress state\b/gi, '[$1Dress] state'],
  [/\bcard names\b/gi, 'card name'],
  // Whole phrases that a few cards put differently
  [/\bby (a|your) card effects?\b/gi, "by $1 card's ability"],
  [/\brevealed for your drive check\b/gi, 'revealed during your drive check'],
  [/\bno other rear-guards of any player\b/gi, 'no other rear-guards'],
  [
    /\bDuring the (\w+) battle or more of (?:your|this) turn, /gi,
    'During your turn, if it is the $1 battle of this turn or more, ',
  ],
  [/\ball of your cards from\b/gi, 'all cards from'],
  [
    /\bput ((?:an?|one|two|three) cards?[^&\],]*?) on the bottom of (?:the|your) deck from (?:your )?(drop|hand|soul)\b/gi,
    'put $1 from $2 on the bottom of the deck',
  ],
  [
    /\breturn (that unit|those units|this unit) from \(RC\) (?:in)?to (?:your )?hand/gi,
    'return $1 into hand',
  ],
  [
    /(^|[.,:\n] ?)your ((?:front|back) row rear-guards(?: in the same column as this unit)?) gets? /gi,
    '$1all of your $2 get ',
  ],
  [/\bRetire all of those chosen (?:rear-guards|units)\b/gi, 'Retire them'],
  [/\ball of (?:the|those) chosen (?:rear-guards|units) get\b/gi, 'they get'],
  [/\bthat chosen (?:vanguard|unit|rear-guard)\b(?! gets\b)/gi, 'that unit'],
  [/\bor have a grade\b/gi, 'or you have a grade'],
  [/\bwith a grade (less|greater)\b/gi, 'with grade $1'],
  [/\bif it is grade (less|greater)\b/gi, 'if it is a card with grade $1'],
  [
    /\bwith (?:a )?different card names? (?:as|from) (this (?:unit|card)|your vanguard)\b/gi,
    'with a different card name from $1',
  ],
  [/\band different card name from\b/gi, 'and a different card name from'],
  [/("[^"\n]+") is in (?:your )?(soul|bind|drop|order zone)\b/gi, '$2 has $1'],
  [
    /\b(cards?|units?|orders?) with ("(?!Boost|Intercept|Resist|\[)[^"]+") (?=from |was attacked)/gi,
    '$1 with $2 in its card name ',
  ],
  [/\bsearch for (\w+) cards? instead of one\b/gi, 'choose $1 cards instead of one'],
  [/\blook at a number of cards from\b/gi, 'look at cards from'],
  [/\bput that card into (?:your )?hand if it is\b/gi, 'put it into hand if it is'],
  [/\bdid not reveal a card from (?:the|your) deck\b/gi, 'did not reveal a card'],
  [/\b(a|your) card's effects?\b/gi, "$1 card's ability"],
  [/\bby the effect of your\b/gi, 'by the ability of your'],
  [/\bby the cost of your vanguard\b/gi, "for the cost of your vanguard's ability"],
  [/\bat the end of turn\b/gi, 'at the end of that turn'],
  [/\bof that turn or more\b/gi, 'of this turn or more'],
  [/\bthis is the (\w+) battle\b/gi, 'it is the $1 battle'],
  [/\bgets, "/g, 'gets "'],
  [/\bwith the same name as\b/gi, 'with the same card name as'],
  [/\bis being attacked\b/gi, 'is attacked'],
  [/, you \[(Soul|Counter|Energy)-Charge/gi, ', [$1-Charge'],
  [/, you discard a card from hand\b/gi, ', choose a card from hand, and discard it'],
  [/\b(?:Perform )?all of the effects below\b/gi, 'perform all of the following'],
  [/\bperform one of the effects below\b/gi, 'perform one of the following'],
  [/\bperform the following according to ([^.\n]+)(?=\n)/gi, 'perform one of the following according to $1.'],
  [/\b(choose \w+ face up cards?) in damage zone\b/gi, '$1 from damage zone'],
  [/\bchoose a unit (with "[^"]+" in its card name), and\b/gi, 'choose one of your units $1, and'],
  [
    /\bboosted and it was placed from drop this turn, if\b/gi,
    'boosted, if this unit was placed from drop this turn,',
  ],
  [/\bdiscard the remaining(?! revealed)\b/gi, 'discard the rest'],
  [
    /\b(choose (?:(?!(?:the|same) number of)[^.,\n])*?) in ((?:your opponent's )?(?:drop|soul|hand|bind|order zone)), /gi,
    '$1 from $2, ',
  ],
  [/(\[Rest\] [^\],&]*?) (?:in|from) (?:the )?order zone\]/gi, '$1 from order zone]'],
  [/\bduring the battle this unit attacked, they must\b/gi, 'for the battle this unit attacked, they must'],
  [/\bthe attack (?:of the unit this unit boosted|boosted by this unit)\b/gi, 'the attack this unit boosted'],
  [/\bthe attack of your ((?:"[^"\n]*"|[^.,"\n])*?) (hits|does not hit)\b/gi, "your $1's attack $2"],
  [/\b(?:equal to or less than|lower than or equal to)\b/gi, 'less than or equal to'],
  [/(\[Power\] \d+ or less) card from\b/gi, '$1 from'],
  [
    /\bthis unit is placed on \(RC\) or (?:put on )?\(GC\)( [^,]+)(?=,)/gi,
    'this unit is placed on (RC)$1 or put on (GC)$1',
  ],
  [/\bplaced on \(RC\)( [^,]+?) or on \(GC\)/gi, 'placed on (RC)$1 or put on (GC)'],
  [/\ball ("[^"]+") and ("[^"]+") on your\b/gi, 'all $1 or $2 on your'],
  [
    /(^|[,.:\n"] ?(?:and )?)your ((?:other )?(?:front row |back row )?(?:units|rear-guards)[^.,"]*?) (get|cannot) (?=\[|"|drive|be )/gi,
    '$1all of your $2 $3 ',
  ],
  [/(?<![[\w"]|& |or )(Energy|Soul|Counter)-(Charge|Blast) (\d)(?!\d?\])/gi, '[$1-$2 $3]'],
  // Which cards are paid with, which some cards write behind the brackets
  [
    /\[Soul-Blast (\d)\] ((?:grade \d |trigger )?(?:card|unit)s?(?: with "[^"]+" in its card name)?|<[^<>]+>)(?= or \[|,|")/gi,
    '[Soul-Blast $1 $2]',
  ],
  [
    /(gets \[Power\] \+(\d+) until end of [^.]*\. (?:Then, )?If [^.]*?, (?:this unit|it) gets \[Power\] \+\d+) instead\./gi,
    '$1 instead of +$2.',
  ],
  [/\bthis cost may be paid with\b/gi, 'this cost can be paid with'],
  [/\byou may pay ("\[[^\n]+?\]") for this cost\b/gi, 'this cost can be paid with $1'],
  [/ from hand and put (it|them)\b/gi, ' from hand, and put $1'],
  [/(\[Discard (?:a card|\w+ cards))(?=\])/gi, '$1 from hand'],
  [/\bfrom among it\b/gi, 'from among them'],
  [/\bplaced on \(RC\) with (an?|your) /gi, 'placed on a (RC) with $1 '],
  [/(?<!all of )\bthose called units get\b/gi, 'they get'],
  [/\bput the cards not chosen on\b/gi, 'put the rest on'],
  [/\byou may "\[Soul-Blast 1\]" instead of\b/gi, 'you can ride with "[Soul-Blast 1]" instead of'],
  [/\bYou can play one more (?:blitz )?order this turn\b/gi, 'You can play an additional order this turn'],
  [/, they choose\b/gi, ', your opponent chooses'],
  [/\bchoose up (?=(?:one|two|three) )/gi, 'choose up to '],
  [/\bmay only attack on the fourth battle of each turn\b/gi, 'cannot attack if it is not the fourth battle'],
  [/\bretired by any card's ability\b/gi, "retired by a card's ability"],
  [/\bby any (?:player's )?card(?:'s)? ability\b/gi, "by a card's ability"],
  [/, you and your opponent draw a card\b/gi, ', you and your opponent draw one card'],
  [/\bnormal unit rear-guard\b/gi, 'normal rear-guard'],
  [/\breturn the rest (?:in)?to the deck and shuffle it\b/gi, 'return the rest into the deck and shuffle it'],
  [/, then, if /gi, '. Then, if '],
  [/\[(Power|Critical|Shield)\](?=\d)/g, '[$1] '],
  [/\buntil end of (?:the|your) opponent next turn\b/gi, "until end of your opponent's next turn"],
  [/\buntil end of opponent's next turn\b/gi, "until end of your opponent's next turn"],
  [/\beach of order zone's set order\b/gi, 'each set order in order zone'],
  [/\ball of your chosen units get\b/gi, 'they get'],
  [
    /\bthis unit's \[Power\] increases or decreases to (\d+)/gi,
    "increase or decrease this unit's [Power] to $1",
  ],
  [/\b(imprison .*?rear-guards) in your prison\b/gi, '$1'],
  [/, or (?=discard it|put it (?:on|into))/gi, ' or '],
  [/\ball of the cards from\b/gi, 'all cards from'],
  [/\bbind a card from the top of the deck\b/gi, 'bind the top card of the deck'],
  [/\bwhen your other units are placed\b/gi, 'when your other unit is placed'],
  [/\bwhen the rear-guard's attack this unit boosted\b/gi, 'when the attack this unit boosted'],
  [/\bcannot move to other \(RC\) nor boost\b/gi, 'cannot move to another (RC), and cannot boost'],
  [/(markers?|\(RC\)), put (an?) (?=[\w -]+ marker)/gi, '$1, and put $2 '],
  [/\bplaced on \(VC\) or \(RC\)/gi, 'placed'],
  [/\b(?:among )?those revealed cards\b/gi, (words) => words.replace(/those/i, 'the')],
  [
    /\bthe revealed card's grade is less than or equal to (?:the|your) vanguard's grade\b/gi,
    "the revealed card is less than or equal to your vanguard's grade",
  ],
  [/\bduring the battle (?:that )?this unit attacks,/gi, 'during the battle this unit attacked,'],
  [/\bopponent's card is placed\b/gi, "opponent's unit is placed"],
  [/\bany players' /gi, "any player's "],
  [/\bYour (\w[^.]*? tokens?) cannot\b/g, 'All of your $1 cannot'],
  [/, and also gets\b/gi, ', and gets'],
  [/(\[Put this unit into soul), and put /gi, '$1 & put '],
  [
    /\bIf (?:the \[Soul-Charge\] card was|you \[Soul-Charge\]) a (trigger|normal) unit\b/gi,
    'If a $1 unit was [Soul-Charge]',
  ],
  // The second question is one of its own, not one for when the answer to the first was yes.
  [
    /(\bwas \[Soul-Charge\], [^.]*?), and if it was (?:a )?(trigger|normal) unit\b/gi,
    '$1. If a $2 unit was [Soul-Charge]',
  ],
  [/\bif that (?:revealed )?(?:card )?is (an?) /gi, 'if it is $1 '],
  // "It" is this one there, whatever has been chosen since.
  [/\b(if the revealed card is [^,.]+), discard it\b/gi, '$1, discard the revealed card'],
  [/\bthe card that was put into hand by this effect\b/gi, 'the card put by this effect'],
  [/\bin the deck\.$/gi, 'in a deck.'],
  [/\bcannot attack (?:the|your opponent's) vanguard\b/gi, 'cannot attack vanguards'],
  [/\b(attacks a grade \d or greater) card\b/gi, '$1 unit'],
  [/\bby your opponent's effects\b/gi, "by your opponent's card effects"],
  [/\bit is the (\w+) battle this turn\b/gi, 'it is the $1 battle of this turn'],
  [/\buntil end of your opponent's turn\b/gi, "until end of your opponent's next turn"],
  [/\byou have a total of\b/gi, 'there are a total of'],
  [/\b(different <[^>]+>) in drop (other than <[^>]+>)/gi, '$1 $2 in drop'],
  [/\bby the effect of "/gi, 'by the ability of "'],
  [/\banother grade (\d) in the same column\b/gi, 'another grade $1 unit in the same column'],
  [/\byour \(VC\) (has|or soul has)\b/gi, '(VC) $1'],
  [/\bplaced from (drop|hand|soul) to \(RC\)/gi, 'placed on (RC) from $1'],
  [/\bfor the battle your rear-guard attacked\b/gi, 'for the battles your rear-guards attacked'],
  [
    /\b(If you (?:did not )?(?:call(?:ed)?|put|chose|choose|bound|bind)) a card by this effect\b/gi,
    '$1 a card',
  ],
  [/\binstead of\+(\d)/gi, 'instead of +$1'],
  [/\bwith card names? different from this card\b/gi, 'with a different card name from this card'],
  [/\bwould attack, choose (a card [^,.]*), and you may bind it\./gi, 'would attack, you may bind $1.'],
  [/\bdifferent from this card\b/gi, 'and a different card name from this card'],
  [/\bthat is different from the cards in\b/gi, 'with a different card name from the cards in'],
  // "Three or more different set orders"
  [
    /\b(or more|number of|for each|for every \w+) different (?!card name|grade(?! \d)|[^,.!]+ and different )([^,.!]+?)(?=[,.!]| in (?:bind|order)\b)/gi,
    '$1 $2 with different card name',
  ],
  [/\b(chose \w+ cards) for this effect\b/gi, '$1'],
  [/\[GC\]/g, '(GC)'],
  [/\bwithout sentinel\b/gi, 'without "Sentinel"'],
  [
    /\bfor the battle that that rear-guard attacks this turn\b/gi,
    'for the battle that rear-guard attacks this turn',
  ],
  [/\bthis card becomes ("[^"]+")/gi, 'this card is regarded as $1'],
  [
    /\bthis unit gets the \[Power\] of that unit until\b/gi,
    "increase this unit's [Power] by that unit's [Power] until",
  ],
  [/\b(until end of turn)! ?$/gi, '$1.'],
  [/\."(until end of)/gi, '." $1'],
  [/(choose [^.,]*?unit, and it gets|and it gets) \+(\d+)(?= until)/gi, '$1 [Power] +$2'],
  [
    /(look at the top \w+ cards of the deck, choose (?:up to one|any number of)(?:(?!from among them|up to one)[^,.])*), (?=reveal|put)/gi,
    '$1 from among them, ',
  ],
  [/\band for the battle this unit attacked, when\b/gi, 'and during the battle this unit attacked, when'],
  [
    /, and during this battle, this unit's \[Power\] increases by (the original \[Shield\] of the card put into drop)\b/gi,
    ", and until end of that battle, increase this unit's [Power] by $1 by this effect",
  ],
  [/\bimprison (that retired card) in your prison\b/gi, 'imprison $1'],
  [/\bfrom among the revealed cards, and discard the rest\b/gi, 'from among them, and discard the rest'],
  [/\breveal and put it into hand\b/gi, 'reveal it and put it into hand'],
  [/\border zone have\b/gi, 'order zone has'],
  [/\bchoose one of your (unit cards[^.,]*?) from order zone\b/gi, 'choose one $1 from order zone'],
  [/\bdrive-(\d)/gi, 'drive -$1'],
  [
    /\bthe number of cards in soul with ("[^"]+") in their different card name\b/gi,
    'the number of cards with $1 in their card name with different card name in soul',
  ],
  [/\bsearch the deck, (\w+),? or (\w+)\b/gi, 'search the deck or $1 or $2'],
  [/\bsearch the deck, (\w+), (?!or\b)/gi, 'search the deck or $1, '],
  [/\bif you returned five cards\b/gi, 'if you returned five or more cards'],
  [/\bchoose one of your opponent's card imprisoned\b/gi, "choose one of your opponent's cards imprisoned"],
  [/\bput one other rear-guard into soul\b/gi, 'put another rear-guard into soul'],
  [/\bfor each grade of the chosen card for this cost\b/gi, 'for each grade of the card put for this cost'],
  [/\bwith the XoverDress ability\b/gi, 'with the [XoverDress] ability'],
  [
    /\bchoose up to one card each with ("[^"]+") or ("[^"]+") in their card name from (\w+)/gi,
    'choose up to one card with $1 in its card name and up to one card with $2 in its card name from $3',
  ],

  [/(played from drop, and) Play this if\b/g, '$1 play this if'],
  [/\bthe cost of all original \[AUTO\] abilities\b/gi, 'the cost of its original [AUTO] abilities'],
  [/\bput each of the rest on the top or bottom\b/gi, 'put the rest on the top or bottom'],
  [/, if an order card was revealed by this effect\b/gi, '. If an order card was revealed by this effect'],
  [/, then, (?=\[COST\])/gi, '. Then, '],
  [/\bwith the same card name as that, reveal\b/gi, 'with the same card name as that unit, reveal'],
  [/\bmove it to an open front row\.$/gi, 'move it to an open front row (RC).'],
  [/\.\.$/, '.'],
  [
    /(\byou called \w+ or more rear-guards this turn\b.*\bif you called \w+ or more rear-guards)(?=,)/gi,
    '$1 this turn',
  ],
  // A unit that stands already cannot do it.
  [/(\[Stand\] (?:this unit|it)\. If you) do\b/g, '$1 [Stand] it'],
  [/\b(you may draw a card\. If you) drew a card\b/gi, '$1 do'],
  [/\ba (?:deck|card) was not put in your opponent's\b/gi, "a card was not put into your opponent's"],
  [
    /\bchoose a rear-guard on your front row \(RC\) with\b/gi,
    'choose one of your front row rear-guards on (RC) with',
  ],
  [
    /\b((?:White|Black) Wings|Friend|Powerful) ability or (?=(?:Black|White) Wings|Powerful)/g,
    '$1 ability or the ',
  ],
  [/\binto damage zone face up\b/gi, 'into damage zone'],
  [
    /(look at the top \w+ cards of the deck, choose up to \w+ unit cards each with (?:"[^"]+") in their different card name), call\b/gi,
    '$1 from among them, call',
  ],
  [/\bchoose a normal unit on your \(RC\)/gi, 'choose one of your normal rear-guards'],
  [
    /, the next time you would Alchemagic an order and play it this turn,/gi,
    ', until end of turn, the next time you would Alchemagic an order and play it,',
  ],
  [
    /\bin its card name and a different card name from (this card|the card put into drop)\b/gi,
    'in its different card name from $1',
  ],
  [/\bthe unit called by this ability\b/gi, 'the unit called by this effect'],
  // No unit goes beneath itself.
  [
    /\b(choose one of your )(?=<[^<>]+> rear-guards, (?:and|if [^,]+,) put this unit into that (?:unit|card)'s buddy soul\b)/gi,
    '$1other ',
  ],
  [/\bin the \[overDress\] state or \[XoverDress\] state\b/gi, 'in the [overDress] or [XoverDress] state'],
  // No unit stays on (GC) for longer.
  [/^(\[CONT\]\(GC\)[^"]*) until end of that battle\.$/i, '$1.'],
  [/\n\[Happy Toys\]$/i, ''],
  [/(^|[.\n] ?)you choose (?=up to|one|a )/gi, '$1Choose '],
  [/, you choose (?=two)/gi, ', choose '],
  [/\bup to one ("[^"]+") and ("[^"]+") each\b/gi, 'up to one $1 and up to one $2'],
  [/\bsearch drop for (up to one [^,.]*), and (?=put it)/gi, 'choose $1 from drop, and '],
  [/\b(until end of turn, increase or decrease [^.]*?) until end of turn\b/gi, '$1'],
];

/** What a button or a question says: words of a card without its marks, beginning with a capital. Names keep theirs. */
export const withoutMarks = (words: string): string => {
  const plain = words
    .replace(/\[COST\]\[((?:[^\][]|\[[^\]]*\])*)\]/g, '$1')
    .replace(/("[^"[\]]+ \[[^"[\]]+\]")|[[\]•]/g, '$1')
    .replace(/\.$/, '')
    .trim();
  return `${plain[0]!.toUpperCase()}${plain.slice(1)}`;
};
/** "You may draw a card" as a question. */
export const question = (said: string): string => `${withoutMarks(said.replace(/^(?:you|they) may /i, ''))}?`;

/** One entry of a card's text in the words the reader knows. */
export const plainWords = (entry: string): string =>
  CHANGES.reduce((text, [from, to]) => text.replace(from, to as string), withoutReminders(entry)).trim();
