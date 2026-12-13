import type {
  BuildCatalog,
  Champion,
  ItemInfo,
  RecommendedBuild,
  RoleId,
  RuneInfo,
  SummonerSpellInfo,
} from '../types/lol';

type ArchetypeKey =
  | 'CRIT_ADC'
  | 'ONHIT_ADC'
  | 'AP_BURST'
  | 'AP_BRUISER'
  | 'AD_FIGHTER'
  | 'LETHALITY_ASSASSIN'
  | 'TANK'
  | 'TANK_SUPPORT'
  | 'ENCHANTER_SUPPORT'
  | 'MAGE_SUPPORT';

interface ArchetypeBlueprint {
  label: string;
  laneStarterIds: string[];
  jungleStarterId: string;
  supportStarterId: string;
  bootsIds: string[];
  coreItemIds: string[];
  situationalItemIds: string[];
  keystoneIds: number[];
  secondaryTreeId: number;
}

const ONHIT_MARKSMEN = new Set(['Vayne', 'KogMaw', 'Kalista', 'Varus', 'Twitch', 'Kaisa', 'Akshan']);
const AP_ASSASSINS_AND_FIGHTERS = new Set([
  'Mordekaiser',
  'Gwen',
  'Singed',
  'Rumble',
  'Diana',
  'Sylas',
  'Lillia',
  'Gragas',
  'Shyvana',
  'Swain',
  'Vladimir',
  'Evelynn',
  'Ekko',
  'Fizz',
  'Katarina',
  'Akali',
  'Kassadin',
  'Elise',
  'Nidalee',
]);
const ENGAGE_TANK_SUPPORTS = new Set([
  'Thresh',
  'Leona',
  'Nautilus',
  'Braum',
  'Alistar',
  'Blitzcrank',
  'Rell',
  'Rakan',
  'TahmKench',
  'Taric',
  'Pyke',
  'Maokai',
  'Poppy',
]);

