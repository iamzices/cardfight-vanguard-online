/**
 * What belongs in the game: every card with the mark of the Standard format. Vanguard's own come from the catalogue, and
 * the guests, which are the cards of other series, from the official list.
 */
import type { LineId } from '#cards/lines.ts';
import type { CardDef, Nation } from '#engine/types.ts';
import { lists, type Numbers } from './prints.ts';

/** Later releases are left out, so that running the import again never changes the game. */
export const FROZEN_ON = '2026-12-22';

/** Products that the catalogue files without their set code. */
const SET_CODES: Record<string, string> = {
  SS04: 'D-SS04',
  SS06: 'D-SS06',
  SS07: 'D-SS07',
  SS08: 'D-SS08',
  SS11: 'D-SS11',
  SSSB: 'DZ-SS04',
};
export const setCode = (abbreviation: string | null): string =>
  SET_CODES[abbreviation ?? ''] ?? (abbreviation ?? '').toUpperCase();

/** The P and V Clan Collections, History Collection and the Premium Decksets are printed without the Standard mark. */
const OTHER_FORMATS = /^(D-PS|D-PV|D-VS|DZ-PS)/;
/** Title sets and the CoroCoro deck pack, where all cards are guests. */
const GUEST_SETS = /^(D-TB|D-TTD|DZ-TB|DZ-SS05)/;
export const isStandard = (set: string): boolean =>
  /^(D|DZ)-/.test(set) && !OTHER_FORMATS.test(set) && !GUEST_SETS.test(set);

/** What the catalogue calls guests in the sets that they share with Vanguard's own cards. */
const GUESTS =
  /Quintuplet|Hololive|Mugendai|Bravern|Yakuza|Yumenokessho|CoroCoro|Osore Le Voile|Shinken Hissatsu|Touken|Camp of Acceptance|Under the Moonlit Night|Grandpa|Bebebebe|Dekka-?kun|miComet|YooTuber|"Midnight Timeleaper"|Apocalypse Reviver, Black/i;
/** Promotional guests that do not say so in their name. */
const GUEST_PROMOS = '051 318 384 571 572 747 748 794 795 924 1003 1004 1005 1006 1007 1241'
  .split(' ')
  .map((n) => `D-PR/${n}`);
/** Backs of tokens, and counters for energy: nothing to play with. */
const NOT_A_CARD =
  /Token Back|Token$|^Infinity Eyes$|^Dragontree$|^Fighter's Counter$|Energy Token|^Energy$/i;
/** The same card again: names that a later printing or a source spells differently. */
export const OTHER_SPELLINGS = [
  '0 Forbidden Evil-eye, Open',
  'Bolt Bremar Dragon',
  'Buoyantly Gaming, Gisele',
  'Caradinal Noid, Grunder',
  'Detonation Mutant, Bobalmine',
  'Earnescorrect Follower, Ortilmo',
  'Grinning Dragon Scale, Ilze',
  'Heavyweight Grizzly',
  'Knight of the Heavenly Piercing, Esalta',
  'Mass Bullets of Dust Storm, Irvines',
  'Seasong, Elestino',
  'Single Counterstrike, Kojiro Sasaki',
  'Sylvan Horned Beast, Momolna',
  'The Second Mythisch, "Midgardsomr" Garzorums',
  'The Second Mythisch, "Midgardsomrr" Garzorums',
  'The Second Mythisch, "Migardsormr" Garzorums',
];

/**
 * Cards that share their name with an earlier one but not its text, by the sets that have the new version. In a deck
 * they count as copies of each other.
 */
const NEW_VERSIONS: Record<string, string[]> = {
  'DZ-LBT02': ['Loving Pink, Francette'],
  'DZ-SS01': ['Elementaria Sanctitude'],
  'DZ-SS07': ['Elementaria Sanctitude'],
  'DZ-SS13': ['King of Knights, Alfred', 'Blaster Blade', 'Little Sage, Marron'],
  'DZ-SS14': [
    'Dragonic Overlord',
    'Dragon Knight, Nehalem',
    'Embodiment of Armor, Bahr',
    'Berserk Dragon',
    'Dragon Monk, Gojo',
  ],
  'DZ-SS15': [
    'Chronojet Dragon',
    'Smokegear Dragon',
    'Masergear Dragon',
    'Chronodragon Nextage',
    'Upstream Dragon',
    'Steam Fighter, Balih',
    'Steam Scara, Gigi',
    'Steam Breath Dragon',
  ],
  'DZ-BT15': [
    'Phantom Blaster Dragon',
    'Darkness Maiden, Macha',
    'Skull Witch, Nemain',
    'Blaster Dark',
    'Black Sage, Charon',
    'Blaster Javelin',
  ],
};
export const isNewVersion = (set: string, name: string): boolean =>
  NEW_VERSIONS[set]?.includes(name) ?? false;
