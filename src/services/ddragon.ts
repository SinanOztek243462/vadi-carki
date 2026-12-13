import defaultChampionRolesRaw from '../constants/defaultChampionRoles.json';
import type {
  BuildCatalog,
  Champion,
  ChampionDataset,
  ChampionTag,
  ItemInfo,
  LocaleCode,
  RoleId,
  RuneInfo,
  SummonerSpellInfo,
} from '../types/lol';

const DDRAGON_BASE = 'https://ddragon.leagueoflegends.com';
const CDRAGON_STATS_URL =
  'https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-champion-statistics/global/default/rcp-fe-lol-champion-statistics.js';
const CACHE_KEY_PREFIX = 'lol-random:ddragon:v3:';

const DEFAULT_CHAMPION_ROLES = defaultChampionRolesRaw as Record<string, RoleId[]>;
const FALLBACK_PROFILE_ICONS = [
  '29', '588', '657', '1', '10', '7', '16', '23', '502', '682', '713', '907', '1153', '1301', '1452', '3551',
];

const CDRAGON_POS_TO_ROLE: Record<string, RoleId> = {
  TOP: 'TOP',
  JUNGLE: 'JUNGLE',
  MIDDLE: 'MID',
  BOTTOM: 'ADC',
  SUPPORT: 'SUPPORT',
};

interface RawDdragonChampion {
  id: string;
  key: string;
  name: string;
  title: string;
  blurb: string;
  partype?: string;
  info?: {
    difficulty?: number;
  };
  image: {
    full: string;
  };
  tags?: string[];
}

export interface RawDdragonChampionResponse {
  version: string;
  data: Record<string, RawDdragonChampion>;
}

interface RawItemPayload {
  data?: Record<
    string,
    {
      name?: string;
      plaintext?: string;
      gold?: { total?: number };
    }
  >;
}

interface RawSpellPayload {
  data?: Record<
    string,
    {
      name?: string;
      description?: string;
      image?: { full?: string };
    }
  >;
}

interface RawRuneTree {
  id: number;
  name: string;
  icon: string;
  slots?: Array<{
    runes?: Array<{
      id: number;
      name: string;
      icon: string;
    }>;
  }>;
}

interface RawProfileIconsPayload {
  data?: Record<string, { id: number | string }>;
}

interface CachedDatasetPayload {
  version: string;
  locale: LocaleCode;
  champions: Champion[];
  catalog?: BuildCatalog;
  profileIconIds?: string[];
}

export function createEmptyCatalog(): BuildCatalog {
  return {
    items: {},
    spells: {},
    runes: {},
    treeIcons: {},
  };
}

export function buildChampionUrls(
  version: string,
  championId: string,
  imageFull = `${championId}.png`
): Pick<Champion, 'iconUrl' | 'loadingUrl' | 'splashUrl'> {
  return {
    iconUrl: `${DDRAGON_BASE}/cdn/${version}/img/champion/${imageFull}`,
    loadingUrl: `${DDRAGON_BASE}/cdn/img/champion/loading/${championId}_0.jpg`,
    splashUrl: `${DDRAGON_BASE}/cdn/img/champion/splash/${championId}_0.jpg`,
  };
}

export function inferRolesFromTags(tags: readonly ChampionTag[]): RoleId[] {
  const roles = new Set<RoleId>();
  if (tags.includes('Marksman')) roles.add('ADC');
  if (tags.includes('Support')) roles.add('SUPPORT');
  if (tags.includes('Fighter') || tags.includes('Tank')) {
    roles.add('TOP');
    roles.add('JUNGLE');
  }
  if (tags.includes('Mage') || tags.includes('Assassin')) roles.add('MID');
  if (roles.size === 0) roles.add('MID');
  return Array.from(roles);
}

