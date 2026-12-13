import { describe, expect, it } from 'vitest';
import { buildChampionRecommendation } from '../src/core/builds';
import type { BuildCatalog, Champion, ChampionTag, RoleId } from '../src/types/lol';

function makeChamp(
  id: string,
  tags: ChampionTag[],
  roles: RoleId[],
  partype = 'Mana'
): Champion {
  return {
    id,
    key: id,
    name: id,
    title: `${id} Unvanı`,
    blurb: '',
    tags,
    roles,
    partype,
    difficulty: 5,
    iconUrl: `https://example.com/${id}.png`,
    loadingUrl: `https://example.com/${id}_0.jpg`,
    splashUrl: `https://example.com/${id}_splash.jpg`,
  };
}

function makeTestCatalog(): BuildCatalog {
  const itemIds = [
    '1054', '1055', '1056', '1101', '1102', '1103', '3865', '3869', '3870', '3871',
    '3006', '3009', '3020', '3047', '3111', '3158',
    '3031', '3032', '3036', '3046', '3072', '3085', '3094',
    '3153', '6672', '3124', '3091',
    '3078', '6610', '6692', '6333', '3071', '3053', '6631', '3748', '3161',
    '3084', '3068', '3075', '2504', '3143', '6665', '3110', '3190', '3109', '3050',
    '6655', '4645', '3089', '3157', '3135', '6653', '3116', '3118', '4633', '3115', '3100', '3152',
    '3142', '6698', '6694', '3814', '6692', '6697', '6676', '3004',
    '6617', '3504', '6616', '3107', '2065', '6620', '3222',
  ];
  const items: BuildCatalog['items'] = {};
  for (const id of itemIds) {
    items[id] = {
      id,
      name: `Item ${id}`,
      plaintext: `Desc ${id}`,
      goldTotal: 2800,
      iconUrl: `https://example.com/item/${id}.png`,
    };
  }

  const spells: BuildCatalog['spells'] = {
    SummonerFlash: { id: 'SummonerFlash', name: 'Sıçra', description: '', iconUrl: 'flash.png' },
    SummonerTeleport: { id: 'SummonerTeleport', name: 'Işınlan', description: '', iconUrl: 'tp.png' },
    SummonerSmite: { id: 'SummonerSmite', name: 'Çarp', description: '', iconUrl: 'smite.png' },
    SummonerDot: { id: 'SummonerDot', name: 'Tutuştur', description: '', iconUrl: 'ignite.png' },
    SummonerHeal: { id: 'SummonerHeal', name: 'Şifa', description: '', iconUrl: 'heal.png' },
    SummonerBarrier: { id: 'SummonerBarrier', name: 'Bariyer', description: '', iconUrl: 'barrier.png' },
    SummonerExhaust: { id: 'SummonerExhaust', name: 'Bitkinlik', description: '', iconUrl: 'exhaust.png' },
    SummonerHaste: { id: 'SummonerHaste', name: 'Hayalet', description: '', iconUrl: 'ghost.png' },
  };

  const runes: BuildCatalog['runes'] = {
    8010: { id: 8010, name: 'Yenilmez', treeId: 8000, treeName: 'İsabet', treeIconUrl: 'p.png', iconUrl: 'conq.png' },
    8008: { id: 8008, name: 'Ölümcül Tempo', treeId: 8000, treeName: 'İsabet', treeIconUrl: 'p.png', iconUrl: 'lt.png' },
    8005: { id: 8005, name: 'Saldırıya Devam', treeId: 8000, treeName: 'İsabet', treeIconUrl: 'p.png', iconUrl: 'pta.png' },
    8021: { id: 8021, name: 'Ayağı Çabuk', treeId: 8000, treeName: 'İsabet', treeIconUrl: 'p.png', iconUrl: 'ff.png' },
    8112: { id: 8112, name: 'Elektrik Ver', treeId: 8100, treeName: 'Hâkimiyet', treeIconUrl: 'd.png', iconUrl: 'elec.png' },
    8128: { id: 8128, name: 'Kara Hasat', treeId: 8100, treeName: 'Hâkimiyet', treeIconUrl: 'd.png', iconUrl: 'dh.png' },
    8214: { id: 8214, name: "Aery'yi Çağır", treeId: 8200, treeName: 'Büyücülük', treeIconUrl: 's.png', iconUrl: 'aery.png' },
    8229: { id: 8229, name: 'Sihirli Yıldız', treeId: 8200, treeName: 'Büyücülük', treeIconUrl: 's.png', iconUrl: 'comet.png' },
    8437: { id: 8437, name: 'Hortlağın Pençesi', treeId: 8400, treeName: 'Azim', treeIconUrl: 'r.png', iconUrl: 'grasp.png' },
    8439: { id: 8439, name: 'Artçı Şok', treeId: 8400, treeName: 'Azim', treeIconUrl: 'r.png', iconUrl: 'aftershock.png' },
    8465: { id: 8465, name: 'Muhafız', treeId: 8400, treeName: 'Azim', treeIconUrl: 'r.png', iconUrl: 'guardian.png' },
  };

  const treeIcons: BuildCatalog['treeIcons'] = {
    8000: { name: 'İsabet', iconUrl: 'p.png' },
    8100: { name: 'Hâkimiyet', iconUrl: 'd.png' },
    8200: { name: 'Büyücülük', iconUrl: 's.png' },
    8300: { name: 'İlham', iconUrl: 'i.png' },
    8400: { name: 'Azim', iconUrl: 'r.png' },
  };

  return { items, spells, runes, treeIcons };
}

