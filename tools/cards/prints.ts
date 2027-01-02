/**
 * What the printed cards say and the sources leave out or guess: read off the pictures of all cards, by measuring the
 * numbers, the icons and the lines below the nation, and looking at every one that did not fit.
 */
import type { Nation, OrderKind, TriggerKind } from '#engine/types.ts';

/** Numbers by set, such as `{ 'D-BT02': '001 027' }`. */
export type Numbers = Record<string, string>;
export const lists = (numbers: Numbers, id: string): boolean => {
  const [set, number] = id.split('/');
  return numbers[set!]?.split(' ').includes(number!) ?? false;
};
const under = <T extends string>(table: Partial<Record<T, Numbers>>, id: string): T | undefined =>
  (Object.keys(table) as T[]).find((key) => lists(table[key]!, id));

/** Numbers, icons, kinds and nations that the sources have wrong. */
export const MISTAKES: Record<
  string,
  {
    grade?: number;
    shield?: number | null;
    persona?: boolean;
    kind?: 'unit' | 'order';
    trigger?: TriggerKind;
    order?: OrderKind;
    nation?: null;
  }
> = {
  'D-BT02/094': { order: 'set' },
  'D-BT03/011': { shield: 5000 },
  'D-BT03/068': { grade: 2 },
  'D-BT04/007': { persona: false },
  'D-BT04/092': { shield: 10_000 },
  'D-BT07/007': { persona: true },
  'D-BT08/086': { persona: true },
  'D-BT09/001': { shield: 5000 },
  'D-BT09/002': { shield: 5000 },
  'D-BT09/014': { grade: 2, shield: 5000 },
  'D-BT10/073': { persona: true },
  'D-BT11/FFR03': { shield: 5000 },
  'D-BT11/FR08': { grade: 2 },
  'D-BT13/004': { persona: false },
  'D-BT13/045': { shield: null },
  'D-BT13/081': { persona: true },
  'D-BT13/082': { persona: true },
  'D-LBT02/002': { persona: true },
  'D-LBT02/003': { persona: true },
  'D-LBT02/004': { persona: true },
  'D-LBT03/018': { grade: 2 },
  'D-PR/042': { shield: 5000 },
  'D-PR/076': { shield: null },
  'D-PR/586': { shield: 5000 },
  'D-PR/741': { grade: 0 },
  'D-PR/742': { grade: 0 },
  'D-SD04/009': { shield: 0 },
  'D-SD05/012': { shield: 5000 },
  'D-SD05/014': { trigger: 'heal' },
  'D-SS03/001': { persona: false },
  'D-SS07/003': { grade: 1 },
  'D-SS05/004': { order: 'blitz' },
  'DZ-BT03/066': { kind: 'unit' },
  'DZ-BT03/067': { order: 'normal' },
  'DZ-BT03/068': { order: 'blitz' },
  'DZ-BT04/023': { kind: 'unit' },
  'DZ-BT07/106': { kind: 'unit' },
  'DZ-BT08/046': { grade: 2 },
  'DZ-BT08/057': { kind: 'unit' },
  'DZ-BT08/058': { kind: 'order' },
  'DZ-BT08/EX25': { kind: 'order', order: 'normal' },
  'DZ-BT08/EX26': { kind: 'order', order: 'normal' },
  'DZ-BT08/EX27': { kind: 'order', order: 'normal' },
  'DZ-BT08/EX28': { kind: 'order', order: 'normal' },
  'DZ-BT08/EX29': { kind: 'order', order: 'normal' },
  'DZ-BT08/EX30': { kind: 'order', order: 'normal' },
  'DZ-BT08/EX31': { kind: 'order', order: 'normal' },
  'DZ-BT08/EX32': { kind: 'order', order: 'normal' },
  'DZ-BT08/FR03': { grade: 1 },
  'DZ-BT12/047': { shield: 20_000 },
  'DZ-BT12/112': { kind: 'order' },
  'DZ-BT13/049': { shield: 10_000 },
  'DZ-BT14/117': { kind: 'unit' },
  'DZ-BT16/EX11': { persona: false },
  'DZ-LBT01/046': { shield: null },
  'DZ-SS13/016': { trigger: 'draw' },
  'DZ-SS14/016': { trigger: 'draw' },
  'DZ-SS15/Re37': { kind: 'unit' },
  'DZ-TB01/062': { kind: 'unit' },
  'DZ-TB03/020': { nation: null },
  'DZ-TBP02/001': { persona: false },
  'DZ-TBP02/002': { persona: false },
  'DZ-TBP02/003': { persona: false },
  'DZ-TBP02/023': { persona: false },
};