const BLUEPRINTS: Record<ArchetypeKey, ArchetypeBlueprint> = {
  CRIT_ADC: {
    label: 'Kritik Vuruş Nişancı',
    laneStarterIds: ['1055'],
    jungleStarterId: '1101',
    supportStarterId: '3865',
    bootsIds: ['3006', '3009'],
    coreItemIds: ['3031', '3046', '3085', '3036', '3072', '3094'],
    situationalItemIds: ['3072', '3094', '6676', '3153'],
    keystoneIds: [8008, 8005, 8021],
    secondaryTreeId: 8200,
  },
  ONHIT_ADC: {
    label: 'İsabet Etkisi Nişancı',
    laneStarterIds: ['1055'],
    jungleStarterId: '1101',
    supportStarterId: '3865',
    bootsIds: ['3006', '3047'],
    coreItemIds: ['3153', '3124', '3085', '3091', '3031'],
    situationalItemIds: ['3072', '6333', '3046'],
    keystoneIds: [8008, 8005],
    secondaryTreeId: 8400,
  },
  AP_BURST: {
    label: 'Yüksek Anlık Hasar Büyücü',
    laneStarterIds: ['1056'],
    jungleStarterId: '1103',
    supportStarterId: '3865',
    bootsIds: ['3020', '3158'],
    coreItemIds: ['6655', '4645', '3089', '3157', '3135', '3100'],
    situationalItemIds: ['3157', '3135', '6653', '3116'],
    keystoneIds: [8229, 8112, 8214],
    secondaryTreeId: 8300,
  },
  AP_BRUISER: {
    label: 'Dayanıklı YG Dövüşçü',
    laneStarterIds: ['1054', '1056'],
    jungleStarterId: '1102',
    supportStarterId: '3865',
    bootsIds: ['3047', '3111', '3020'],
    coreItemIds: ['4633', '3116', '6653', '3157', '3089', '3152'],
    situationalItemIds: ['3115', '3075', '2504'],
    keystoneIds: [8010, 8437],
    secondaryTreeId: 8400,
  },
  AD_FIGHTER: {
    label: 'SG Dövüşçü & Düellocu',
    laneStarterIds: ['1055', '1054'],
    jungleStarterId: '1101',
    supportStarterId: '3865',
    bootsIds: ['3047', '3111', '3158'],
    coreItemIds: ['6610', '3078', '3071', '3053', '6333', '6692'],
    situationalItemIds: ['3748', '3161', '6631', '3153'],
    keystoneIds: [8010, 8005, 8437],
    secondaryTreeId: 8400,
  },
  LETHALITY_ASSASSIN: {
    label: 'Zırh Deşme Suikastçı',
    laneStarterIds: ['1055'],
    jungleStarterId: '1101',
    supportStarterId: '3865',
    bootsIds: ['3158', '3111', '3009'],
    coreItemIds: ['3142', '6692', '6694', '3814', '6698', '6676'],
    situationalItemIds: ['6333', '6697', '3071'],
    keystoneIds: [8112, 8128, 8010],
    secondaryTreeId: 8000,
  },
  TANK: {
    label: 'Ön Saf Tank',
    laneStarterIds: ['1054'],
    jungleStarterId: '1102',
    supportStarterId: '3865',
    bootsIds: ['3047', '3111'],
    coreItemIds: ['3068', '3084', '3075', '2504', '6665', '3143'],
    situationalItemIds: ['3110', '3190', '3109'],
    keystoneIds: [8437, 8439],
    secondaryTreeId: 8300,
  },
  TANK_SUPPORT: {
    label: 'Öncü Tank Destek',
    laneStarterIds: ['3865'],
    jungleStarterId: '1102',
    supportStarterId: '3865',
    bootsIds: ['3111', '3047', '3158'],
    coreItemIds: ['3190', '3109', '3050', '3075', '3143'],
    situationalItemIds: ['3107', '3222', '3110'],
    keystoneIds: [8439, 8465],
    secondaryTreeId: 8300,
  },
  ENCHANTER_SUPPORT: {
    label: 'Efsuncu Kalkan/İyileştirme Destek',
    laneStarterIds: ['3865'],
    jungleStarterId: '1103',
    supportStarterId: '3865',
    bootsIds: ['3158', '3009'],
    coreItemIds: ['6617', '3107', '3504', '2065', '6620', '3190'],
    situationalItemIds: ['3222', '6616', '3157'],
    keystoneIds: [8214, 8465, 8229],
    secondaryTreeId: 8400,
  },
  MAGE_SUPPORT: {
    label: 'Dürtme & Hasar Büyücü Destek',
    laneStarterIds: ['3865'],
    jungleStarterId: '1103',
    supportStarterId: '3865',
    bootsIds: ['3020', '3158'],
    coreItemIds: ['6655', '4645', '3157', '3089', '3116', '3190'],
    situationalItemIds: ['3135', '3107', '6653'],
    keystoneIds: [8229, 8214, 8128],
    secondaryTreeId: 8300,
  },
};

function detectArchetype(champion: Champion, role: RoleId): ArchetypeKey {
  const tags = champion.tags;

  if (role === 'SUPPORT') {
    if (ENGAGE_TANK_SUPPORTS.has(champion.id) || tags.includes('Tank') || tags.includes('Fighter')) {
      return 'TANK_SUPPORT';
    }
    if (tags.includes('Mage') && !['Lulu', 'Janna', 'Nami', 'Soraka', 'Sona', 'Milio', 'Yuumi', 'Renata'].includes(champion.id)) {
      return 'MAGE_SUPPORT';
    }
    return 'ENCHANTER_SUPPORT';
  }

  if (role === 'ADC' || tags[0] === 'Marksman') {
    if (tags.includes('Mage') && !tags.includes('Marksman')) {
      return 'AP_BURST';
    }
    return ONHIT_MARKSMEN.has(champion.id) ? 'ONHIT_ADC' : 'CRIT_ADC';
  }

  if (AP_ASSASSINS_AND_FIGHTERS.has(champion.id)) {
    return tags.includes('Fighter') || role === 'TOP' ? 'AP_BRUISER' : 'AP_BURST';
  }

  if (tags.includes('Fighter') && tags.includes('Mage')) {
    return 'AP_BRUISER';
  }

  if (tags[0] === 'Tank' || (tags.includes('Tank') && !tags.includes('Fighter'))) {
    return 'TANK';
  }

  if (tags[0] === 'Mage') {
    return 'AP_BURST';
  }

  if (tags[0] === 'Assassin' && !tags.includes('Fighter')) {
    return tags.includes('Mage') ? 'AP_BURST' : 'LETHALITY_ASSASSIN';
  }

  return 'AD_FIGHTER';
}