export function parseChampionRolesScript(scriptText: string): Record<string, RoleId[]> {
  const match = scriptText.match(/JSON\.parse\('(\{.*?\})'\)/);
  if (!match) {
    return {};
  }

  let rawByPos: Record<string, Record<string, number>>;
  try {
    rawByPos = JSON.parse(match[1]) as Record<string, Record<string, number>>;
  } catch {
    return {};
  }

  const collected = new Map<string, Array<{ role: RoleId; rate: number }>>();
  for (const [posKey, champRates] of Object.entries(rawByPos)) {
    const role = CDRAGON_POS_TO_ROLE[posKey];
    if (!role || !champRates || typeof champRates !== 'object') continue;
    for (const [champKey, rate] of Object.entries(champRates)) {
      if (typeof rate !== 'number') continue;
      const list = collected.get(champKey) ?? [];
      list.push({ role, rate });
      collected.set(champKey, list);
    }
  }

  const result: Record<string, RoleId[]> = {};
  for (const [champKey, list] of collected.entries()) {
    list.sort((a, b) => b.rate - a.rate);
    result[champKey] = list.map((item) => item.role);
  }
  return result;
}

export function parseDdragonChampions(
  payload: RawDdragonChampionResponse,
  version: string,
  roleMap: Record<string, RoleId[]> = DEFAULT_CHAMPION_ROLES
): Champion[] {
  const entries = Object.values(payload.data ?? {});
  return entries
    .map((raw) => {
      const tags = (raw.tags ?? []) as ChampionTag[];
      const mappedRoles = roleMap[raw.key] ?? DEFAULT_CHAMPION_ROLES[raw.key];
      const roles = mappedRoles && mappedRoles.length > 0 ? mappedRoles : inferRolesFromTags(tags);
      const urls = buildChampionUrls(version, raw.id, raw.image?.full);
      return {
        id: raw.id,
        key: raw.key,
        name: raw.name,
        title: raw.title,
        blurb: raw.blurb ?? '',
        tags,
        roles,
        partype: raw.partype ?? '',
        difficulty: raw.info?.difficulty ?? 5,
        ...urls,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'tr'));
}

function parseBuildCatalog(
  version: string,
  rawItems: RawItemPayload | null,
  rawSpells: RawSpellPayload | null,
  rawRunes: RawRuneTree[] | null
): BuildCatalog {
  const items: Record<string, ItemInfo> = {};
  for (const [id, item] of Object.entries(rawItems?.data ?? {})) {
    items[id] = {
      id,
      name: item.name ?? id,
      plaintext: item.plaintext ?? '',
      goldTotal: item.gold?.total ?? 0,
      iconUrl: `${DDRAGON_BASE}/cdn/${version}/img/item/${id}.png`,
    };
  }

  const spells: Record<string, SummonerSpellInfo> = {};
  for (const [id, spell] of Object.entries(rawSpells?.data ?? {})) {
    const imgFile = spell.image?.full ?? `${id}.png`;
    spells[id] = {
      id,
      name: spell.name ?? id,
      description: spell.description ?? '',
      iconUrl: `${DDRAGON_BASE}/cdn/${version}/img/spell/${imgFile}`,
    };
  }

  const runes: Record<number, RuneInfo> = {};
  const treeIcons: Record<number, { name: string; iconUrl: string }> = {};
  if (Array.isArray(rawRunes)) {
    for (const tree of rawRunes) {
      const treeIconUrl = `${DDRAGON_BASE}/cdn/img/${tree.icon}`;
      treeIcons[tree.id] = { name: tree.name, iconUrl: treeIconUrl };
      const keystoneSlot = tree.slots?.[0];
      for (const rune of keystoneSlot?.runes ?? []) {
        runes[rune.id] = {
          id: rune.id,
          name: rune.name,
          treeId: tree.id,
          treeName: tree.name,
          treeIconUrl,
          iconUrl: `${DDRAGON_BASE}/cdn/img/${rune.icon}`,
        };
      }
    }
  }

  return { items, spells, runes, treeIcons };
}

function parseProfileIconIds(rawIcons: RawProfileIconsPayload | null): string[] {
  const keys = Object.keys(rawIcons?.data ?? {});
  if (keys.length === 0) return FALLBACK_PROFILE_ICONS;
  const curated = FALLBACK_PROFILE_ICONS.filter((id) => keys.includes(id));
  const extra = keys.filter((id) => !curated.includes(id)).slice(0, 48 - curated.length);
  return [...curated, ...extra];
}

function readCachedDataset(locale: LocaleCode): CachedDatasetPayload | null {
  try {
    const raw = localStorage.getItem(`${CACHE_KEY_PREFIX}${locale}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedDatasetPayload;
    if (!parsed.version || !Array.isArray(parsed.champions) || parsed.champions.length === 0) {
      return null;
    }
    return {
      ...parsed,
      champions: parsed.champions.map((champ) => ({
        ...champ,
        partype: champ.partype ?? '',
        roles:
          Array.isArray(champ.roles) && champ.roles.length > 0
            ? champ.roles
            : DEFAULT_CHAMPION_ROLES[champ.key] ?? inferRolesFromTags(champ.tags ?? []),
      })),
    };
  } catch {
    return null;
  }
}

function writeCachedDataset(payload: CachedDatasetPayload): void {
  try {
    localStorage.setItem(`${CACHE_KEY_PREFIX}${payload.locale}`, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-mode failures
  }
}

async function fetchLiveRoleMap(fetcher: typeof fetch): Promise<Record<string, RoleId[]>> {
  try {
    const res = await fetcher(CDRAGON_STATS_URL);
    if (!res.ok) return DEFAULT_CHAMPION_ROLES;
    const text = await res.text();
    const parsed = parseChampionRolesScript(text);
    return Object.keys(parsed).length > 0 ? parsed : DEFAULT_CHAMPION_ROLES;
  } catch {
    return DEFAULT_CHAMPION_ROLES;
  }
}

async function fetchOptionalJson<T>(fetcher: typeof fetch, url: string): Promise<T | null> {
  try {
    const res = await fetcher(url);
    if (!res || !res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export interface FetchDatasetOptions {
  locale?: LocaleCode;
  fetcher?: typeof fetch;
}

export async function fetchChampionDataset(
  options: FetchDatasetOptions = {}
): Promise<ChampionDataset> {
  const locale: LocaleCode = options.locale ?? 'tr_TR';
  const fetcher = options.fetcher ?? fetch;

  try {
    const versionsRes = await fetcher(`${DDRAGON_BASE}/api/versions.json`);
    if (!versionsRes.ok) {
      throw new Error(`HTTP ${versionsRes.status}`);
    }
    const versions = (await versionsRes.json()) as string[];
    const latestVersion = versions[0];
    if (!latestVersion) {
      throw new Error('Empty Data Dragon versions list');
    }

    const baseDataUrl = `${DDRAGON_BASE}/cdn/${latestVersion}/data/${locale}`;
    const [champsRes, liveRoleMap, rawItems, rawSpells, rawRunes, rawIcons] = await Promise.all([
      fetcher(`${baseDataUrl}/champion.json`),
      fetchLiveRoleMap(fetcher),
      fetchOptionalJson<RawItemPayload>(fetcher, `${baseDataUrl}/item.json`),
      fetchOptionalJson<RawSpellPayload>(fetcher, `${baseDataUrl}/summoner.json`),
      fetchOptionalJson<RawRuneTree[]>(fetcher, `${baseDataUrl}/runesReforged.json`),
      fetchOptionalJson<RawProfileIconsPayload>(fetcher, `${baseDataUrl}/profileicon.json`),
    ]);

    if (!champsRes.ok) {
      throw new Error(`HTTP ${champsRes.status}`);
    }
    const payload = (await champsRes.json()) as RawDdragonChampionResponse;
    const champions = parseDdragonChampions(payload, latestVersion, liveRoleMap);
    const catalog = parseBuildCatalog(latestVersion, rawItems, rawSpells, rawRunes);
    const profileIconIds = parseProfileIconIds(rawIcons);

    writeCachedDataset({ version: latestVersion, locale, champions, catalog, profileIconIds });
    return {
      version: latestVersion,
      locale,
      champions,
      catalog,
      profileIconIds,
      fromCache: false,
    };
  } catch (err) {
    const cached = readCachedDataset(locale);
    if (cached) {
      return {
        version: cached.version,
        locale: cached.locale,
        champions: cached.champions,
        catalog: cached.catalog ?? createEmptyCatalog(),
        profileIconIds: cached.profileIconIds ?? FALLBACK_PROFILE_ICONS,
        fromCache: true,
      };
    }

    const detail = err instanceof Error ? err.message : 'Bilinmeyen ağ hatası';
    throw new Error(`Şampiyon verileri alınamadı: ${detail}`);
  }
}
