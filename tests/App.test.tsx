import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App';

const MOCK_VERSIONS = ['16.23.1'];

const MOCK_CHAMPIONS_RESPONSE = {
  type: 'champion',
  format: 'standAloneComplex',
  version: '16.23.1',
  data: {
    Aatrox: {
      id: 'Aatrox',
      key: '266',
      name: 'Aatrox',
      title: 'Darkin Kılıcı',
      blurb: 'Darkin',
      info: { difficulty: 4 },
      image: { full: 'Aatrox.png' },
      tags: ['Fighter'],
    },
    Ornn: {
      id: 'Ornn',
      key: '516',
      name: 'Ornn',
      title: 'Dağların Kalbi',
      blurb: 'Freljord',
      info: { difficulty: 5 },
      image: { full: 'Ornn.png' },
      tags: ['Tank'],
    },
    LeeSin: {
      id: 'LeeSin',
      key: '64',
      name: 'Lee Sin',
      title: 'Kör Keşiş',
      blurb: 'Ionia',
      info: { difficulty: 6 },
      image: { full: 'LeeSin.png' },
      tags: ['Fighter', 'Assassin'],
    },
    Vi: {
      id: 'Vi',
      key: '254',
      name: 'Vi',
      title: 'Piltover Fedaisi',
      blurb: 'Piltover',
      info: { difficulty: 4 },
      image: { full: 'Vi.png' },
      tags: ['Fighter', 'Assassin'],
    },
    Ahri: {
      id: 'Ahri',
      key: '103',
      name: 'Ahri',
      title: 'Dokuz Kuyruklu Tilki',
      blurb: 'Tilki',
      info: { difficulty: 5 },
      image: { full: 'Ahri.png' },
      tags: ['Mage', 'Assassin'],
    },
    Lux: {
      id: 'Lux',
      key: '99',
      name: 'Lux',
      title: 'Işık Leydisi',
      blurb: 'Demacia',
      info: { difficulty: 5 },
      image: { full: 'Lux.png' },
      tags: ['Mage', 'Support'],
    },
    Jinx: {
      id: 'Jinx',
      key: '222',
      name: 'Jinx',
      title: 'Deli Fişek',
      blurb: 'Zaun',
      info: { difficulty: 6 },
      image: { full: 'Jinx.png' },
      tags: ['Marksman'],
    },
    Caitlyn: {
      id: 'Caitlyn',
      key: '51',
      name: 'Caitlyn',
      title: 'Piltover Şerifi',
      blurb: 'Piltover',
      info: { difficulty: 6 },
      image: { full: 'Caitlyn.png' },
      tags: ['Marksman'],
    },
    Thresh: {
      id: 'Thresh',
      key: '412',
      name: 'Thresh',
      title: 'Zincirli Gardiyan',
      blurb: 'Gölge Adalar',
      info: { difficulty: 7 },
      image: { full: 'Thresh.png' },
      tags: ['Support'],
    },
    Braum: {
      id: 'Braum',
      key: '201',
      name: 'Braum',
      title: 'Freljord Yüreği',
      blurb: 'Freljord',
      info: { difficulty: 3 },
      image: { full: 'Braum.png' },
      tags: ['Support', 'Tank'],
    },
  },
};

const EXPECTED_BY_ROLE: Record<string, string[]> = {
  TOP: ['Aatrox', 'Ornn'],
  JUNGLE: ['LeeSin', 'Vi'],
  MID: ['Ahri', 'Lux'],
  ADC: ['Jinx', 'Caitlyn'],
  SUPPORT: ['Thresh', 'Braum', 'Lux'],
};

