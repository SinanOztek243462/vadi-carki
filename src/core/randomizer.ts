import { ALL_ROLE_IDS, ROLE_BY_ID } from '../constants/roles';
import type { Champion, PlayerSlot, RandomizeOptions, RoleId } from '../types/lol';

export type RandomGenerator = () => number;

export class InsufficientChampionsError extends Error {
  constructor(required: number, available: number, roleLabel?: string) {
    const message = roleLabel
      ? `${roleLabel} rolü için uygun şampiyon bulunamadı (filtre veya yasaklamaları kontrol et).`
      : `Yeterli şampiyon yok: ${required} oyuncu için havuzda en az ${required} uygun şampiyon olmalı (şu an ${available}).`;
    super(message);
    this.name = 'InsufficientChampionsError';
  }
}

export function cryptoRandom(): number {
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    const arr = new Uint32Array(1);
    globalThis.crypto.getRandomValues(arr);
    return arr[0] / 0x100000000;
  }
  return Math.random();
}

export function shuffleArray<T>(items: readonly T[], rng: RandomGenerator = cryptoRandom): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function pickRandomItem<T>(items: readonly T[], rng: RandomGenerator = cryptoRandom): T {
  const index = Math.floor(rng() * items.length);
  return items[Math.min(index, items.length - 1)];
}

export function createInitialPlayers(): PlayerSlot[] {
  return Array.from({ length: 5 }, (_, slotIndex) => ({
    slotIndex,
    profileId: `default-player-${slotIndex + 1}`,
    playerName: `Oyuncu ${slotIndex + 1}`,
    role: null,
    champion: null,
    roleLocked: false,
    championLocked: false,
  }));
}

export function getEligibleChampions(
  champions: readonly Champion[],
  options: Pick<RandomizeOptions, 'excludedChampionIds' | 'allowedTags'>
): Champion[] {
  const hasTagFilter = Boolean(options.allowedTags && options.allowedTags.size > 0);
  return champions.filter((champ) => {
    if (options.excludedChampionIds.has(champ.id)) {
      return false;
    }
    if (hasTagFilter) {
      return champ.tags.some((tag) => options.allowedTags!.has(tag));
    }
    return true;
  });
}

function assignRolesForSlots(
  slots: readonly PlayerSlot[],
  uniqueRoles: boolean,
  rng: RandomGenerator
): RoleId[] {
  if (!uniqueRoles) {
    return slots.map((slot) =>
      slot.roleLocked && slot.role ? slot.role : pickRandomItem(ALL_ROLE_IDS, rng)
    );
  }

  const lockedRoles = new Set<RoleId>();
  for (const slot of slots) {
    if (slot.roleLocked && slot.role) {
      lockedRoles.add(slot.role);
    }
  }

  const availableRoles = shuffleArray(
    ALL_ROLE_IDS.filter((r) => !lockedRoles.has(r)),
    rng
  );
  let roleCursor = 0;

  return slots.map((slot) => {
    if (slot.roleLocked && slot.role) {
      return slot.role;
    }
    if (roleCursor < availableRoles.length) {
      const next = availableRoles[roleCursor];
      roleCursor += 1;
      return next;
    }
    return pickRandomItem(ALL_ROLE_IDS, rng);
  });
}

function solveUniqueRoleMatchedAssignments(
  slotIndices: readonly number[],
  candidatesBySlot: ReadonlyMap<number, Champion[]>
): Map<number, Champion> | null {
  const orderedSlots = [...slotIndices].sort(
    (a, b) => (candidatesBySlot.get(a)?.length ?? 0) - (candidatesBySlot.get(b)?.length ?? 0)
  );
  const usedIds = new Set<string>();
  const result = new Map<number, Champion>();

  function backtrack(depth: number): boolean {
    if (depth === orderedSlots.length) {
      return true;
    }
    const slotIndex = orderedSlots[depth];
    const candidates = candidatesBySlot.get(slotIndex) ?? [];
    for (const champ of candidates) {
      if (usedIds.has(champ.id)) continue;
      usedIds.add(champ.id);
      result.set(slotIndex, champ);
      if (backtrack(depth + 1)) {
        return true;
      }
      result.delete(slotIndex);
      usedIds.delete(champ.id);
    }
    return false;
  }

  return backtrack(0) ? result : null;
}