/** What goes behind the name of a new version in its key. */
export const NEW = ' new';

/** Prints from before an erratum, of which there are corrected ones. */
export const OUTDATED = /^(?:Galactic Hero, (?:Unite Dianos|Direct Foriel)|Hero Base) ?/;

export const belongs = ({ id, name, race, text, token }: CardDef): boolean =>
  !token &&
  /^(D|DZ)-/.test(id) &&
  // Guests are numbered EX, replicas of the very first cards PGS, tokens and markers T. The game has its own list of
  // the tokens and markers that it needs.
  !/\/(?:EX|PGS|T\d)/i.test(id) &&
  !text.some((entry) => /^\(This .*cannot be put in(?:to)? a deck\)$/.test(entry)) &&
  !GUEST_PROMOS.includes(id) &&
  !GUESTS.test(`${name} ${race ?? ''}`) &&
  !NOT_A_CARD.test(name) &&
  !OTHER_SPELLINGS.includes(name);

/**
 * Guests, and souvenirs of tournaments, by set, apart from the sets where all are guests and from the other ones, where
 * guests are numbered EX.
 */
const MORE_GUESTS: Numbers = {
  'D-PR': '075 076 288 289 291 316 413 414 571 579 741 742 747 794 795 927 1241',
  'DZ-SS08': 'Re01 Re20 Re26',
  'DZ-SS15': 'Re39 Re40 Re41 Re42 Re43',
  BCS2022: 'VGS01 VGS02',
  BCS2425: 'VGS01 VGS02 VGS05 VGS06',
  BSF2022: 'VGD01 VGD02',
  BSF2023: 'VGD01',
  BSF2025: '01A 01B 04',
  BSL2021: 'VGD01',
};
export const isGuest = (id: string): boolean =>
  GUEST_SETS.test(id) || /\/EX\d+$/.test(id) || lists(MORE_GUESTS, id);

/** Guests that share their name with the card before them, but not its text. */
const NAMESAKES: Numbers = { 'D-TB02': '013 039 041 043' };
/** Three trigger units are printed once for each of five series. They differ in nothing but their race. */
const VERSION = /^DZ-SS05\/10[4-6]([A-E])$/;
/** What goes behind the name of a guest in its key, where there are several with that name. */
export const versionOf = (id: string): string =>
  lists(NAMESAKES, id) ? NEW : (VERSION.exec(id)?.[1]?.toLowerCase() ?? '');

/** The nations as the sources call them. A few cards in Standard sets are filed under those of older formats. */
export const NATION_OF: Record<string, Nation> = {
  'Dragon Empire': 'dragon-empire',
  'Dark States': 'dark-states',
  'Brandt Gate': 'brandt-gate',
  'Keter Sanctuary': 'keter-sanctuary',
  Stoicheia: 'stoicheia',
  'Lyrical Monasterio': 'lyrical-monasterio',
  'Touken Ranbu': 'touken-ranbu',
  'Record of Ragnarok': 'record-of-ragnarok',
  'SHAMAN KING': 'shaman-king',
  'BanG Dream!': 'bang-dream',
  CoroCoro: 'corocoro',
  Buddyfight: 'buddyfight',
  'Persona Series': 'persona-series',
};

/** The companions of Fern, Frieren, and Stark, who go with any of the three. */
const COMPANIONS = [
  'Einsam Extermination, Fern',
  'Mage of a Peaceful Era, Frieren',
  'Confrontation With the Lord of the Mountain, Stark',
  'Barrier Analysis, Frieren',
  'Priest With Innate Talent, Sein',
  'Tomboyish Ice Mage, Lawine',
  'Talkative Killer, Übel',
  'Captain of the Northern Magic Regiment, Wirbel',
  'Cowardly Ice Mage, Kanne',
  'Illusionary Magic User, Land',
  'Defensive Magic',
];
/** The Brave Knights with their TS, who go with Bravern as well as with Superbia. */
const BRAVE_KNIGHTS = ['(Brave Knights)', '"TS"', 'Allied Task Force', 'Everything Will Be OK'];