/** Powers that the sources have wrong. In DZ-BT15 the whole column is mixed up. */
const POWERS: Record<string, Numbers> = {
  0: { 'DZ-BT13': 'T02' },
  5000: { 'D-BT04': '015', 'D-LBT02': '072 073 074 075 076 077 078 079 H47', 'DZ-BT15': '093 094 095 096' },
  6000: { 'D-BT11': '091', 'DZ-BT15': '057 077 085' },
  8000: {
    'D-LBT02': '035',
    'D-PR': '586',
    'DZ-BT15': '029 030 035 039 042 051 052 060 065 066 067 068 069 073 074 076 082 084 089 091 101 103 104',
  },
  9000: { 'D-BT05': '057', 'D-PR': '082' },
  10000: {
    'D-BT02': '006',
    'D-BT03': '109',
    'D-LTD01': '005',
    'D-PR': '1086',
    'DZ-BT15': '026 033 037 046 050 056 058 059 063 064 070 071 072 079 080 081 086 098',
  },
  11000: { 'D-LBT01': '062', 'D-SS04': '001' },
  13000: { 'DZ-BT15': '024 025 054 055 062 078' },
  15000: { 'DZ-BT11': '094' },
  18000: { 'D-BT02': '108' },
};
export const powerOf = (id: string): number | undefined => {
  const power = under(POWERS, id);
  return power === undefined ? undefined : Number(power);
};