export function randomizeTeam(
  slots: readonly PlayerSlot[],
  champions: readonly Champion[],
  options: RandomizeOptions,
  rng: RandomGenerator = cryptoRandom
): PlayerSlot[] {
  const eligible = getEligibleChampions(champions, options);

  const lockedChampionIds = new Set<string>();
  const unlockedChampSlotIndices: number[] = [];

  for (let i = 0; i < slots.length; i += 1) {
    const slot = slots[i];
    if (slot.championLocked && slot.champion) {
      lockedChampionIds.add(slot.champion.id);
    } else {
      unlockedChampSlotIndices.push(i);
    }
  }

  const championPool = options.uniqueChampions
    ? eligible.filter((c) => !lockedChampionIds.has(c.id))
    : eligible;

  if (options.uniqueChampions && championPool.length < unlockedChampSlotIndices.length) {
    throw new InsufficientChampionsError(unlockedChampSlotIndices.length, championPool.length);
  }
  if (!options.uniqueChampions && unlockedChampSlotIndices.length > 0 && championPool.length === 0) {
    throw new InsufficientChampionsError(1, 0);
  }

  const assignedRoles = assignRolesForSlots(slots, options.uniqueRoles, rng);

  if (options.roleMatched) {
    const candidatesBySlot = new Map<number, Champion[]>();
    for (const slotIdx of unlockedChampSlotIndices) {
      const role = assignedRoles[slotIdx];
      const roleCandidates = shuffleArray(
        championPool.filter((c) => c.roles.includes(role)),
        rng
      );
      if (roleCandidates.length === 0) {
        throw new InsufficientChampionsError(1, 0, ROLE_BY_ID[role].label);
      }
      candidatesBySlot.set(slotIdx, roleCandidates);
    }

    if (options.uniqueChampions) {
      const solved = solveUniqueRoleMatchedAssignments(unlockedChampSlotIndices, candidatesBySlot);
      if (!solved) {
        const bottleneckIdx = unlockedChampSlotIndices.reduce((best, curr) =>
          (candidatesBySlot.get(curr)?.length ?? 0) < (candidatesBySlot.get(best)?.length ?? 0)
            ? curr
            : best
        );
        throw new InsufficientChampionsError(
          1,
          0,
          ROLE_BY_ID[assignedRoles[bottleneckIdx]].label
        );
      }
      return slots.map((slot, idx) => ({
        ...slot,
        role: assignedRoles[idx],
        champion:
          slot.championLocked && slot.champion ? slot.champion : solved.get(idx) ?? slot.champion,
      }));
    }

    return slots.map((slot, idx) => {
      if (slot.championLocked && slot.champion) {
        return { ...slot, role: assignedRoles[idx] };
      }
      const roleCandidates = candidatesBySlot.get(idx) ?? championPool;
      return {
        ...slot,
        role: assignedRoles[idx],
        champion: pickRandomItem(roleCandidates, rng),
      };
    });
  }

  const shuffledChamps = shuffleArray(championPool, rng);
  let champCursor = 0;

  return slots.map((slot, idx) => {
    const nextRole = assignedRoles[idx];
    if (slot.championLocked && slot.champion) {
      return { ...slot, role: nextRole };
    }
    const nextChamp = options.uniqueChampions
      ? shuffledChamps[champCursor++]
      : pickRandomItem(championPool, rng);
    return {
      ...slot,
      role: nextRole,
      champion: nextChamp,
    };
  });
}

export function rerollPlayerChampion(
  slots: readonly PlayerSlot[],
  targetSlotIndex: number,
  champions: readonly Champion[],
  options: RandomizeOptions,
  rng: RandomGenerator = cryptoRandom
): PlayerSlot[] {
  const target = slots[targetSlotIndex];
  if (!target) {
    return [...slots];
  }

  const eligible = getEligibleChampions(champions, options);
  const teammateChampIds = new Set<string>();
  if (options.uniqueChampions) {
    for (let i = 0; i < slots.length; i += 1) {
      if (i !== targetSlotIndex && slots[i].champion) {
        teammateChampIds.add(slots[i].champion!.id);
      }
    }
  }

  const roleFiltered =
    options.roleMatched && target.role
      ? eligible.filter((c) => c.roles.includes(target.role!))
      : eligible;

  const available = roleFiltered.filter((c) => !teammateChampIds.has(c.id));
  if (available.length === 0) {
    const roleLabel =
      options.roleMatched && target.role ? ROLE_BY_ID[target.role].label : undefined;
    throw new InsufficientChampionsError(1, 0, roleLabel);
  }

  const withoutCurrent = target.champion
    ? available.filter((c) => c.id !== target.champion!.id)
    : available;
  const pool = withoutCurrent.length > 0 ? withoutCurrent : available;
  const nextChampion = pickRandomItem(pool, rng);

  return slots.map((slot, idx) =>
    idx === targetSlotIndex ? { ...slot, champion: nextChampion } : slot
  );
}

export function assignPlayerRole(
  slots: readonly PlayerSlot[],
  targetSlotIndex: number,
  role: RoleId,
  uniqueRoles: boolean
): PlayerSlot[] {
  const target = slots[targetSlotIndex];
  if (!target) {
    return [...slots];
  }

  const previousRole = target.role;
  if (previousRole === role) {
    return [...slots];
  }

  const conflictingIndex = uniqueRoles
    ? slots.findIndex((s, idx) => idx !== targetSlotIndex && s.role === role)
    : -1;

  let replacementForConflict: RoleId | null = previousRole;
  if (conflictingIndex !== -1 && replacementForConflict === null) {
    const taken = new Set(
      slots
        .filter((_, idx) => idx !== conflictingIndex && idx !== targetSlotIndex)
        .map((s) => s.role)
        .filter((r): r is RoleId => r !== null)
    );
    taken.add(role);
    replacementForConflict = ALL_ROLE_IDS.find((r) => !taken.has(r)) ?? null;
  }

  return slots.map((slot, idx) => {
    if (idx === targetSlotIndex) {
      return { ...slot, role };
    }
    if (idx === conflictingIndex) {
      return { ...slot, role: replacementForConflict, roleLocked: false };
    }
    return slot;
  });
}

export function formatTeamForDiscord(slots: readonly PlayerSlot[], patchVersion: string): string {
  const header = `⚔️ **Vadi Çarkı — 5'li Rastgele Takım** (Yama ${patchVersion})`;
  const lines = slots.map((slot) => {
    const roleMeta = slot.role ? ROLE_BY_ID[slot.role] : null;
    const roleText = roleMeta ? `${roleMeta.label} (${roleMeta.shortLabel})` : 'Rol Atanmadı';
    const champText = slot.champion ? slot.champion.name : 'Şampiyon Seçilmedi';
    return `• ${slot.playerName} • ${roleText} → ${champText}`;
  });
  return [header, ...lines].join('\n');
}