/**
 * Parts of names that the cards of a ride line carry or quote, the race of the vanguard they ask for, or marks and
 * races that are printed on them. To these come the cards they name exactly, the Flags of its Buddyfighters, and the
 * lower grades of the ride.
 */
export const LINE_NAMES: Record<LineId, string[]> = {
  nirvana: ['Nirvana', 'Trickstar', 'Vairina', 'Blazing Heavenly'],
  varga: ['Varga'],
  overlord: ['Overlord'],
  eugene: ['Eugene'],
  gandeeva: ['Gandeeva'],
  shojodoji: ['Shojodoji'],
  baromagnes: ['Baromagnes'],
  drajeweled: ['Drajeweled', 'Jewel Core Dragon'],
  greedon: ['Greedon'],
  blangdmire: ['Blangdmire'],
  bruce: ['Bruce', 'Diabolos'],
  astroea: ['Almajestar', 'Astroea'],
  welstra: [
    'Welstra',
    'Mobile Kennel, Eingarten',
    'Assault Flight Carrier, Lubetzal',
    'Incandescent Flame Cannon, Abhasal',
    'Blitz Best Programmer, Strazer',
  ],
  avantgarda: ['Avantgarda', 'Blue Deathster', 'Strategy: '],
  seraph: ['Seraph', 'Galaxy Central Prison, Galactolus'],
  bhero: ['B-Hero'],
  orfist: [
    'Orfist',
    'Hollowing Moonlit Night',
    'Eclipsed Moonlight',
    'In the Darkness Nobody Knows',
    'Overcoming an Eternity',
    'Cardinal Noid, Routis',
    'Cardinal Noid, Cubisia',
  ],
  daiyusha: ['Dimensional Robo'],
  bastion: ['Bastion'],
  rezael: ['Rezael'],
  blaster: ['Blaster'],
  youthberk: ['Youthberk', 'RevolForm', 'Revolform', 'RevolDress'],
  hexaorb: ['Hexaorb'],
  alden: ['Alden', 'Clearsky Knight, Soudios', 'Knight of Heavenly Lasting, Tranquilia'],
  magnolia: ['Magnolia'],
  lianorn: ['Lianorn'],
  flagburg: ['Flagburg'],
  maelstrom: ['Maelstrom'],
  zorga: ['Zorga'],
  levidras: ['Levidras', 'Infinity Eyes'],
  clarissa: ['Clarissa', 'Earnescorrect'],
  kairi: ['Kairi', 'Astesice'],
  michu: ['Michu', 'All Set Up!'],
  krysrain: ['Krysrain'],
  mediell: ['Mediell'],
  siana: ['Siana', 'Gorgon'],
  shiranui: ['Shiranui'],
  chronojet: ['Chronojet', 'Chrono Dran'],
  harri: ['Harri'],
  messiah: ['Messiah'],
  starvader: ['Star-vader'],
  luard: ['Luard'],
  nightrose: ['Nightrose'],
  draegforce: ['Youth', 'DrægForm', 'Drægforce', 'DrægDress'],
  lisciafael: ['Lisciafael', 'Moonflower'],
  triumph: ['Triumph Dragon'],
  kotihblaze: ['Kotihblaze'],
  alphard: ['Alphard'],
  wirbel: ['Wirbel'],
  vyrgilla: ['Vyrgilla'],
  tamayura: ['Tamayura', 'Ririmi', 'Rarami'],
  venatiol: ['Venatiol'],
  bavsargra: ['Bavsargra', 'Sealed Blaze'],
  grhyaundra: ['Grhy', 'Aundra'],
  aelquilibra: ['Destined One of Scales, Aelquilibra', 'Aelquilibra'],
  brawler: ['Brawler'],
  sybilt: ['Sybilt'],
  zedhlans: ['Zedhlans'],
  vermillion: ['Vermillion'],
  gargrex: ['Gargrex'],
  kiryu: ['Yakuza'],
  dollmaster: ['Direful Doll'],
  odium: ['Liael'],
  artisaria: ['Artisaria'],
  oselargest: ['Oselargest'],
  gabwelius: ['Gabwelius'],
  kheios: ['Kheios', 'Mikani'],
  luquier: ['Luquier'],
  alcasal: ['Alcasal', "Queen's Order"],
  ominagruzio: ['Ominagruzio'],
  favrneel: ['Favrneel'],
  amon: ['Amon'],
  grandogma: ['Sacrifice Glass', 'Grandogma'],
  heartluru: ['Heartluru', 'Toys Are Made for Children'],
  seza: ['Seza'],
  crowind: ['Crowind'],
  librate: ['Librate', 'Aelquilibra'],
  savant: ['Zorga', 'Regrain', 'Creation Demonic Beast'],
  rotovisor: ['Rotovisor'],
  veissrugr: ['Veissrugr'],
  asturm: ['Asturm'],
  eva: ['Eva'],
  silhouette: ['Silhouette', 'Armed Arms'],
  nordlinger: ['Nordlinger', 'Gravidia'],
  malefics: ['Malefics'],
  impauldio: ['Impauldio'],
  arkhite: ['Arkhite'],
  tokkoumaru: ['Tokkoumaru'],
  schwestern: ['Putzen Schwestern'],
  eledglema: ['Eledglema'],
  daikaiser: ['Daikaiser'],
  bravern: [', Bravern', 'Bursting Bravery', 'Big Bravern', 'Isami Ao', ...BRAVE_KNIGHTS],
  superbia: ['Superbia', 'Lulu', 'Verum Vita', ...BRAVE_KNIGHTS],
  solrairon: ['Solrairon'],
  houndraiser: ['Hound Raiser'],
  infinity: ['Levidras', 'Rishium'],
  amorta: ['Liael'],
  sarevsael: ['Sarevsael'],
  seraphicnotes: ['Seraphic Notes', 'Lianorn'],
  thegrea: ['Thegrea'],
  ezel: ['Ezel'],
  nebula: ['Nebula Knight'],
  gramgrace: ['Gramgrace'],
  minerva: ['Minerva'],
  leuhanmaris: ['Leuhan', 'Marris'],
  belfiore: ['Bel-Fiore'],
  undercover: ['Undercover', 'Monitored Tryst'],
  anlarcciel: ['Enlightening', 'Hollow Vallet'],
  sylvanrorowa: ['Rorowa'],
  argosiren: ['Argo Siren'],
  cristianos: ['Cristianos'],
  lascaria: ['Lascaria', 'Veleno'],
  mythiarq: ['Mythiarq'],
  estacion: ['Estacion'],
  zerith: ['Zerith'],
  granfia: ['Granfia', 'Noblesserose'],
  berucrea: ['Berucrea'],
  skyruler: ['Skyruler'],
  stoeirhaja: ['Stoeirhaja'],
  nannaclir: ['Nannaclir', 'Arrived at Paradise', 'Stray Garden'],
  reguregnus: ['Reguregnus', 'Deeplands'],
  marlean: ['Marlean'],
  levrsoeurs: ['LèVre♡SœurS'],
  overdrive: ['PolyPhonicOverDrive', 'Artisaria'],
  haseritt: ['Haseritt'],
  wilista: ['Wilista'],
  flammeglam: ['FL∀MMe-Glam'],
  lilfa: ['Lilfa'],
  alestiel: ['Alestiel'],
  luticia: ['Luticia', 'Cursed Play'],
  feltyrosa: ['Feltyrosa'],
  supremacy: ['Lisciafael'],
  kyouka: ['Kyouka'],
  pacifica: ['Pacifica'],
  coral: ['Coral'],
  absolutezero: ['Absolute Zero', 'Judge Maiden'],
  herminia: ['Herminia'],
  myun: ['Myun'],
  sweetlinker: ['SweetLinker'],
  loronerol: ['Loronerol'],
  fortia: ['Fortia'],
  lettiamates: ['LettiaMateS'],
  xceedance: ['X-CeeDaNCe'],
  fenelle: ['Fenelle'],
  raizblaz: ['RaiZ:BlaZ'],
  petralka: ['Petralka'],
  juicyfruity: ['Juicy-Fruity'],
  unica: ['Astroea=Unica', 'Almajestar'],
  salvation: ['Blangdmire', 'Rezael "Fant'],
  admiral: ['Blitz Fleet', 'Welstra'],
  mushiking: ['Mushi', 'hitting attack', 'pinching attack', 'throwing attack'],
  prism: ['PR♥ISM'],
  alk: [', Alk'],
  sakuramiko: ['Sakura Miko', 'Idol VTuber, Hoshimachi Suisei', 'miComet'],
  mikazuki: ['Mikazuki Munechika'],
  onimaru: ['Onimaru Kunitsuna'],
  kashuu: ['Kashuu Kiyomitsu'],
  kasen: ['Kasen Kanesada'],
  mutsunokami: ['Mutsunokami Yoshiyuki'],
  yamanbagiri: ['Yamanbagiri Kunihiro'],
  hachisuka: ['Hachisuka Kotetsu'],
  buzengou: ['Buzengou'],
  kyougoku: ['Kyougoku Masamune'],
  koryuu: ['Koryuu Kagemitsu'],
  brunhilde: ['Brunhilde'],
  lubu: ['Lü Bu'],
  adam: ['Adam'],
  kojirosasaki: ['Kojiro Sasaki'],
  thor: ['Thor'],
  zeus: ['Zeus'],
  poseidon: ['Poseidon'],
  yoh: ['Yoh Asakura', 'Amidamaru'],
  taoren: ['Tao Ren', 'Bason'],
  ryu: ['"Wooden Sword" Ryu', "Ryu's Buddies", 'Tokageroh'],
  horohoro: ['Horohoro', 'Kororo'],
  faust: ['Faust VIII', 'Eliza'],
  lyserg: ['Lyserg', 'Morphea'],
  joco: ['Joco', 'Jaguar', 'Keen Sense of Smell, Mic', 'Super High-speed World, Mic'],
  jeanne: ['Jeanne', 'Shamash', 'X-LAWS', 'X-Laws'],
  hao: ['Hao', 'Spirit of Fire'],
  anna: ['Anna Kyoyama', 'Shikigami', 'Oh!Oni'],
  poppinparty: ["Poppin'Party"],
  afterglow: ['Afterglow'],
  pastelpalettes: ['Pastel*Palettes'],
  roselia: ['Roselia'],
  hellohappyworld: ['Hello, Happy World!'],
  morfonica: ['Morfonica'],
  raiseasuilen: ['RAISE A SUILEN'],
  mygo: ['MyGO!!!!!'],
  avemujica: ['Ave Mujica'],
  grandpa: ['Grandpa'],
  rewinder: ['Rewinder'],
  black: ['Black'],
  dekka: ['Dekka-kun'],
  bebebebe: ['Bebebebe'],
  gao: ['Gao', 'Drum'],
  tasuku: ['Jackknife'],
  tetsuya: ['Tetsuya', 'Asmodai', 'Magic World'],
  zanya: ['Zanya', 'Tsukikage', 'Byakuya', 'Gojinmaru'],
  kyoya: ['Kyoya Gaen', 'Azi Dahaka', 'Aqulta Gwaneff', 'Dragon Ein'],
  ikazuchi: ['Ikazuchi', 'Yamigedo', 'Thunder Mine', 'Parade of Hundred Demons'],
  demonlord: [
    'Demon Lord of Demise',
    "Demon Lord's",
    'Black Dragon Priest',
    'Fortune Teller',
    'Province Baron',
    'Death Dragon Knight',
    'Demonic Swordsman',
    'Masked Swordsman',
  ],
  rouga: ['Rouga', 'Armorknight'],
  kiri: ['Kiri', 'Great Spell'],
  sophia: ['Sophia Sakharov', 'Fortune Teller', 'Selene', 'Astraeus', 'Great Fate', 'Capella Origar'],
  davide: ['Davide', 'Deathgaze'],
  gremlin: ['Gremlin', 'Death Tallica'],
  shido: ['Magoroku Shido', 'Death Ruler'],
  purgatory: ['Purgatory Knight'],
  p3: ['P3 Protagonist', '<P3> vanguard'],
  p3p: ['P3P Protagonist', '<P3> vanguard'],
  p4: ['P4 Protagonist', '<P4> vanguard'],
  p5: ['P5 Protagonist', '<P5> vanguard'],
  griphogila: ['Griphogila', 'Griphosid', 'Dragontree', 'calamity'],
  sephirogila: ['Griphogila', 'Sephirogila', 'Sephirosid', 'Dragontree', 'blessing'],
  ichika: ['Ichika Nakano'],
  nino: ['Nino Nakano'],
  miku: ['Miku Nakano'],
  yotsuba: ['Yotsuba Nakano'],
  itsuki: ['Itsuki Nakano'],
  fern: ['Fern', ...COMPANIONS],
  frieren: [', Frieren', '& Frieren', 'Himmel', 'grimoire', 'Judradjim', ...COMPANIONS],
  stark: [', Stark', 'Eisen', 'Journey to Know People Better', ...COMPANIONS],
  // These have the icon of a fighter instead of a name in common.
  aichi: ['aichi icon'],
  kai: ['kai icon'],
  ren: ['ren icon'],
  chrono: ['chrono icon'],
  shinemon: ['shinemon icon'],
};
