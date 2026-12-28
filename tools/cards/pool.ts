/** What belongs in the game: the cards with the mark of the Standard format, apart from guests of other series. */
import type { LineId } from '#cards/lines.ts';
import type { CardDef, Nation } from '#engine/types.ts';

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
/** Title sets, the CoroCoro deck pack, and tournament souvenirs. */
const CROSSOVERS = /^(D-TB|D-TTD|DZ-TB|DZ-SS05)/;
export const isStandard = (set: string): boolean =>
  /^(D|DZ)-/.test(set) && !OTHER_FORMATS.test(set) && !CROSSOVERS.test(set);

/** Guests of other series are numbered EX within a set. The rest of them are promotional cards. */
const GUESTS =
  /Quintuplet|Hololive|Mugendai|Bravern|Yakuza|Yumenokessho|CoroCoro|Osore Le Voile|Shinken Hissatsu|Touken|Camp of Acceptance|Under the Moonlit Night|Grandpa|Bebebebe|Dekka-?kun|miComet|YooTuber|"Midnight Timeleaper"|Apocalypse Reviver, Black/i;
/** Promotional cards of other series that do not say so in their name. */
const GUEST_PROMOS = '051 318 384 571 572 747 748 794 795 924 1003 1004 1005 1006 1007 1241'
  .split(' ')
  .map((n) => `D-PR/${n}`);
/** Backs of tokens, and counters for energy: nothing to play with. */
const NOT_A_CARD =
  /Token Back|Token$|^Infinity Eyes$|^Dragontree$|^Fighter's Counter$|Energy Token|^Energy$/i;
/** The same card again: names that a later printing or the catalogue spells differently. */
const OTHER_SPELLINGS = [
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

/** Prints from before an erratum, of which there are corrected ones. */
export const OUTDATED = /^(?:Galactic Hero, (?:Unite Dianos|Direct Foriel)|Hero Base) ?/;

export const belongs = ({ id, name, race, text, token }: CardDef): boolean =>
  !token &&
  /^(D|DZ)-/.test(id) &&
  // Guests are numbered EX, replicas of the very first cards PGS, tokens and markers T. The game has its own list of
  // those that it needs.
  !/\/(?:EX|PGS|T\d)/i.test(id) &&
  !text.some((entry) => /^\(This .*cannot be put in(?:to)? a deck\)$/.test(entry)) &&
  !GUEST_PROMOS.includes(id) &&
  !GUESTS.test(`${name} ${race ?? ''}`) &&
  !NOT_A_CARD.test(name) &&
  !OTHER_SPELLINGS.includes(name);

/** The six nations as the catalogue calls them. A few cards in Standard sets are filed under those of older formats. */
export const NATION_OF: Record<string, Nation> = {
  'Dragon Empire': 'dragon-empire',
  'Dark States': 'dark-states',
  'Brandt Gate': 'brandt-gate',
  'Keter Sanctuary': 'keter-sanctuary',
  Stoicheia: 'stoicheia',
  'Lyrical Monasterio': 'lyrical-monasterio',
};

/**
 * Parts of names that the cards of a ride line carry or quote, or marks that are printed on them. To these come the
 * cards they name exactly, and the lower grades of the ride.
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
  prism: ['PR♥ISM'],
  alk: [', Alk'],
  griphogila: ['Griphogila', 'Griphosid', 'Dragontree', 'calamity'],
  sephirogila: ['Griphogila', 'Sephirogila', 'Sephirosid', 'Dragontree', 'blessing'],
  // These have the icon of a fighter instead of a name in common.
  aichi: ['aichi icon'],
  kai: ['kai icon'],
  ren: ['ren icon'],
  chrono: ['chrono icon'],
  shinemon: ['shinemon icon'],
};
