import { describe, expect, it, vi, beforeEach } from 'vitest';
import {
  buildChampionUrls,
  fetchChampionDataset,
  parseChampionRolesScript,
  parseDdragonChampions,
} from '../src/services/ddragon';

const SAMPLE_DDRAGON_PAYLOAD = {
  type: 'champion',
  format: 'standAloneComplex',
  version: '16.23.1',
  data: {
    Ahri: {
      version: '16.23.1',
      id: 'Ahri',
      key: '103',
      name: 'Ahri',
      title: 'Dokuz Kuyruklu Tilki',
      blurb: 'Runeterra aleminin gizli güçleriyle doğuştan bir bağlantısı olan...',
      info: { attack: 3, defense: 4, magic: 8, difficulty: 5 },
      image: {
        full: 'Ahri.png',
        sprite: 'champion0.png',
        group: 'champion',
        x: 48,
        y: 0,
        w: 48,
        h: 48,
      },
      tags: ['Mage', 'Assassin'],
      partype: 'Mana',
      stats: { hp: 590 },
    },
    Aatrox: {
      version: '16.23.1',
      id: 'Aatrox',
      key: '266',
      name: 'Aatrox',
      title: 'Darkin Kılıcı',
      blurb: 'Bir zamanlar Shurima...',
      info: { attack: 8, defense: 4, magic: 3, difficulty: 4 },
      image: {
        full: 'Aatrox.png',
        sprite: 'champion0.png',
        group: 'champion',
        x: 0,
        y: 0,
        w: 48,
        h: 48,
      },
      tags: ['Fighter'],
      partype: 'Kan Kuyusu',
      stats: { hp: 650 },
    },
  },
};

