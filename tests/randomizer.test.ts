import { describe, expect, it } from 'vitest';
import {
  InsufficientChampionsError,
  assignPlayerRole,
  createInitialPlayers,
  formatTeamForDiscord,
  randomizeTeam,
  rerollPlayerChampion,
} from '../src/core/randomizer';
import type { Champion, ChampionTag, PlayerSlot, RoleId } from '../src/types/lol';

function makeChampion(
  id: string,
  tags: ChampionTag[] = ['Fighter'],
  roles: RoleId[] = ['TOP']
): Champion {
  return {
    id,
    key: id,
    name: id,
    title: `${id} Unvanı`,
    blurb: `${id} hikayesi`,
    tags,
    roles,
    partype: 'Mana',
    difficulty: 5,
    iconUrl: `https://example.com/${id}.png`,
    loadingUrl: `https://example.com/${id}_0.jpg`,
    splashUrl: `https://example.com/${id}_splash.jpg`,
  };
}

const TEN_CHAMPS: Champion[] = [
  makeChampion('Aatrox', ['Fighter'], ['TOP']),
  makeChampion('Ahri', ['Mage', 'Assassin'], ['MID']),
  makeChampion('Jinx', ['Marksman'], ['ADC']),
  makeChampion('Thresh', ['Support'], ['SUPPORT']),
  makeChampion('LeeSin', ['Fighter', 'Assassin'], ['JUNGLE']),
  makeChampion('Lux', ['Mage', 'Support'], ['MID', 'SUPPORT']),
  makeChampion('Ornn', ['Tank'], ['TOP']),
  makeChampion('Zed', ['Assassin'], ['MID', 'JUNGLE']),
  makeChampion('Caitlyn', ['Marksman'], ['ADC']),
  makeChampion('Braum', ['Support', 'Tank'], ['SUPPORT']),
];

function deterministicRng(values: number[]): () => number {
  let index = 0;
  return () => {
    const val = values[index % values.length];
    index += 1;
    return val;
  };
}