function pickItems(ids: readonly string[], catalog: BuildCatalog, limit: number): ItemInfo[] {
  const result: ItemInfo[] = [];
  const seen = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) continue;
    const item = catalog.items[id];
    if (item) {
      seen.add(id);
      result.push(item);
      if (result.length >= limit) break;
    }
  }
  if (result.length === 0) {
    for (const item of Object.values(catalog.items)) {
      result.push(item);
      if (result.length >= Math.min(limit, 2)) break;
    }
  }
  return result;
}

function pickSpellsForRole(
  role: RoleId,
  archetype: ArchetypeKey,
  catalog: BuildCatalog
): SummonerSpellInfo[] {
  let desiredIds: string[];
  switch (role) {
    case 'JUNGLE':
      desiredIds = ['SummonerFlash', 'SummonerSmite'];
      break;
    case 'TOP':
      desiredIds = ['SummonerFlash', 'SummonerTeleport'];
      break;
    case 'ADC':
      desiredIds = ['SummonerFlash', 'SummonerBarrier', 'SummonerHeal'];
      break;
    case 'SUPPORT':
      desiredIds =
        archetype === 'ENCHANTER_SUPPORT'
          ? ['SummonerFlash', 'SummonerExhaust', 'SummonerHeal']
          : ['SummonerFlash', 'SummonerDot', 'SummonerExhaust'];
      break;
    case 'MID':
    default:
      desiredIds =
        archetype === 'LETHALITY_ASSASSIN'
          ? ['SummonerFlash', 'SummonerDot', 'SummonerTeleport']
          : ['SummonerFlash', 'SummonerTeleport', 'SummonerBarrier', 'SummonerDot'];
      break;
  }

  const picked: SummonerSpellInfo[] = [];
  for (const id of desiredIds) {
    const spell = catalog.spells[id];
    if (spell && !picked.some((s) => s.id === spell.id)) {
      picked.push(spell);
      if (picked.length === 2) break;
    }
  }
  return picked;
}

function pickKeystone(ids: readonly number[], catalog: BuildCatalog): RuneInfo | null {
  for (const id of ids) {
    if (catalog.runes[id]) return catalog.runes[id];
  }
  const first = Object.values(catalog.runes)[0];
  return first ?? null;
}

export function buildChampionRecommendation(
  champion: Champion,
  assignedRole: RoleId,
  catalog: BuildCatalog
): RecommendedBuild {
  const archetypeKey = detectArchetype(champion, assignedRole);
  const bp = BLUEPRINTS[archetypeKey];

  let starterCandidates: string[];
  if (assignedRole === 'JUNGLE') {
    starterCandidates = [bp.jungleStarterId, '1101', '1102', '1103'];
  } else if (assignedRole === 'SUPPORT') {
    starterCandidates = [bp.supportStarterId, '3865', '1056', '1054'];
  } else {
    starterCandidates = [...bp.laneStarterIds, '1055', '1056', '1054'];
  }

  const starter = pickItems(starterCandidates, catalog, 1);
  const boots = pickItems(bp.bootsIds, catalog, 1)[0] ?? null;
  const coreItems = pickItems(bp.coreItemIds, catalog, 4);
  const coreIds = new Set(coreItems.map((i) => i.id));
  const situationalItems = pickItems(
    bp.situationalItemIds.filter((id) => !coreIds.has(id)),
    catalog,
    3
  );

  const keystone = pickKeystone(bp.keystoneIds, catalog);
  let secondaryId = bp.secondaryTreeId;
  if (keystone && keystone.treeId === secondaryId) {
    secondaryId = secondaryId === 8400 ? 8300 : 8400;
  }
  const secondaryMeta = catalog.treeIcons[secondaryId];
  const secondaryTree = secondaryMeta
    ? { id: secondaryId, name: secondaryMeta.name, iconUrl: secondaryMeta.iconUrl }
    : null;

  const spells = pickSpellsForRole(assignedRole, archetypeKey, catalog);

  return {
    archetypeLabel: bp.label,
    starter,
    boots,
    coreItems,
    situationalItems,
    keystone,
    secondaryTree,
    spells,
  };
}
