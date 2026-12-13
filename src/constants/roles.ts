import type { ChampionTag, RoleId, RoleMeta } from '../types/lol';

export const ROLES: readonly RoleMeta[] = [
  {
    id: 'TOP',
    label: 'Üst Koridor',
    shortLabel: 'Top',
    accentColor: '#e87a54',
  },
  {
    id: 'JUNGLE',
    label: 'Orman',
    shortLabel: 'Jungle',
    accentColor: '#3ec77a',
  },
  {
    id: 'MID',
    label: 'Orta Koridor',
    shortLabel: 'Mid',
    accentColor: '#56b4ff',
  },
  {
    id: 'ADC',
    label: 'Nişancı',
    shortLabel: 'ADC',
    accentColor: '#f5b942',
  },
  {
    id: 'SUPPORT',
    label: 'Destek',
    shortLabel: 'Support',
    accentColor: '#0ac8b9',
  },
] as const;

export const ROLE_BY_ID: Record<RoleId, RoleMeta> = {
  TOP: ROLES[0],
  JUNGLE: ROLES[1],
  MID: ROLES[2],
  ADC: ROLES[3],
  SUPPORT: ROLES[4],
};

export const ALL_ROLE_IDS: readonly RoleId[] = ['TOP', 'JUNGLE', 'MID', 'ADC', 'SUPPORT'];

export const TAG_LABELS_TR: Record<ChampionTag, string> = {
  Fighter: 'Dövüşçü',
  Tank: 'Tank',
  Mage: 'Büyücü',
  Assassin: 'Suikastçı',
  Marksman: 'Nişancı',
  Support: 'Destek',
};

export const ALL_CHAMPION_TAGS: readonly ChampionTag[] = [
  'Fighter',
  'Tank',
  'Mage',
  'Assassin',
  'Marksman',
  'Support',
];
