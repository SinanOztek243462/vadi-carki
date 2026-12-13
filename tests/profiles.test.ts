import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearProfileRecords,
  computeProfileStats,
  createDefaultProfiles,
  createProfile,
  deleteProfile,
  loadProfiles,
  recordRollForProfile,
  resolveAvatarUrl,
  saveProfiles,
  updateProfile,
} from '../src/services/profiles';
import type { PlayerProfile } from '../src/types/lol';

describe('profiles service', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('creates 5 default profiles with distinct LoL summoner profile icons', () => {
    const defaults = createDefaultProfiles();
    expect(defaults).toHaveLength(5);
    expect(defaults.map((p) => p.name)).toEqual([
      'Oyuncu 1',
      'Oyuncu 2',
      'Oyuncu 3',
      'Oyuncu 4',
      'Oyuncu 5',
    ]);
    expect(new Set(defaults.map((p) => p.avatar.value)).size).toBe(5);
    expect(defaults.every((p) => p.avatar.kind === 'icon')).toBe(true);
  });

  it('creates, updates, records rolls, and computes role + champion stats accurately', () => {
    let profiles: PlayerProfile[] = createDefaultProfiles();
    const custom = createProfile('Sinan', { kind: 'champion', value: 'Aatrox' });
    profiles = [...profiles, custom];

    profiles = recordRollForProfile(profiles, custom.id, {
      role: 'TOP',
      championId: 'Aatrox',
      championName: 'Aatrox',
      championIconUrl: 'https://example.com/Aatrox.png',
      patchVersion: '16.23.1',
    });
    profiles = recordRollForProfile(profiles, custom.id, {
      role: 'TOP',
      championId: 'Aatrox',
      championName: 'Aatrox',
      championIconUrl: 'https://example.com/Aatrox.png',
      patchVersion: '16.23.1',
    });
    profiles = recordRollForProfile(profiles, custom.id, {
      role: 'ADC',
      championId: 'Jinx',
      championName: 'Jinx',
      championIconUrl: 'https://example.com/Jinx.png',
      patchVersion: '16.23.1',
    });

    const target = profiles.find((p) => p.id === custom.id)!;
    expect(target.records).toHaveLength(3);
    expect(target.records[0].championId).toBe('Jinx'); // newest first

    const stats = computeProfileStats(target);
    expect(stats.totalRolls).toBe(3);
    expect(stats.roleCounts.TOP).toBe(2);
    expect(stats.roleCounts.ADC).toBe(1);
    expect(stats.roleCounts.MID).toBe(0);
    expect(stats.topChampions[0]).toEqual({
      championId: 'Aatrox',
      championName: 'Aatrox',
      championIconUrl: 'https://example.com/Aatrox.png',
      count: 2,
    });
  });

  it('updates profile name/avatar, clears records, and deletes non-last profile cleanly', () => {
    let profiles = createDefaultProfiles();
    const targetId = profiles[0].id;

    profiles = updateProfile(profiles, targetId, {
      name: 'FakerTR',
      avatar: { kind: 'custom', value: 'data:image/png;base64,AAA' },
    });
    expect(profiles[0].name).toBe('FakerTR');
    expect(profiles[0].avatar.kind).toBe('custom');

    profiles = recordRollForProfile(profiles, targetId, {
      role: 'MID',
      championId: 'Ahri',
      championName: 'Ahri',
      championIconUrl: 'ahri.png',
      patchVersion: '16.23.1',
    });
    expect(profiles[0].records).toHaveLength(1);

    profiles = clearProfileRecords(profiles, targetId);
    expect(profiles[0].records).toHaveLength(0);

    profiles = deleteProfile(profiles, targetId);
    expect(profiles).toHaveLength(4);
    expect(profiles.find((p) => p.id === targetId)).toBeUndefined();
  });

  it('resolves avatar URLs for icon, champion, and custom data URI', () => {
    expect(resolveAvatarUrl({ kind: 'icon', value: '588' }, '16.23.1', [])).toBe(
      'https://ddragon.leagueoflegends.com/cdn/16.23.1/img/profileicon/588.png'
    );
    expect(
      resolveAvatarUrl(
        { kind: 'champion', value: 'Ahri' },
        '16.23.1',
        [{ id: 'Ahri', iconUrl: 'https://ddragon/Ahri.png' }] as never
      )
    ).toBe('https://ddragon/Ahri.png');
    expect(
      resolveAvatarUrl({ kind: 'custom', value: 'data:image/png;base64,XYZ' }, '16.23.1', [])
    ).toBe('data:image/png;base64,XYZ');
  });

  it('persists profiles to localStorage and restores them', () => {
    const profiles = createDefaultProfiles();
    const updated = recordRollForProfile(profiles, profiles[0].id, {
      role: 'SUPPORT',
      championId: 'Thresh',
      championName: 'Thresh',
      championIconUrl: 'thresh.png',
      patchVersion: '16.23.1',
    });
    saveProfiles(updated);

    const loaded = loadProfiles();
    expect(loaded).toHaveLength(5);
    expect(loaded[0].records[0].championId).toBe('Thresh');
  });
});