/** What is printed below the kind of an order, such as "normal order". */
const ORDER_MARKS: Record<string, Numbers> = {
  'anna kyoyama': { 'D-TB03': '080 155' },
  arena: { 'DZ-BT02': '054', 'DZ-BT05': '055' },
  arms: { 'D-SD06': '014 015', 'D-BT04': '018 035', 'D-BT12': 'BSR01 BSR02', 'DZ-BT07': '033 071' },
  base: { 'D-BT06': '087', 'D-SS12': '068', 'DZ-BT03': '073', 'DZ-SS15': 'Re22' },
  blessing: { 'DZ-BT07': '156 157 158' },
  'blue storm armada': { 'D-BT08': '053' },
  calamity: { 'D-BT08': '094 095 096', 'D-BT09': '098 099 100', 'D-BT11': 'FR41' },
  cannonball: { 'D-LBT03': '050', 'DZ-SS08': 'Re37' },
  codex: { 'DZ-BT03': '127 128' },
  'crimson moon': { 'DZ-BT13': '055 104', 'DZ-BT17': '066' },
  'cursed play': { 'D-LBT03': '031 051', 'D-PR': '397' },
  event: { 'DZ-TB02': '164 165 166 167 168 169 170 171 172' },
  'faust viii': { 'D-TB03': '082' },
  'fox art': { 'D-BT05': '040', 'D-BT08': '019', 'DZ-BT06': '025' },
  gem: { 'D-LBT01': '055 116', 'D-SS05': '032' },
  'gran magick': { 'DZ-BT13': '098', 'DZ-BT14': '066', 'DZ-BT17': '066' },
  grimoire: { 'DZ-BT13': 'EX25 EX26 EX27 EX29 EX30 EX31 EX32 EX33' },
  hao: { 'D-TB03': '078' },
  'hitting attack': { 'D-BT13': 'EX11 EX14 EX17' },
  horohoro: { 'D-TB03': '076 156 157' },
  impact: { 'DZ-TB01': '054 055 061 069', 'DZ-TB03': '051 073 074 075 076' },
  item: { 'DZ-TB01': '028 029 044 068 075', 'DZ-TB03': '038 072 077 088 109 110 132' },
  jeanne: { 'D-TB03': '020' },
  joco: { 'D-TB03': '167' },
  lunarite: { 'DZ-BT07': '080', 'DZ-BT08': '053', 'DZ-BT10': '054' },
  lyserg: { 'D-TB03': '047 158' },
  magazine: { 'D-LBT03': '030', 'DZ-SS08': 'FFR18' },
  magick: { 'DZ-BT13': '141 142 143' },
  marco: { 'D-TB03': '077' },
  meteorite: { 'D-BT03': '094', 'D-BT04': '048' },
  music: {
    'D-PR': '571',
    'DZ-BT01': 'EX36 EX37 EX38 EX39 EX40 EX41',
    'DZ-BT08': 'EX25 EX26 EX27 EX28 EX29',
    'DZ-BT09': 'EX42 EX43 EX44 EX45 EX46 EX47 EX48',
    'DZ-TBP01':
      '043 044 045 046 047 048 049 050 051 052 053 054 055 056 057 058 059 060 061 062 063 064 065 066',
  },
  'pinching attack': { 'D-BT13': 'EX12 EX15 EX18' },
  poseidon: { 'D-TB02': '026 037' },
  prison: { 'D-SD05': '015', 'DZ-BT11': '093' },
  product: {
    'D-BT07': '042 073 074',
    'D-BT09': 'FR23',
    'DZ-BT01': '062',
    'DZ-SS01': 'Re20',
    'DZ-BT14': '033 057 058',
    'DZ-BT16': '058',
  },
  "queen's order": { 'DZ-BT12': '049 050' },
  research: { 'D-BT05': '028', 'D-BT08': '025 045', 'D-SS12': '106', 'DZ-BT06': '034' },
  silva: { 'D-TB03': '163' },
  smithy: { 'D-SS12': '054' },
  song: { 'D-LBT01': '022 056 057 120' },
  'sound system': { 'DZ-BT07': '095 096', 'DZ-BT16': '054' },
  spell: {
    'DZ-TB01':
      '011 014 015 025 026 027 035 040 041 042 046 052 053 056 059 060 065 066 067 074 076 077 078 089 090 091 092 093 094 095 098 106 107 108 109 110 111 112 113 117 118 119 120 121 122 123 124',
    'DZ-TB03':
      '003 007 015 029 037 045 046 050 053 058 059 060 061 070 071 089 090 091 092 093 096 097 098 099 100 108 111 112 113 114 115 131 133 134 135 136 137',
  },
  strategy: { 'D-BT09': '079 080 FR24', 'DZ-BT07': '123', 'DZ-BT12': '055' },
  'tamao tamamura': { 'D-TB03': '159' },
  'tao en': { 'D-TB03': '162' },
  'tao jun': { 'D-TB03': '160 161' },
  'tao ren': { 'D-TB03': '075' },
  thor: { 'D-TB02': '024 035' },
  'throwing attack': { 'D-BT13': 'EX13 EX16 EX19' },
  tiding: { 'DZ-BT07': '090 091' },
  'ultimate skill': { 'DZ-BT02': '077', 'DZ-SS09': '019' },
  '"wooden sword" ryu': { 'D-TB03': '083' },
  world: { 'D-BT01': '043 094', 'D-BT02': '094', 'D-BT03': '043', 'DZ-SS15': 'Re21' },
  'yoh asakura': { 'D-TTD03': '015' },
  zeus: { 'D-TB02': '025 036' },
};
export const orderMarks = (id: string): string[] =>
  Object.keys(ORDER_MARKS).filter((mark) => lists(ORDER_MARKS[mark]!, id));

/**
 * The fighters whose icons are printed next to the [Power]. Some of these cards were printed before without one, but it
 * is the printing with the icon that anybody would play.
 */
const ICONS: Record<string, Numbers> = {
  aichi: {
    'DZ-SS13': '001 002 003 004 006 007 008 010 011 012 014 015 016 017',
    'DZ-SS15': 'FFR15 LG19 LGTR01',
  },
  kai: {
    'DZ-SS14': '001 002 003 004 006 008 009 010 011 012 014 015 016 017',
    'DZ-SS15': 'FFR04 LGTR02',
  },
  ren: { 'DZ-BT15': '012 013 014 034 035 054 056 057 089 090 092 093 094 095 096' },
  chrono: {
    'DZ-SS15':
      '15thSP05 15thSP06 15thSP07 15thSP08 FFR07 FFR09 LG12 LG13 LG14 LG15 LG16 LG26 LG28 LG29 LG30 LG31 LGTR03',
  },
  shinemon: {
    'DZ-SS15':
      '15thSP09 15thSP10 15thSP11 15thSP12 FFR14 FFR16 LG17 LG18 LG20 LG34 LG36 LG37 LG38 LG39 LGTR04',
  },
};
/** The icon on any of the printings of a card, as a mark. */
export const iconOf = (ids: string[]): string | undefined => {
  const fighter = Object.keys(ICONS).find((name) => ids.some((id) => lists(ICONS[name]!, id)));
  return fighter && `${fighter} icon`;
};