describe('randomizer engine', () => {
  it('creates 5 default player slots numbered 1 to 5 with no locks', () => {
    const slots = createInitialPlayers();
    expect(slots).toHaveLength(5);
    expect(slots.map((s) => s.playerName)).toEqual([
      'Oyuncu 1',
      'Oyuncu 2',
      'Oyuncu 3',
      'Oyuncu 4',
      'Oyuncu 5',
    ]);
    expect(slots.every((s) => !s.roleLocked && !s.championLocked && s.role === null && s.champion === null)).toBe(true);
  });

  it('assigns 5 distinct roles and 5 distinct champions when uniqueRoles and uniqueChampions are enabled', () => {
    const slots = createInitialPlayers();
    const result = randomizeTeam(
      slots,
      TEN_CHAMPS,
      {
        uniqueRoles: true,
        uniqueChampions: true,
        roleMatched: false,
        excludedChampionIds: new Set(),
      },
      deterministicRng([0.15, 0.72, 0.34, 0.91, 0.05, 0.58])
    );

    const roles = result.map((s) => s.role);
    const champIds = result.map((s) => s.champion?.id);

    expect(new Set(roles)).toEqual(new Set<RoleId>(['TOP', 'JUNGLE', 'MID', 'ADC', 'SUPPORT']));
    expect(new Set(champIds).size).toBe(5);
    expect(result.every((s) => s.champion !== null)).toBe(true);
  });

  it('assigns role-matched champions to every player when roleMatched is enabled', () => {
    const slots = createInitialPlayers();
    const result = randomizeTeam(
      slots,
      TEN_CHAMPS,
      {
        uniqueRoles: true,
        uniqueChampions: true,
        roleMatched: true,
        excludedChampionIds: new Set(),
      },
      deterministicRng([0.1, 0.4, 0.7, 0.2, 0.85, 0.3])
    );

    expect(result.every((s) => s.role !== null && s.champion !== null)).toBe(true);
    for (const slot of result) {
      expect(slot.champion!.roles).toContain(slot.role);
    }
    expect(new Set(result.map((s) => s.champion!.id)).size).toBe(5);
  });

  it('avoids false failures on tight multi-role pools when roleMatched is enabled', () => {
    const tightPool: Champion[] = [
      makeChampion('Yasuo', ['Fighter'], ['MID', 'ADC']),
      makeChampion('Jinx', ['Marksman'], ['ADC']),
      makeChampion('Aatrox', ['Fighter'], ['TOP']),
      makeChampion('LeeSin', ['Fighter'], ['JUNGLE']),
      makeChampion('Thresh', ['Support'], ['SUPPORT']),
    ];
    // Here MID only has Yasuo! If ADC greedily stole Yasuo first, MID would fail.
    // MRV ordering must assign MID=Yasuo and ADC=Jinx so all 5 succeed!
    const slots = createInitialPlayers().map((s, idx) => ({
      ...s,
      role: (['ADC', 'TOP', 'JUNGLE', 'SUPPORT', 'MID'] as RoleId[])[idx],
      roleLocked: true,
    }));

    const result = randomizeTeam(
      slots,
      tightPool,
      {
        uniqueRoles: true,
        uniqueChampions: true,
        roleMatched: true,
        excludedChampionIds: new Set(),
      },
      deterministicRng([0.0]) // forces index 0 (Yasuo) if ADC picked naively first!
    );

    const byRole = new Map(result.map((s) => [s.role, s.champion!.id]));
    expect(byRole.get('MID')).toBe('Yasuo');
    expect(byRole.get('ADC')).toBe('Jinx');
  });

  it('rerolls a single player champion within their role pool when roleMatched is enabled', () => {
    const slots: PlayerSlot[] = [
      { slotIndex: 0, profileId: 'p1', playerName: 'P1', role: 'TOP', champion: TEN_CHAMPS[0], roleLocked: false, championLocked: false },
      { slotIndex: 1, profileId: 'p2', playerName: 'P2', role: 'JUNGLE', champion: TEN_CHAMPS[4], roleLocked: false, championLocked: false },
      { slotIndex: 2, profileId: 'p3', playerName: 'P3', role: 'MID', champion: TEN_CHAMPS[1], roleLocked: false, championLocked: false },
      { slotIndex: 3, profileId: 'p4', playerName: 'P4', role: 'ADC', champion: TEN_CHAMPS[2], roleLocked: false, championLocked: false },
      { slotIndex: 4, profileId: 'p5', playerName: 'P5', role: 'SUPPORT', champion: TEN_CHAMPS[3], roleLocked: false, championLocked: false },
    ];

    // Reroll ADC (Jinx -> must become Caitlyn, the only other ADC in TEN_CHAMPS)
    const updated = rerollPlayerChampion(
      slots,
      3,
      TEN_CHAMPS,
      {
        uniqueRoles: true,
        uniqueChampions: true,
        roleMatched: true,
        excludedChampionIds: new Set(),
      },
      deterministicRng([0.5])
    );

    expect(updated[3].role).toBe('ADC');
    expect(updated[3].champion?.id).toBe('Caitlyn');
  });

  it('preserves locked role and locked champion and prevents other players from getting duplicates', () => {
    const base = createInitialPlayers();
    const lockedChamp = TEN_CHAMPS[1]; // Ahri
    const slots: PlayerSlot[] = base.map((slot, idx) => {
      if (idx === 0) {
        return {
          ...slot,
          role: 'MID',
          champion: lockedChamp,
          roleLocked: true,
          championLocked: true,
        };
      }
      if (idx === 2) {
        return {
          ...slot,
          role: 'SUPPORT',
          champion: TEN_CHAMPS[0],
          roleLocked: true,
          championLocked: false,
        };
      }
      return slot;
    });

    const result = randomizeTeam(
      slots,
      TEN_CHAMPS,
      {
        uniqueRoles: true,
        uniqueChampions: true,
        roleMatched: false,
        excludedChampionIds: new Set(),
      },
      deterministicRng([0.4, 0.2, 0.8, 0.1, 0.6])
    );

    expect(result[0].role).toBe('MID');
    expect(result[0].champion?.id).toBe('Ahri');
    expect(result[2].role).toBe('SUPPORT');
    expect(new Set(result.map((s) => s.role))).toEqual(
      new Set<RoleId>(['TOP', 'JUNGLE', 'MID', 'ADC', 'SUPPORT'])
    );
    expect(new Set(result.map((s) => s.champion?.id)).size).toBe(5);
  });

  it('filters out excluded and non-matching tag champions cleanly', () => {
    const champsWithSupports = [
      ...TEN_CHAMPS,
      makeChampion('Morgana', ['Mage', 'Support']),
      makeChampion('Nami', ['Support', 'Mage']),
    ];
    const slots = createInitialPlayers();
    const result = randomizeTeam(
      slots,
      champsWithSupports,
      {
        uniqueRoles: true,
        uniqueChampions: true,
        roleMatched: false,
        excludedChampionIds: new Set(['Ahri']),
        allowedTags: new Set<ChampionTag>(['Mage', 'Support']),
      },
      deterministicRng([0.2, 0.5, 0.8])
    );

    expect(new Set(result.map((s) => s.champion?.id))).toEqual(
      new Set(['Thresh', 'Lux', 'Braum', 'Morgana', 'Nami'])
    );
  });

  it('allows duplicate roles and duplicate champions when unique flags are false', () => {
    const twoChamps = TEN_CHAMPS.slice(0, 2);
    const slots = createInitialPlayers();

    const result = randomizeTeam(
      slots,
      twoChamps,
      {
        uniqueRoles: false,
        uniqueChampions: false,
        roleMatched: false,
        excludedChampionIds: new Set(),
      },
      deterministicRng([0.0, 0.0, 0.99, 0.99, 0.0])
    );

    expect(result).toHaveLength(5);
    expect(result.every((s) => s.role !== null && s.champion !== null)).toBe(true);
  });

  it('throws InsufficientChampionsError when unique champions are fewer than unlocked players', () => {
    const slots = createInitialPlayers();
    const fourChamps = TEN_CHAMPS.slice(0, 4);

    expect(() =>
      randomizeTeam(slots, fourChamps, {
        uniqueRoles: true,
        uniqueChampions: true,
        roleMatched: false,
        excludedChampionIds: new Set(),
      })
    ).toThrow(InsufficientChampionsError);
  });

  it('rerolls a single player champion without changing role or duplicating teammates', () => {
    const initial = randomizeTeam(
      createInitialPlayers(),
      TEN_CHAMPS,
      {
        uniqueRoles: true,
        uniqueChampions: true,
        roleMatched: false,
        excludedChampionIds: new Set(),
      },
      deterministicRng([0.11, 0.22, 0.33, 0.44, 0.55])
    );

    const targetIndex = 2;
    const oldChampId = initial[targetIndex].champion!.id;
    const oldRole = initial[targetIndex].role;

    const updated = rerollPlayerChampion(
      initial,
      targetIndex,
      TEN_CHAMPS,
      {
        uniqueRoles: true,
        uniqueChampions: true,
        roleMatched: false,
        excludedChampionIds: new Set(),
      },
      deterministicRng([0.66, 0.77])
    );

    expect(updated[targetIndex].role).toBe(oldRole);
    expect(updated[targetIndex].champion?.id).not.toBe(oldChampId);
    expect(new Set(updated.map((s) => s.champion?.id)).size).toBe(5);
  });

  it('formats assigned 5-player team cleanly for Discord copy', () => {
    const slots: PlayerSlot[] = [
      { slotIndex: 0, profileId: 'p1', playerName: 'Ahmet', role: 'TOP', champion: TEN_CHAMPS[0], roleLocked: false, championLocked: false },
      { slotIndex: 1, profileId: 'p2', playerName: 'Mehmet', role: 'JUNGLE', champion: TEN_CHAMPS[4], roleLocked: false, championLocked: false },
      { slotIndex: 2, profileId: 'p3', playerName: 'Ayşe', role: 'MID', champion: TEN_CHAMPS[1], roleLocked: false, championLocked: false },
      { slotIndex: 3, profileId: 'p4', playerName: 'Can', role: 'ADC', champion: TEN_CHAMPS[2], roleLocked: false, championLocked: false },
      { slotIndex: 4, profileId: 'p5', playerName: 'Ece', role: 'SUPPORT', champion: TEN_CHAMPS[3], roleLocked: false, championLocked: false },
    ];

    const text = formatTeamForDiscord(slots, '16.23.1');
    expect(text).toContain('Yama 16.23.1');
    expect(text).toContain('Ahmet • Üst Koridor (Top) → Aatrox');
    expect(text).toContain('Ece • Destek (Support) → Thresh');
  });

  it('swaps roles cleanly when manually assigning an already-taken role under uniqueRoles mode', () => {
    const slots: PlayerSlot[] = [
      { slotIndex: 0, profileId: 'p1', playerName: 'P1', role: 'TOP', champion: TEN_CHAMPS[0], roleLocked: false, championLocked: false },
      { slotIndex: 1, profileId: 'p2', playerName: 'P2', role: 'JUNGLE', champion: TEN_CHAMPS[1], roleLocked: false, championLocked: false },
      { slotIndex: 2, profileId: 'p3', playerName: 'P3', role: 'MID', champion: TEN_CHAMPS[2], roleLocked: false, championLocked: false },
      { slotIndex: 3, profileId: 'p4', playerName: 'P4', role: 'ADC', champion: TEN_CHAMPS[3], roleLocked: false, championLocked: false },
      { slotIndex: 4, profileId: 'p5', playerName: 'P5', role: 'SUPPORT', champion: TEN_CHAMPS[4], roleLocked: false, championLocked: false },
    ];

    const updated = assignPlayerRole(slots, 0, 'MID', true);
    expect(updated[0].role).toBe('MID');
    expect(updated[2].role).toBe('TOP');
    expect(new Set(updated.map((s) => s.role))).toEqual(
      new Set<RoleId>(['TOP', 'JUNGLE', 'MID', 'ADC', 'SUPPORT'])
    );
  });
});