describe('ddragon service', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('builds official Data Dragon icon, loading and splash URLs for a champion', () => {
    expect(buildChampionUrls('16.23.1', 'MonkeyKing', 'MonkeyKing.png')).toEqual({
      iconUrl: 'https://ddragon.leagueoflegends.com/cdn/16.23.1/img/champion/MonkeyKing.png',
      loadingUrl: 'https://ddragon.leagueoflegends.com/cdn/img/champion/loading/MonkeyKing_0.jpg',
      splashUrl: 'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/MonkeyKing_0.jpg',
    });
  });

  it('parses and sorts Data Dragon champions alphabetically by Turkish display name', () => {
    const champions = parseDdragonChampions(SAMPLE_DDRAGON_PAYLOAD, '16.23.1');

    expect(champions).toHaveLength(2);
    expect(champions.map((c) => c.name)).toEqual(['Aatrox', 'Ahri']);
    expect(champions[1]).toEqual({
      id: 'Ahri',
      key: '103',
      name: 'Ahri',
      title: 'Dokuz Kuyruklu Tilki',
      blurb: 'Runeterra aleminin gizli güçleriyle doğuştan bir bağlantısı olan...',
      tags: ['Mage', 'Assassin'],
      roles: ['MID'],
      partype: 'Mana',
      difficulty: 5,
      iconUrl: 'https://ddragon.leagueoflegends.com/cdn/16.23.1/img/champion/Ahri.png',
      loadingUrl: 'https://ddragon.leagueoflegends.com/cdn/img/champion/loading/Ahri_0.jpg',
      splashUrl: 'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/Ahri_0.jpg',
    });
  });

  it('parses CommunityDragon champion statistics script into RoleId lists sorted by play rate', () => {
    const sampleScript = `(()=>{O.exports=JSON.parse('{"MIDDLE":{"103":0.05,"99":0.02},"TOP":{"266":0.03},"SUPPORT":{"99":0.04},"BOTTOM":{"222":0.06},"JUNGLE":{"64":0.07}}')})()`;
    const roleMap = parseChampionRolesScript(sampleScript);

    expect(roleMap['103']).toEqual(['MID']);
    expect(roleMap['99']).toEqual(['SUPPORT', 'MID']);
    expect(roleMap['266']).toEqual(['TOP']);
    expect(roleMap['222']).toEqual(['ADC']);
    expect(roleMap['64']).toEqual(['JUNGLE']);
  });

  it('fetches latest version, loads champions with build catalog and profile icons, and caches dataset', async () => {
    const sampleRoleScript = `(()=>{O.exports=JSON.parse('{"MIDDLE":{"103":0.05},"TOP":{"266":0.04}}')})()`;
    const sampleItems = {
      data: {
        '3031': { name: 'Ebedi Kılıç', plaintext: 'Kritik', gold: { total: 3500 } },
      },
    };
    const sampleSpells = {
      data: {
        SummonerFlash: {
          name: 'Sıçra',
          description: 'Işınlanır',
          image: { full: 'SummonerFlash.png' },
        },
      },
    };
    const sampleRunes = [
      {
        id: 8000,
        name: 'İsabet',
        icon: 'perk-images/Styles/7201_Precision.png',
        slots: [
          {
            runes: [
              { id: 8010, name: 'Yenilmez', icon: 'perk-images/Styles/Precision/Conqueror/Conqueror.png' },
            ],
          },
        ],
      },
    ];
    const sampleProfileIcons = { data: { '588': { id: 588 }, '657': { id: 657 } } };

    const fetchMock = vi.fn().mockImplementation((url: string) => {
      if (url.endsWith('/api/versions.json')) {
        return Promise.resolve({ ok: true, json: async () => ['16.23.1', '16.22.1'] });
      }
      if (url.includes('/champion.json')) {
        return Promise.resolve({ ok: true, json: async () => SAMPLE_DDRAGON_PAYLOAD });
      }
      if (url.includes('rcp-fe-lol-champion-statistics.js')) {
        return Promise.resolve({ ok: true, text: async () => sampleRoleScript });
      }
      if (url.includes('/item.json')) {
        return Promise.resolve({ ok: true, json: async () => sampleItems });
      }
      if (url.includes('/summoner.json')) {
        return Promise.resolve({ ok: true, json: async () => sampleSpells });
      }
      if (url.includes('/runesReforged.json')) {
        return Promise.resolve({ ok: true, json: async () => sampleRunes });
      }
      if (url.includes('/profileicon.json')) {
        return Promise.resolve({ ok: true, json: async () => sampleProfileIcons });
      }
      return Promise.reject(new Error(`Unexpected URL: ${url}`));
    });

    const result = await fetchChampionDataset({
      locale: 'tr_TR',
      fetcher: fetchMock as unknown as typeof fetch,
    });

    expect(result.version).toBe('16.23.1');
    expect(result.locale).toBe('tr_TR');
    expect(result.fromCache).toBe(false);
    expect(result.champions.map((c) => c.id)).toEqual(['Aatrox', 'Ahri']);
    expect(result.champions[0].roles).toEqual(['TOP']);
    expect(result.champions[1].roles).toEqual(['MID']);
    expect(result.catalog.items['3031']?.name).toBe('Ebedi Kılıç');
    expect(result.catalog.spells.SummonerFlash?.name).toBe('Sıçra');
    expect(result.catalog.runes[8010]?.name).toBe('Yenilmez');
    expect(result.profileIconIds).toContain('588');
  });

  it('falls back to cached champions when network fails after an earlier successful fetch', async () => {
    const onlineFetch = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ['16.23.1'] })
      .mockResolvedValueOnce({ ok: true, json: async () => SAMPLE_DDRAGON_PAYLOAD });

    await fetchChampionDataset({
      locale: 'tr_TR',
      fetcher: onlineFetch as unknown as typeof fetch,
    });

    const offlineFetch = vi.fn().mockRejectedValue(new Error('Network down'));
    const cached = await fetchChampionDataset({
      locale: 'tr_TR',
      fetcher: offlineFetch as unknown as typeof fetch,
    });

    expect(cached.fromCache).toBe(true);
    expect(cached.version).toBe('16.23.1');
    expect(cached.champions).toHaveLength(2);
  });

  it('throws a descriptive error when network fails and cache is empty', async () => {
    const offlineFetch = vi.fn().mockRejectedValue(new Error('Network down'));

    await expect(
      fetchChampionDataset({
        locale: 'tr_TR',
        fetcher: offlineFetch as unknown as typeof fetch,
      })
    ).rejects.toThrow(/Şampiyon verileri alınamadı/);
  });
});