/** Races that are printed after another one, with a stroke between them. */
const SECOND_RACES: Record<string, Numbers> = {
  Fantôme: {
    'DZ-BT13':
      '001 002 003 008 009 010 011 013 017 020 031 039 042 045 046 053 075 076 086 087 089 091 099 101 107 109 110 111 112 122 123 125 126 127 129 134 135 145 149 150 T02',
    'DZ-BT14':
      '001 002 004 005 008 010 012 016 017 018 019 021 023 024 025 028 031 032 035 040 042 045 047 049 051 064 067 068 070 073 074 075 079 080 082 084 085 088 089 092 093 096 097 098 101 109 110 111 112 113 119 122 123 125 SR04',
    'DZ-BT16':
      '001 002 003 004 005 006 009 011 013 015 016 017 018 019 021 022 023 025 026 028 031 032 034 036 038 039 042 043 044 047 048 049 050 051 053 060 061 063 066 067 069 070 074 077 078 080 081 082 083 084 085 087 089 100 101 102 106 111 112 113 114 116 118 119 121 123 125',
    'DZ-BT17':
      '003 007 008 009 012 014 015 016 023 024 027 029 030 031 033 035 039 041 045 048 050 051 055 057 058 059 060 063 067 072 078 082 090 091 092 096 097 098 100 101 103 104 106 109 111 112 113 117',
  },
  Blast: {
    'DZ-BT12': '016 038',
    'DZ-BT16': '014 065',
    'DZ-SS10': '001 002 003 004 006 007 008 009',
  },
};
const RACES: Record<string, string> = {
  'D-BT01/025': 'Nature Dragon',
  'D-BT01/052': 'Nature Dragon',
  'D-BT02/042': 'Cyber Dragon',
  'D-BT02/044': 'Human',
  'D-BT09/002': 'Prayer Dragon',
  'D-BT13/096': 'Insect',
  'D-TD03/006': 'Elf',
  'DZ-BT11/003': 'Talisman/Prayer Dragon',
  'DZ-BT03/066': 'Gearoid',
  'DZ-BT04/023': 'Gear Dragon',
  'DZ-BT07/106': 'Gearoid',
  'DZ-BT08/057': 'High Beast',
  'DZ-BT14/117': 'Human/Fantôme',
  'DZ-SS15/Re37': 'Elf',
  'D-SS03/004': 'Gear Dragon/Zodiac Time Beast',
  'DZ-BT13/007': 'Gearoid/Angel',
  'DZ-BT02/001': 'Human/Unison Dragon',
  'DZ-SS01/011': 'Dragoroid/Gear Dragon',
  'DZ-SS01/012': 'Demon/Cyber Dragon',
  'DZ-SS01/013': 'Battleroid/Angel',
  'DZ-SS01/014': 'Cosmo Dragon/Aquaroid',
  'DZ-SS01/015': 'Dryad/Flame Dragon',
  'DZ-SS15/027': 'Warbeast/Battleroid',
  'DZ-SS15/028': 'Succubus/Angel',
  'DZ-SS15/029': 'Cyberoid/High Beast',
  'DZ-SS15/030': 'Human/Ghost',
  'DZ-SS15/031': 'Ghost/Elf',
  'DZ-SS15/15thSP09': 'Noble/Astral Poet',
  'DZ-SS15/FFR14': 'Cosmo Dragon/Astral Poet',
  'DZ-SS10/T01': 'Blast',
  'D-BT11/060': 'Flame Dragon',
  'D-BT08/014': 'Alien',
  'D-PR/009': 'Forest Dragon',
  'D-TB03/083': '"Wooden Sword" Ryu',
  'D-PR/1030': 'Abyss Dragon',
  'D-PR/1002': 'Dinodragon',
  'DZ-BT10/044': 'Dinodragon',
  'DZ-BT10/070': 'Dinodragon',
};
/** Cards about people or a season, which are of no race. */
const WITHOUT_RACE: Numbers = { 'D-PR': '159 168 332 392 470 506 720 900 1010' };
export const raceOf = (id: string, catalogued: string | undefined): string | undefined => {
  if (lists(WITHOUT_RACE, id)) return undefined;
  const second = under(SECOND_RACES, id);
  return RACES[id] ?? (second && catalogued ? `${catalogued}/${second}` : catalogued);
};

