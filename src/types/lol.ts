export type RoleId = 'TOP' | 'JUNGLE' | 'MID' | 'ADC' | 'SUPPORT';

export type ChampionTag =
  | 'Fighter'
  | 'Tank'
  | 'Mage'
  | 'Assassin'
  | 'Marksman'
  | 'Support';

export type LocaleCode = 'tr_TR' | 'en_US';

export interface RoleMeta {
  id: RoleId;
  label: string;
  shortLabel: string;
  accentColor: string;
}

export interface Champion {
  id: string;
  key: string;
  name: string;
  title: string;
  blurb: string;
  tags: ChampionTag[];
  roles: RoleId[];
  partype: string;
  difficulty: number;
  iconUrl: string;
  loadingUrl: string;
  splashUrl: string;
}

export interface ItemInfo {
  id: string;
  name: string;
  plaintext: string;
  goldTotal: number;
  iconUrl: string;
}

export interface SummonerSpellInfo {
  id: string;
  name: string;
  description: string;
  iconUrl: string;
}

export interface RuneInfo {
  id: number;
  name: string;
  treeId: number;
  treeName: string;
  treeIconUrl: string;
  iconUrl: string;
}

export interface BuildCatalog {
  items: Record<string, ItemInfo>;
  spells: Record<string, SummonerSpellInfo>;
  runes: Record<number, RuneInfo>;
  treeIcons: Record<number, { name: string; iconUrl: string }>;
}

export interface RecommendedBuild {
  archetypeLabel: string;
  starter: ItemInfo[];
  boots: ItemInfo | null;
  coreItems: ItemInfo[];
  situationalItems: ItemInfo[];
  keystone: RuneInfo | null;
  secondaryTree: { id: number; name: string; iconUrl: string } | null;
  spells: SummonerSpellInfo[];
}

export type ProfileAvatarKind = 'icon' | 'champion' | 'custom';

export interface ProfileAvatar {
  kind: ProfileAvatarKind;
  value: string;
}

export interface RollRecord {
  id: string;
  timestamp: number;
  role: RoleId;
  championId: string;
  championName: string;
  championIconUrl: string;
  patchVersion: string;
}

export interface PlayerProfile {
  id: string;
  name: string;
  avatar: ProfileAvatar;
  createdAt: number;
  records: RollRecord[];
}

export interface ProfileStats {
  totalRolls: number;
  roleCounts: Record<RoleId, number>;
  topChampions: Array<{
    championId: string;
    championName: string;
    championIconUrl: string;
    count: number;
  }>;
}

export interface PlayerSlot {
  slotIndex: number;
  profileId: string;
  playerName: string;
  role: RoleId | null;
  champion: Champion | null;
  roleLocked: boolean;
  championLocked: boolean;
}

export interface RandomizeOptions {
  uniqueRoles: boolean;
  uniqueChampions: boolean;
  roleMatched: boolean;
  excludedChampionIds: ReadonlySet<string>;
  allowedTags?: ReadonlySet<ChampionTag>;
}

export interface RollHistoryAssignment {
  slotIndex: number;
  profileId: string;
  playerName: string;
  role: RoleId;
  champion: Champion;
}

export interface RollHistoryEntry {
  id: string;
  timestamp: number;
  assignments: RollHistoryAssignment[];
}

export interface ChampionDataset {
  version: string;
  locale: LocaleCode;
  champions: Champion[];
  catalog: BuildCatalog;
  profileIconIds: string[];
  fromCache: boolean;
}