function installFetchMock() {
  return vi.fn().mockImplementation((url: string) => {
    if (url.endsWith('/api/versions.json')) {
      return Promise.resolve({
        ok: true,
        json: async () => MOCK_VERSIONS,
      });
    }
    if (url.includes('/champion.json')) {
      return Promise.resolve({
        ok: true,
        json: async () => MOCK_CHAMPIONS_RESPONSE,
      });
    }
    if (url.includes('rcp-fe-lol-champion-statistics.js')) {
      return Promise.resolve({
        ok: true,
        text: async () =>
          `(()=>{O.exports=JSON.parse('{"TOP":{"266":0.03,"516":0.02},"JUNGLE":{"64":0.06,"254":0.03},"MIDDLE":{"103":0.05,"99":0.02},"BOTTOM":{"222":0.05,"51":0.06},"SUPPORT":{"412":0.07,"201":0.02,"99":0.03}}')})()`,
      });
    }
    if (url.includes('/item.json')) {
      return Promise.resolve({
        ok: true,
        json: async () => ({
          data: {
            '1054': { name: "Doran'ın Kalkanı", plaintext: '', gold: { total: 450 } },
            '1055': { name: "Doran'ın Kılıcı", plaintext: '', gold: { total: 450 } },
            '1056': { name: "Doran'ın Yüzüğü", plaintext: '', gold: { total: 400 } },
            '1101': { name: 'Alazpençe Yavrusu', plaintext: '', gold: { total: 450 } },
            '3865': { name: 'Dünya Atlası', plaintext: '', gold: { total: 400 } },
            '3006': { name: 'Savaşçı Çizmeleri', plaintext: '', gold: { total: 1100 } },
            '3020': { name: 'Sihirbaz Pabuçları', plaintext: '', gold: { total: 1100 } },
            '3047': { name: 'Çelik Kaplamalı Çizme', plaintext: '', gold: { total: 1200 } },
            '3158': { name: 'Ionia Çizmeleri', plaintext: '', gold: { total: 900 } },
            '3031': { name: 'Ebedi Kılıç', plaintext: '', gold: { total: 3500 } },
            '3089': { name: "Rabadon'un Şapkası", plaintext: '', gold: { total: 3500 } },
            '3078': { name: 'Üçlü Kuvvet', plaintext: '', gold: { total: 3333 } },
            '3190': { name: "Demir Solari'nin Broşu", plaintext: '', gold: { total: 2200 } },
            '6610': { name: 'Yarık Gökyüzü', plaintext: '', gold: { total: 3100 } },
          },
        }),
      });
    }
    if (url.includes('/summoner.json')) {
      return Promise.resolve({
        ok: true,
        json: async () => ({
          data: {
            SummonerFlash: { name: 'Sıçra', description: '', image: { full: 'SummonerFlash.png' } },
            SummonerTeleport: { name: 'Işınlan', description: '', image: { full: 'SummonerTeleport.png' } },
            SummonerSmite: { name: 'Çarp', description: '', image: { full: 'SummonerSmite.png' } },
            SummonerDot: { name: 'Tutuştur', description: '', image: { full: 'SummonerDot.png' } },
            SummonerBarrier: { name: 'Bariyer', description: '', image: { full: 'SummonerBarrier.png' } },
            SummonerExhaust: { name: 'Bitkinlik', description: '', image: { full: 'SummonerExhaust.png' } },
          },
        }),
      });
    }
    if (url.includes('/runesReforged.json')) {
      return Promise.resolve({
        ok: true,
        json: async () => [
          {
            id: 8000,
            name: 'İsabet',
            icon: 'perk-images/Styles/7201_Precision.png',
            slots: [
              {
                runes: [
                  { id: 8010, name: 'Yenilmez', icon: 'perk-images/Styles/Precision/Conqueror/Conqueror.png' },
                  { id: 8008, name: 'Ölümcül Tempo', icon: 'perk-images/Styles/Precision/LethalTempo/LethalTempoTemp.png' },
                ],
              },
            ],
          },
          {
            id: 8200,
            name: 'Büyücülük',
            icon: 'perk-images/Styles/7202_Sorcery.png',
            slots: [
              {
                runes: [
                  { id: 8214, name: "Aery'yi Çağır", icon: 'perk-images/Styles/Sorcery/SummonAery/SummonAery.png' },
                  { id: 8229, name: 'Sihirli Yıldız', icon: 'perk-images/Styles/Sorcery/ArcaneComet/ArcaneComet.png' },
                ],
              },
            ],
          },
          {
            id: 8400,
            name: 'Azim',
            icon: 'perk-images/Styles/7204_Resolve.png',
            slots: [
              {
                runes: [
                  { id: 8439, name: 'Artçı Şok', icon: 'perk-images/Styles/Resolve/VeteranAftershock/VeteranAftershock.png' },
                ],
              },
            ],
          },
        ],
      });
    }
    if (url.includes('/profileicon.json')) {
      return Promise.resolve({
        ok: true,
        json: async () => ({ data: { '29': { id: 29 }, '588': { id: 588 }, '657': { id: 657 } } }),
      });
    }
    return Promise.reject(new Error(`Unexpected fetch URL: ${url}`));
  });
}