/** Cards that carry over a clan from an older format. The catalogue fills in clans at random. */
const CLANS: Record<string, Numbers> = {
  'Aqua Force': {
    'D-BT08': '009 010 031 089 091 093',
    'DZ-BT06': '018',
    'DZ-BT15': '017',
  },
  'Bermuda △': {
    'D-LBT04': '004 006 007 024 035',
    'DZ-LBT01': '002 008 017 028 039 040 064 075 082 087 088',
    'DZ-LBT02': '002 017',
  },
  'Dark Irregulars': {
    'DZ-BT06': '008',
    'DZ-BT15': '006 007 025 070 073 077',
  },
  'Dimension Police': {
    'DZ-BT03': '011 012 031 069 107 108 110',
    'DZ-BT06': '011',
    'DZ-BT09': '007 008 027 086 088',
  },
  'Gear Chronicle': {
    'D-SS03': '001 002 003 004 005 006 008 009 011 017 018',
    'DZ-BT06': '005 027',
    'DZ-SS15': '15thSP05 15thSP06 15thSP07 FFR07 FFR09 LG12 LG13 LG14 LG15 LG16 LG28 LG29 LG30 LG31',
  },
  Genesis: {
    'D-BT08': '007 008 027 081 084 085',
    'DZ-BT09': '010',
    'DZ-SS15': '15thSP09 15thSP10 15thSP11 15thSP12 FFR14 FFR16 LG17 LG18 LG34 LG36 LG37 LG38 LG39',
  },
  'Gold Paladin': {
    'D-BT11': '086 089 090 091 FR27 SEC02',
    'DZ-BT09': '011',
  },
  Granblue: {
    'DZ-BT06': '019',
    'DZ-BT15': '016',
    'DZ-SS03': '001 002 003 004 005 006 009 010 011 017 018',
  },
  Kagero: {
    'D-BT02': '001 027 028 060 064 066',
    'D-BT05': '001 002',
    'DZ-BT06': '004',
    'DZ-SS14': '001 002 003 004 006 008 009 010 011 012 014 015 016 017',
    'DZ-SS15': 'FFR04',
  },
  'Link Joker': {
    'D-SS04': '001 002 003 004 007 008 009 010 017 018',
    'DZ-BT06': '009 031',
    'DZ-BT15': '009 010 011 028 029 052 080 081 082 084 085',
  },
  Narukami: {
    'D-BT11': '058 062 063 064 FR01 SEC01',
    'DZ-BT06': '001',
    'DZ-BT12': '002 004 021 023 069 074',
  },
  Nubatama: {
    'D-SS09': '001 002 003 004 005 007 008 009 011 017 018',
    'DZ-BT12': '001 020',
  },
  'Oracle Think Tank': {
    'DZ-BT06': '015',
  },
  'Pale Moon': {
    'D-BT08': '003 004 020 038 067 069',
    'DZ-BT03': '007',
    'DZ-BT15': '004',
    'DZ-SS02': '001 002 003 004 005 007 008 009 011 017 018',
  },
  'Royal Paladin': {
    'D-BT05': '004 005 030 033 051 052 083',
    'DZ-BT12': '012 Re05',
    'DZ-SS08': '012 026 FFR12',
    'DZ-SS13': '001 002 003 004 006 007 008 010 011 012 014 015 016 017',
    'DZ-SS15': 'FFR15 LG19',
  },
  'Shadow Paladin': {
    'D-BT02': '008 045 046 104 105 106',
    'D-BT05': '003 006',
    'D-SS10': '001 002 003 004 006 007 008 009 017 018',
    'DZ-BT12': '011 037',
    'DZ-BT15': '012 013 014 034 035 054 056 057 089 090 093 094 095 096',
  },
};
export const clanOf = (id: string): string | undefined => under(CLANS, id);

/**
 * The Worlds of the Buddyfight cards in DZ-TB03, by the icons at the bottom, of which a few cards have two. The list
 * writes those of DZ-TB01 in front of the texts.
 */
