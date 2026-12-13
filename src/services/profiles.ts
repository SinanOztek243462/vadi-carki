import { ALL_ROLE_IDS } from '../constants/roles';
import type {
  Champion,
  PlayerProfile,
  ProfileAvatar,
  ProfileStats,
  RoleId,
  RollRecord,
} from '../types/lol';

const PROFILES_STORAGE_KEY = 'lol-random:profiles';
const DEFAULT_PROFILE_ICON_IDS = ['29', '588', '657', '1', '10'];
const DDRAGON_BASE = 'https://ddragon.leagueoflegends.com';

function makeId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function createDefaultProfiles(): PlayerProfile[] {
  const now = Date.now();
  return DEFAULT_PROFILE_ICON_IDS.map((iconId, idx) => ({
    id: `default-player-${idx + 1}`,
    name: `Oyuncu ${idx + 1}`,
    avatar: { kind: 'icon', value: iconId },
    createdAt: now + idx,
    records: [],
  }));
}

export function createProfile(name: string, avatar: ProfileAvatar): PlayerProfile {
  const trimmed = name.trim() || 'Yeni Oyuncu';
  return {
    id: makeId('profile'),
    name: trimmed,
    avatar,
    createdAt: Date.now(),
    records: [],
  };
}

export function updateProfile(
  profiles: readonly PlayerProfile[],
  profileId: string,
  patch: Partial<Pick<PlayerProfile, 'name' | 'avatar'>>
): PlayerProfile[] {
  return profiles.map((p) => {
    if (p.id !== profileId) return p;
    return {
      ...p,
      name: patch.name !== undefined ? patch.name : p.name,
      avatar: patch.avatar !== undefined ? patch.avatar : p.avatar,
    };
  });
}

export interface NewRollInput {
  role: RoleId;
  championId: string;
  championName: string;
  championIconUrl: string;
  patchVersion: string;
  timestamp?: number;
}

export function recordRollForProfile(
  profiles: readonly PlayerProfile[],
  profileId: string,
  roll: NewRollInput
): PlayerProfile[] {
  const record: RollRecord = {
    id: makeId('roll'),
    timestamp: roll.timestamp ?? Date.now(),
    role: roll.role,
    championId: roll.championId,
    championName: roll.championName,
    championIconUrl: roll.championIconUrl,
    patchVersion: roll.patchVersion,
  };

  return profiles.map((p) => {
    if (p.id !== profileId) return p;
    return {
      ...p,
      records: [record, ...p.records].slice(0, 150),
    };
  });
}

export function clearProfileRecords(
  profiles: readonly PlayerProfile[],
  profileId: string
): PlayerProfile[] {
  return profiles.map((p) => (p.id === profileId ? { ...p, records: [] } : p));
}

export function deleteProfile(
  profiles: readonly PlayerProfile[],
  profileId: string
): PlayerProfile[] {
  if (profiles.length <= 1) {
    return [...profiles];
  }
  return profiles.filter((p) => p.id !== profileId);
}

export function computeProfileStats(profile: PlayerProfile): ProfileStats {
  const roleCounts: Record<RoleId, number> = {
    TOP: 0,
    JUNGLE: 0,
    MID: 0,
    ADC: 0,
    SUPPORT: 0,
  };

  const champMap = new Map<
    string,
    { championId: string; championName: string; championIconUrl: string; count: number }
  >();

  for (const rec of profile.records) {
    if (ALL_ROLE_IDS.includes(rec.role)) {
      roleCounts[rec.role] += 1;
    }
    const existing = champMap.get(rec.championId);
    if (existing) {
      existing.count += 1;
    } else {
      champMap.set(rec.championId, {
        championId: rec.championId,
        championName: rec.championName,
        championIconUrl: rec.championIconUrl,
        count: 1,
      });
    }
  }

  const topChampions = Array.from(champMap.values())
    .sort((a, b) => b.count - a.count || a.championName.localeCompare(b.championName, 'tr'))
    .slice(0, 6);

  return {
    totalRolls: profile.records.length,
    roleCounts,
    topChampions,
  };
}

export function resolveAvatarUrl(
  avatar: ProfileAvatar,
  patchVersion: string,
  champions: readonly Champion[]
): string {
  const ver = patchVersion || '16.23.1';
  if (avatar.kind === 'custom') {
    return avatar.value;
  }
  if (avatar.kind === 'champion') {
    const found = champions.find((c) => c.id === avatar.value);
    if (found) return found.iconUrl;
    return `${DDRAGON_BASE}/cdn/${ver}/img/champion/${avatar.value}.png`;
  }
  return `${DDRAGON_BASE}/cdn/${ver}/img/profileicon/${avatar.value}.png`;
}

export function saveProfiles(profiles: readonly PlayerProfile[]): void {
  try {
    localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(profiles));
  } catch {
    // Ignore localStorage quota/privacy errors
  }
}

export function loadProfiles(): PlayerProfile[] {
  try {
    const raw = localStorage.getItem(PROFILES_STORAGE_KEY);
    if (!raw) return createDefaultProfiles();
    const parsed = JSON.parse(raw) as PlayerProfile[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return createDefaultProfiles();
    }
    return parsed.map((p, idx) => ({
      id: typeof p.id === 'string' && p.id ? p.id : `default-player-${idx + 1}`,
      name: typeof p.name === 'string' && p.name.trim() ? p.name : `Oyuncu ${idx + 1}`,
      avatar:
        p.avatar && typeof p.avatar.value === 'string'
          ? p.avatar
          : { kind: 'icon', value: DEFAULT_PROFILE_ICON_IDS[idx % DEFAULT_PROFILE_ICON_IDS.length] },
      createdAt: typeof p.createdAt === 'number' ? p.createdAt : Date.now(),
      records: Array.isArray(p.records) ? p.records : [],
    }));
  } catch {
    return createDefaultProfiles();
  }
}