describe('App integration', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    vi.stubGlobal('fetch', installFetchMock());
  });

  it('loads champions from Data Dragon, displays all champion images, and rolls 5 role-matched unique players by default', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByText(/Yama 16\.23\.1/i)).toBeInTheDocument();
    expect(screen.getByText(/10 \/ 10 Aktif/i)).toBeInTheDocument();

    // Gallery shows all 10 champions with images
    const champGrid = screen.getByRole('group', { name: /Şampiyon Kartları/i });
    expect(within(champGrid).getAllByRole('button')).toHaveLength(10);
    expect(within(champGrid).getAllByRole('img')).toHaveLength(10);

    // Role-matched mode is enabled by default
    expect(screen.getByLabelText(/Role Uygun Şampiyon/i)).toBeChecked();

    await user.click(screen.getByRole('button', { name: /5 Oyuncuyu Rastgele Seç/i }));

    const playerCards = screen.getAllByTestId(/player-card-/);
    expect(playerCards).toHaveLength(5);

    const assignedRoles = playerCards.map((card) => card.getAttribute('data-role')!);
    const assignedChamps = playerCards.map((card) => card.getAttribute('data-champion-id')!);

    expect(new Set(assignedRoles).size).toBe(5);
    expect(new Set(assignedChamps).size).toBe(5);

    for (const card of playerCards) {
      const role = card.getAttribute('data-role')!;
      const champ = card.getAttribute('data-champion-id')!;
      expect(EXPECTED_BY_ROLE[role]).toContain(champ);
    }
  });

  it('allows locking a champion and rerolling teammates without changing the locked champion', async () => {
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText(/Yama 16\.23\.1/i);
    await user.click(screen.getByRole('button', { name: /5 Oyuncuyu Rastgele Seç/i }));

    const firstCard = screen.getByTestId('player-card-0');
    const lockedChampId = firstCard.getAttribute('data-champion-id');
    expect(lockedChampId).toBeTruthy();

    await user.click(within(firstCard).getByRole('button', { name: /Şampiyonu Kilitle/i }));
    await user.click(screen.getByRole('button', { name: /5 Oyuncuyu Rastgele Seç/i }));

    expect(screen.getByTestId('player-card-0').getAttribute('data-champion-id')).toBe(lockedChampId);
  });

  it('shows role-specific warning when all champions for a role are banned in role-matched mode', async () => {
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText(/Yama 16\.23\.1/i);
    const champGrid = screen.getByRole('group', { name: /Şampiyon Kartları/i });

    // Ban both TOP champions (Aatrox & Ornn) -> TOP has 0 champions left
    await user.click(within(champGrid).getByRole('button', { name: /Aatrox/i }));
    await user.click(within(champGrid).getByRole('button', { name: /Ornn/i }));

    expect(screen.getByText(/8 \/ 10 Aktif/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /5 Oyuncuyu Rastgele Seç/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/Üst Koridor/i);
  });

  it('copies formatted team assignment to clipboard when Discord button is clicked', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    render(<App />);
    await screen.findByText(/Yama 16\.23\.1/i);
    await user.clear(screen.getByLabelText('Oyuncu 1 adı'));
    await user.type(screen.getByLabelText('Oyuncu 1 adı'), 'KapsamlıCan');
    await user.click(screen.getByRole('button', { name: /5 Oyuncuyu Rastgele Seç/i }));
    await user.click(screen.getByRole('button', { name: /Discord'a Kopyala/i }));

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledTimes(1);
    });
    expect(writeText.mock.calls[0][0]).toContain('Yama 16.23.1');
    expect(writeText.mock.calls[0][0]).toContain('KapsamlıCan');
  });

  it('rerolls a single player champion within their assigned role without duplicating teammates', async () => {
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText(/Yama 16\.23\.1/i);
    await user.click(screen.getByRole('button', { name: /5 Oyuncuyu Rastgele Seç/i }));

    const card = screen.getByTestId('player-card-1');
    const roleBefore = card.getAttribute('data-role')!;
    const champBefore = card.getAttribute('data-champion-id')!;

    await user.click(within(card).getByRole('button', { name: /Şampiyon Yenile/i }));

    const updatedCard = screen.getByTestId('player-card-1');
    const champAfter = updatedCard.getAttribute('data-champion-id')!;
    expect(updatedCard.getAttribute('data-role')).toBe(roleBefore);
    expect(champAfter).not.toBe(champBefore);
    expect(EXPECTED_BY_ROLE[roleBefore]).toContain(champAfter);

    const allChamps = screen
      .getAllByTestId(/player-card-/)
      .map((el) => el.getAttribute('data-champion-id'));
    expect(new Set(allChamps).size).toBe(5);
  });

  it('shows recommended build preview on cards and opens detailed Build modal', async () => {
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText(/Yama 16\.23\.1/i);
    await user.click(screen.getByRole('button', { name: /5 Oyuncuyu Rastgele Seç/i }));

    const firstCard = screen.getByTestId('player-card-0');
    const buildBtn = within(firstCard).getByRole('button', { name: /Önerilen Build/i });
    await user.click(buildBtn);

    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent(/Önerilen Build/i);
    expect(dialog).toHaveTextContent(/Başlangıç|Çizme|Ana Eşyalar/i);
  });

  it('records rolled champions and roles into picture profiles and allows creating a new profile', async () => {
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText(/Yama 16\.23\.1/i);
    await user.click(screen.getByRole('button', { name: /5 Oyuncuyu Rastgele Seç/i }));

    const firstCard = screen.getByTestId('player-card-0');
    const rolledChamp = firstCard.getAttribute('data-champion-id')!;

    await user.click(screen.getByRole('button', { name: /Profiller/i }));

    const profileDialog = await screen.findByRole('dialog');
    expect(profileDialog).toHaveTextContent(/1 Çekiliş/i);
    expect(profileDialog).toHaveTextContent(new RegExp(rolledChamp, 'i'));

    await user.type(within(profileDialog).getByLabelText(/Yeni profil adı/i), 'TestOyuncu');
    await user.click(within(profileDialog).getByRole('button', { name: /Profil Ekle/i }));

    expect(profileDialog).toHaveTextContent('TestOyuncu');
  });
});