describe('recommended builds engine', () => {
  const catalog = makeTestCatalog();

  it('builds crit ADC setup with Berserker Greaves, Infinity Edge and Barrier/Heal for Jinx', () => {
    const jinx = makeChamp('Jinx', ['Marksman'], ['ADC']);
    const build = buildChampionRecommendation(jinx, 'ADC', catalog);

    expect(build.starter.map((i) => i.id)).toContain('1055');
    expect(build.boots?.id).toBe('3006');
    expect(build.coreItems.map((i) => i.id)).toContain('3031');
    expect(build.coreItems.length).toBeGreaterThanOrEqual(4);
    expect(build.keystone?.id).toBe(8008);
    expect(build.spells.map((s) => s.id)).toContain('SummonerFlash');
    expect(build.spells.map((s) => s.id)).not.toContain('SummonerSmite');
  });

  it('builds jungle pet and Smite for junglers like Lee Sin', () => {
    const lee = makeChamp('LeeSin', ['Fighter', 'Assassin'], ['JUNGLE'], 'Enerji');
    const build = buildChampionRecommendation(lee, 'JUNGLE', catalog);

    expect(build.spells.map((s) => s.id)).toEqual(['SummonerFlash', 'SummonerSmite']);
    expect(build.starter[0]?.id).toMatch(/^110[123]$/);
    expect(build.keystone?.id).toBe(8010);
  });

  it('adapts Lux build between Mid (AP Burst) and Support (Atlas + Support items)', () => {
    const lux = makeChamp('Lux', ['Mage', 'Support'], ['SUPPORT', 'MID']);
    const midBuild = buildChampionRecommendation(lux, 'MID', catalog);
    const supBuild = buildChampionRecommendation(lux, 'SUPPORT', catalog);

    expect(midBuild.starter.map((i) => i.id)).toContain('1056');
    expect(midBuild.coreItems.map((i) => i.id)).toContain('3089');

    expect(supBuild.starter.map((i) => i.id)).toContain('3865');
    expect(supBuild.spells.map((s) => s.id)).toContain('SummonerFlash');
  });

  it('builds AP bruiser items for AP fighters like Mordekaiser instead of AD items', () => {
    const morde = makeChamp('Mordekaiser', ['Fighter', 'Mage'], ['TOP'], 'Kalkan');
    const build = buildChampionRecommendation(morde, 'TOP', catalog);

    expect(build.coreItems.map((i) => i.id)).toContain('4633'); // Vadiyaran (Riftmaker)
    expect(build.coreItems.map((i) => i.id)).toContain('3116'); // Rylai
    expect(build.spells.map((s) => s.id)).toContain('SummonerTeleport');
  });

  it('builds tank support setup for Thresh with Aftershock and Locket', () => {
    const thresh = makeChamp('Thresh', ['Support', 'Tank'], ['SUPPORT']);
    const build = buildChampionRecommendation(thresh, 'SUPPORT', catalog);

    expect(build.keystone?.id).toBe(8439);
    expect(build.coreItems.map((i) => i.id)).toContain('3190');
    expect(build.starter.map((i) => i.id)).toContain('3865');
  });
});