const WORLDS: Record<string, Numbers> = {
  'Ancient World': {
    'DZ-TB03': '094',
  },
  'Danger World': {
    'DZ-TB03':
      '001 002 003 021 022 040 047 048 049 050 051 081 082 083 084 085 086 087 088 089 090 091 092 093',
  },
  'Darkness Dragon World': {
    'DZ-TB03':
      '008 009 010 011 012 013 014 015 016 017 030 031 032 033 034 035 036 037 038 039 041 062 063 064 065 066 067 068 069 070 071 072 073 074 075 076 077 116 117 118 119 120 121 122 123 124 125 126 127 128 129 130 131 132 133 134 135 136 137 138',
  },
  'Dragon Ein': {
    'DZ-TB03': '019',
  },
  'Dungeon World': {
    'DZ-TB03': '016 017 018 023 024 039 040 041 042 043 052 053 077 095 096 097 098 099 100 138 139',
  },
  Generic: {
    'DZ-TB03': '045 046',
  },
  'Legend World': {
    'DZ-TB03':
      '004 005 006 007 018 025 026 027 028 029 042 043 054 055 056 057 058 059 060 061 101 102 103 104 105 106 107 108 109 110 111 112 113 114 115 139',
  },
};
export const worldOf = (id: string): string =>
  Object.keys(WORLDS)
    .filter((world) => lists(WORLDS[world]!, id))
    .join('/');

/** Cards that the catalogue has without a nation, or with a wrong one. */
const NATIONS: Partial<Record<Nation, Numbers>> = {
  'dragon-empire': {
    'DZ-BT07': '001 002 003 030 031 032 033 067 068 069 071 097 098 099 100 101 102 103 104 105',
  },
  'dark-states': {
    'D-SS03': '017 018',
    'D-PR': '1039 1041 1043',
    'DZ-BT07': '106 004 005 006 034 035 036 037 072 073 074 075 107 108 109 110 111 112 113 114',
  },
  'brandt-gate': {
    'DZ-BT07': '007 008 009 038 039 040 041 077 078 080 081 115 116 117 118 119 120 121 122 123',
  },
  'keter-sanctuary': {
    'D-PR': '065 1030 1045 1047 1049',
    'DZ-BT07': '010 011 012 042 043 044 045 082 083 084 085 086 124 125 126 127 128 129 130 131 132',
  },
  stoicheia: {
    'DZ-BT07': '013 014 015 046 047 048 049 087 088 090 091 133 134 135 136 137 138 139 140 141',
  },
  'lyrical-monasterio': {
    'D-PR': '318',
    'DZ-BT07': '016 017 018 050 051 052 053 054 092 093 095 096 142 143 144 145 146 147 148 149 150',
  },
};
/** Cards from two nations. The catalogue only has the first. */
const TWO_NATIONS: Record<string, [Nation, Nation]> = {
  'D-BT05/013': ['dragon-empire', 'stoicheia'],
  'D-BT05/014': ['dark-states', 'dragon-empire'],
  'D-BT05/015': ['dark-states', 'dragon-empire'],
  'D-BT05/016': ['brandt-gate', 'dark-states'],
  'D-BT05/017': ['keter-sanctuary', 'brandt-gate'],
  'D-BT05/018': ['stoicheia', 'keter-sanctuary'],
  'D-BT08/011': ['dragon-empire', 'stoicheia'],
  'D-BT08/012': ['dark-states', 'dragon-empire'],
  'D-BT08/013': ['dark-states', 'dragon-empire'],
  'D-BT08/014': ['brandt-gate', 'dark-states'],
  'D-BT08/015': ['keter-sanctuary', 'brandt-gate'],
  'D-BT08/016': ['stoicheia', 'keter-sanctuary'],
  'DZ-BT06/044': ['dragon-empire', 'stoicheia'],
  'DZ-BT13/006': ['dark-states', 'keter-sanctuary'],
  'DZ-BT13/007': ['dark-states', 'keter-sanctuary'],
  'DZ-SS01/011': ['dragon-empire', 'dark-states'],
  'DZ-SS01/012': ['dark-states', 'brandt-gate'],
  'DZ-SS01/013': ['brandt-gate', 'keter-sanctuary'],
  'DZ-SS01/014': ['keter-sanctuary', 'stoicheia'],
  'DZ-SS01/015': ['stoicheia', 'dragon-empire'],
  'DZ-SS15/027': ['dragon-empire', 'brandt-gate'],
  'DZ-SS15/028': ['dark-states', 'keter-sanctuary'],
  'DZ-SS15/029': ['brandt-gate', 'stoicheia'],
  'DZ-SS15/030': ['keter-sanctuary', 'dragon-empire'],
  'DZ-SS15/031': ['stoicheia', 'dark-states'],
};
export const nationsOf = (id: string, catalogued: Nation | null): [Nation | null, Nation?] =>
  TWO_NATIONS[id] ?? [under(NATIONS, id) ?? catalogued];
