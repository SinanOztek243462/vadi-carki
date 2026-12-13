import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Dices,
  Globe,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Unlock,
  Users,
} from 'lucide-react';
import { BuildModal } from './components/BuildModal';
import { ChampionGallery } from './components/ChampionGallery';
import { HistoryBar } from './components/HistoryBar';
import { PlayerCard } from './components/PlayerCard';
import { ProfileDialog } from './components/ProfileDialog';
import { ALL_CHAMPION_TAGS, TAG_LABELS_TR } from './constants/roles';
import { buildChampionRecommendation } from './core/builds';
import {
  assignPlayerRole,
  createInitialPlayers,
  formatTeamForDiscord,
  getEligibleChampions,
  randomizeTeam,
  rerollPlayerChampion,
} from './core/randomizer';
import { createEmptyCatalog, fetchChampionDataset } from './services/ddragon';
import {
  clearProfileRecords,
  createProfile,
  deleteProfile,
  loadProfiles,
  recordRollForProfile,
  resolveAvatarUrl,
  saveProfiles,
  updateProfile,
} from './services/profiles';
import type {
  BuildCatalog,
  Champion,
  ChampionTag,
  LocaleCode,
  PlayerProfile,
  PlayerSlot,
  ProfileAvatar,
  RecommendedBuild,
  RoleId,
  RollHistoryEntry,
} from './types/lol';

const STORAGE_SLOTS_META_KEY = 'lol-random:slots-meta';
const STORAGE_EXCLUDED_KEY = 'lol-random:excluded-ids';

interface StoredSlotMeta {
  profileId: string;
  playerName: string;
}

function loadStoredSlotsMeta(): StoredSlotMeta[] | null {
  try {
    const raw = localStorage.getItem(STORAGE_SLOTS_META_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length === 5) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function loadStoredExcluded(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_EXCLUDED_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((x) => typeof x === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

export default function App() {
  const [locale, setLocale] = useState<LocaleCode>('tr_TR');
  const [champions, setChampions] = useState<Champion[]>([]);
  const [catalog, setCatalog] = useState<BuildCatalog>(() => createEmptyCatalog());
  const [profileIconIds, setProfileIconIds] = useState<string[]>([
    '29', '588', '657', '1', '10',
  ]);
  const [patchVersion, setPatchVersion] = useState<string>('');
  const [fromCache, setFromCache] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [profiles, setProfiles] = useState<PlayerProfile[]>(() => loadProfiles());

  const [slots, setSlots] = useState<PlayerSlot[]>(() => {
    const initial = createInitialPlayers();
    const loadedProfiles = loadProfiles();
    const savedMeta = loadStoredSlotsMeta();

    return initial.map((slot, idx) => {
      const saved = savedMeta?.[idx];
      const matchedProfile =
        (saved && loadedProfiles.find((p) => p.id === saved.profileId)) ??
        loadedProfiles[idx] ??
        loadedProfiles[0];

      return {
        ...slot,
        profileId: matchedProfile.id,
        playerName:
          saved && typeof saved.playerName === 'string' && saved.playerName.trim()
            ? saved.playerName
            : matchedProfile.name,
      };
    });
  });

  const [uniqueRoles, setUniqueRoles] = useState(true);
  const [uniqueChampions, setUniqueChampions] = useState(true);
  const [roleMatched, setRoleMatched] = useState(true);
  const [excludedChampionIds, setExcludedChampionIds] = useState<Set<string>>(loadStoredExcluded);
  const [allowedTags, setAllowedTags] = useState<Set<ChampionTag>>(new Set());

  const [rollError, setRollError] = useState<string | null>(null);
  const [rollPulseId, setRollPulseId] = useState(0);
  const [isRolling, setIsRolling] = useState(false);
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState<RollHistoryEntry[]>([]);

  const [activeBuildSlotIdx, setActiveBuildSlotIdx] = useState<number | null>(null);
  const [profileDialogTargetId, setProfileDialogTargetId] = useState<string | null>(null);

  const loadData = useCallback(async (targetLocale: LocaleCode) => {
    setLoading(true);
    setLoadError(null);
    try {
      const dataset = await fetchChampionDataset({ locale: targetLocale });
      setChampions(dataset.champions);
      setCatalog(dataset.catalog);
      if (dataset.profileIconIds.length > 0) {
        setProfileIconIds(dataset.profileIconIds);
      }
      setPatchVersion(dataset.version);
      setFromCache(dataset.fromCache);

      const byId = new Map(dataset.champions.map((c) => [c.id, c]));
      setSlots((prev) =>
        prev.map((slot) =>
          slot.champion && byId.has(slot.champion.id)
            ? { ...slot, champion: byId.get(slot.champion.id)! }
            : slot
        )
      );
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Şampiyonlar yüklenemedi.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData(locale);
  }, [locale, loadData]);

  useEffect(() => {
    saveProfiles(profiles);
  }, [profiles]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_SLOTS_META_KEY,
        JSON.stringify(slots.map((s) => ({ profileId: s.profileId, playerName: s.playerName })))
      );
    } catch {
      // Ignore storage errors
    }
  }, [slots]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_EXCLUDED_KEY,
        JSON.stringify(Array.from(excludedChampionIds))
      );
    } catch {
      // Ignore storage errors
    }
  }, [excludedChampionIds]);

  const randomizeOptions = useMemo(
    () => ({
      uniqueRoles,
      uniqueChampions,
      roleMatched,
      excludedChampionIds,
      allowedTags: allowedTags.size > 0 ? allowedTags : undefined,
    }),
    [uniqueRoles, uniqueChampions, roleMatched, excludedChampionIds, allowedTags]
  );

  const eligibleCount = useMemo(
    () => getEligibleChampions(champions, randomizeOptions).length,
    [champions, randomizeOptions]
  );

  const assignedChampionIds = useMemo(() => {
    const ids = new Set<string>();
    for (const slot of slots) {
      if (slot.champion) ids.add(slot.champion.id);
    }
    return ids;
  }, [slots]);

  const recommendedBuildsBySlot = useMemo<Array<RecommendedBuild | null>>(() => {
    return slots.map((slot) => {
      if (!slot.champion) return null;
      const effectiveRole: RoleId = slot.role ?? slot.champion.roles[0] ?? 'MID';
      return buildChampionRecommendation(slot.champion, effectiveRole, catalog);
    });
  }, [slots, catalog]);

  const totalRecordedRolls = useMemo(
    () => profiles.reduce((acc, p) => acc + p.records.length, 0),
    [profiles]
  );

  const hasAnyAssignment = useMemo(
    () => slots.some((s) => s.role !== null && s.champion !== null),
    [slots]
  );

  const hasAnyLock = useMemo(
    () => slots.some((s) => s.roleLocked || s.championLocked),
    [slots]
  );

  const triggerPulse = () => {
    setRollPulseId((id) => id + 1);
    setIsRolling(true);
    window.setTimeout(() => setIsRolling(false), 380);
  };

  const pushHistory = (assignedSlots: PlayerSlot[]) => {
    const complete = assignedSlots.every((s) => s.role !== null && s.champion !== null);
    if (!complete) return;

    const entry: RollHistoryEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: Date.now(),
      assignments: assignedSlots.map((s) => ({
        slotIndex: s.slotIndex,
        profileId: s.profileId,
        playerName: s.playerName,
        role: s.role!,
        champion: s.champion!,
      })),
    };
    setHistory((prev) => [entry, ...prev].slice(0, 6));
  };

  const recordSlotsToProfiles = (assignedSlots: PlayerSlot[], targetSlotIdx?: number) => {
    setProfiles((prev) => {
      let next = prev;
      for (const slot of assignedSlots) {
        if (targetSlotIdx !== undefined && slot.slotIndex !== targetSlotIdx) continue;
        if (!slot.role || !slot.champion) continue;
        next = recordRollForProfile(next, slot.profileId, {
          role: slot.role,
          championId: slot.champion.id,
          championName: slot.champion.name,
          championIconUrl: slot.champion.iconUrl,
          patchVersion: patchVersion || 'Güncel',
        });
      }
      return next;
    });
  };

  const handleRandomizeAll = () => {
    setRollError(null);
    try {
      const nextSlots = randomizeTeam(slots, champions, randomizeOptions);
      setSlots(nextSlots);
      pushHistory(nextSlots);
      recordSlotsToProfiles(nextSlots);
      triggerPulse();
    } catch (err) {
      setRollError(err instanceof Error ? err.message : 'Seçim yapılamadı.');
    }
  };

  const handleRerollSingleChampion = (slotIndex: number) => {
    setRollError(null);
    try {
      const nextSlots = rerollPlayerChampion(slots, slotIndex, champions, randomizeOptions);
      setSlots(nextSlots);
      pushHistory(nextSlots);
      recordSlotsToProfiles(nextSlots, slotIndex);
      triggerPulse();
    } catch (err) {
      setRollError(err instanceof Error ? err.message : 'Şampiyon yenilenemedi.');
    }
  };

  const handlePlayerNameChange = (slotIndex: number, name: string) => {
    const targetProfileId = slots[slotIndex]?.profileId;
    setSlots((prev) =>
      prev.map((s, idx) => (idx === slotIndex ? { ...s, playerName: name } : s))
    );
    if (targetProfileId && name.trim()) {
      setProfiles((prev) => updateProfile(prev, targetProfileId, { name }));
    }
  };

  const handleSelectProfileForSlot = (slotIndex: number, profileId: string) => {
    const found = profiles.find((p) => p.id === profileId);
    if (!found) return;
    setSlots((prev) =>
      prev.map((s, idx) =>
        idx === slotIndex ? { ...s, profileId: found.id, playerName: found.name } : s
      )
    );
  };

  const handleCreateProfile = (name: string, avatar: ProfileAvatar): PlayerProfile => {
    const created = createProfile(name, avatar);
    setProfiles((prev) => [...prev, created]);
    return created;
  };

  const handleUpdateProfile = (
    profileId: string,
    patch: Partial<Pick<PlayerProfile, 'name' | 'avatar'>>
  ) => {
    setProfiles((prev) => updateProfile(prev, profileId, patch));
    if (patch.name !== undefined) {
      setSlots((prev) =>
        prev.map((s) => (s.profileId === profileId ? { ...s, playerName: patch.name! } : s))
      );
    }
  };

  const handleClearProfileRecords = (profileId: string) => {
    setProfiles((prev) => clearProfileRecords(prev, profileId));
  };

  const handleDeleteProfile = (profileId: string) => {
    setProfiles((prev) => {
      const next = deleteProfile(prev, profileId);
      const fallback = next[0];
      if (fallback) {
        setSlots((currSlots) =>
          currSlots.map((s) =>
            s.profileId === profileId
              ? { ...s, profileId: fallback.id, playerName: fallback.name }
              : s
          )
        );
      }
      return next;
    });
  };

  const handleRoleChange = (slotIndex: number, role: RoleId) => {
    setSlots((prev) => assignPlayerRole(prev, slotIndex, role, uniqueRoles));
  };

  const handleToggleRoleLock = (slotIndex: number) => {
    setSlots((prev) =>
      prev.map((s, idx) => (idx === slotIndex ? { ...s, roleLocked: !s.roleLocked } : s))
    );
  };

  const handleToggleChampionLock = (slotIndex: number) => {
    setSlots((prev) =>
      prev.map((s, idx) =>
        idx === slotIndex ? { ...s, championLocked: !s.championLocked } : s
      )
    );
  };

  const handleUnlockAll = () => {
    setSlots((prev) => prev.map((s) => ({ ...s, roleLocked: false, championLocked: false })));
  };

  const handleResetAssignments = () => {
    setRollError(null);
    setSlots((prev) =>
      prev.map((s) => ({
        ...s,
        role: null,
        champion: null,
        roleLocked: false,
        championLocked: false,
      }))
    );
  };

  const handleToggleExclude = (championId: string) => {
    setRollError(null);
    setExcludedChampionIds((prev) => {
      const next = new Set(prev);
      if (next.has(championId)) {
        next.delete(championId);
      } else {
        next.add(championId);
      }
      return next;
    });
  };

  const handleTogglePoolTag = (tag: ChampionTag) => {
    setRollError(null);
    setAllowedTags((prev) => {
      const next = new Set(prev);
      if (next.has(tag)) {
        next.delete(tag);
      } else {
        next.add(tag);
      }
      return next;
    });
  };

  const handleRestoreHistory = (entry: RollHistoryEntry) => {
    setRollError(null);
    setSlots((prev) =>
      prev.map((slot, idx) => {
        const item = entry.assignments[idx];
        if (!item) return slot;
        return {
          ...slot,
          role: item.role,
          champion: item.champion,
        };
      })
    );
    triggerPulse();
  };

  const handleCopyDiscord = async () => {
    if (!hasAnyAssignment) return;
    const text = formatTeamForDiscord(slots, patchVersion || 'Güncel');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setRollError('Panoya kopyalama tarayıcı tarafından engellendi.');
    }
  };

  const activeBuildSlot = activeBuildSlotIdx !== null ? slots[activeBuildSlotIdx] : null;
  const activeBuildData =
    activeBuildSlotIdx !== null ? recommendedBuildsBySlot[activeBuildSlotIdx] : null;

  return (
    <div className="app-shell">
      <div className="ambient-glow ambient-glow-left" aria-hidden="true" />
      <div className="ambient-glow ambient-glow-right" aria-hidden="true" />

      <header className="top-bar">
        <div className="brand-block">
          <div className="brand-emblem" aria-hidden="true">
            <Sparkles size={20} />
          </div>
          <div>
            <h1 className="brand-title">VADİ ÇARKI</h1>
            <p className="brand-subtitle">
              5 Oyuncu Rastgele Rol, Şampiyon, Önerilen Build & Resimli Profil Kayıtları
            </p>
          </div>
        </div>

        <div className="header-badges">
          <button
            type="button"
            className="profiles-header-btn"
            onClick={() => setProfileDialogTargetId(slots[0]?.profileId ?? profiles[0]?.id ?? '')}
          >
            <Users size={15} />
            <span>Profiller</span>
            <span className="profiles-count-chip">{totalRecordedRolls}</span>
          </button>

          {patchVersion && (
            <span className="status-pill patch-pill">
              Yama {patchVersion} • {champions.length} Şampiyon
              {fromCache ? ' (Önbellek)' : ''}
            </span>
          )}
          <button
            type="button"
            className="locale-btn"
            onClick={() => setLocale((prev) => (prev === 'tr_TR' ? 'en_US' : 'tr_TR'))}
            title="Şampiyon dilini değiştir (Türkçe / English)"
          >
            <Globe size={14} />
            <span>{locale === 'tr_TR' ? 'TR' : 'EN'}</span>
          </button>
        </div>
      </header>

      <main className="main-content">
        <section className="command-deck" aria-label="Takım Seçim Kontrolleri">
          <div className="deck-primary-row">
            <button
              type="button"
              className="primary-roll-btn"
              onClick={handleRandomizeAll}
              disabled={loading || champions.length === 0}
            >
              <Dices size={20} />
              <span>5 Oyuncuyu Rastgele Seç</span>
            </button>

            <div className="deck-secondary-actions">
              <button
                type="button"
                className="secondary-btn"
                onClick={handleCopyDiscord}
                disabled={!hasAnyAssignment}
              >
                {copied ? <Check size={16} /> : <Copy size={16} />}
                <span>{copied ? 'Kopyalandı!' : "Discord'a Kopyala"}</span>
              </button>

              {hasAnyLock && (
                <button type="button" className="secondary-btn" onClick={handleUnlockAll}>
                  <Unlock size={16} />
                  <span>Kilitleri Aç</span>
                </button>
              )}

              {hasAnyAssignment && (
                <button type="button" className="secondary-btn" onClick={handleResetAssignments}>
                  <RotateCcw size={16} />
                  <span>Temizle</span>
                </button>
              )}
            </div>
          </div>

          <div className="deck-rules-row">
            <div className="rule-switches">
              <label className={`toggle-pill ${roleMatched ? 'toggle-pill-accent' : ''}`}>
                <input
                  type="checkbox"
                  checked={roleMatched}
                  onChange={(e) => setRoleMatched(e.target.checked)}
                />
                <span>Role Uygun Şampiyon (Meta Havuz)</span>
              </label>

              <label className="toggle-pill">
                <input
                  type="checkbox"
                  checked={uniqueRoles}
                  onChange={(e) => setUniqueRoles(e.target.checked)}
                />
                <span>Benzersiz 5 Rol (Top/Jg/Mid/ADC/Sup)</span>
              </label>

              <label className="toggle-pill">
                <input
                  type="checkbox"
                  checked={uniqueChampions}
                  onChange={(e) => setUniqueChampions(e.target.checked)}
                />
                <span>Aynı Şampiyon Çıkmasın</span>
              </label>
            </div>

            <div className="pool-class-filter">
              <span className="pool-filter-label">Çekiliş Sınıfı:</span>
              <button
                type="button"
                className={`mini-chip ${allowedTags.size === 0 ? 'is-active' : ''}`}
                onClick={() => setAllowedTags(new Set())}
              >
                Tümü
              </button>
              {ALL_CHAMPION_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  className={`mini-chip ${allowedTags.has(tag) ? 'is-active' : ''}`}
                  onClick={() => handleTogglePoolTag(tag)}
                >
                  {TAG_LABELS_TR[tag]}
                </button>
              ))}
              <span className="eligible-badge">Havuz: {eligibleCount}</span>
            </div>
          </div>

          {(loadError || rollError) && (
            <div className="error-banner" role="alert">
              <ShieldAlert size={18} />
              <span>{loadError ?? rollError}</span>
              {loadError && (
                <button
                  type="button"
                  className="retry-link"
                  onClick={() => void loadData(locale)}
                >
                  <RefreshCw size={14} /> Tekrar Dene
                </button>
              )}
            </div>
          )}
        </section>

        {loading && champions.length === 0 ? (
          <section className="players-grid" aria-label="Yükleniyor">
            {Array.from({ length: 5 }, (_, idx) => (
              <div key={idx} className="player-card skeleton-card">
                <div className="skeleton-shimmer" />
              </div>
            ))}
          </section>
        ) : (
          <section className="players-grid" aria-label="5 Oyuncu Seçim Alanı">
            {slots.map((slot, idx) => {
              const linkedProfile =
                profiles.find((p) => p.id === slot.profileId) ?? profiles[0];
              const avatarUrl = linkedProfile
                ? resolveAvatarUrl(linkedProfile.avatar, patchVersion, champions)
                : '';

              return (
                <PlayerCard
                  key={slot.slotIndex}
                  slot={slot}
                  profiles={profiles}
                  avatarUrl={avatarUrl}
                  recommendedBuild={recommendedBuildsBySlot[idx]}
                  rollPulseId={rollPulseId}
                  isRolling={isRolling}
                  onNameChange={handlePlayerNameChange}
                  onSelectProfile={handleSelectProfileForSlot}
                  onOpenProfileModal={(profileId) => setProfileDialogTargetId(profileId)}
                  onOpenBuildModal={(slotIdx) => setActiveBuildSlotIdx(slotIdx)}
                  onRoleChange={handleRoleChange}
                  onToggleRoleLock={handleToggleRoleLock}
                  onToggleChampionLock={handleToggleChampionLock}
                  onRerollChampion={handleRerollSingleChampion}
                />
              );
            })}
          </section>
        )}

        <HistoryBar history={history} onRestore={handleRestoreHistory} />

        {champions.length > 0 && (
          <ChampionGallery
            champions={champions}
            excludedChampionIds={excludedChampionIds}
            assignedChampionIds={assignedChampionIds}
            onToggleExclude={handleToggleExclude}
            onClearExcluded={() => setExcludedChampionIds(new Set())}
          />
        )}
      </main>

      {activeBuildSlot?.champion && activeBuildData && (
        <BuildModal
          champion={activeBuildSlot.champion}
          role={activeBuildSlot.role ?? activeBuildSlot.champion.roles[0] ?? 'MID'}
          build={activeBuildData}
          onClose={() => setActiveBuildSlotIdx(null)}
        />
      )}

      {profileDialogTargetId !== null && (
        <ProfileDialog
          profiles={profiles}
          patchVersion={patchVersion}
          champions={champions}
          profileIconIds={profileIconIds}
          initialProfileId={profileDialogTargetId}
          onCreateProfile={handleCreateProfile}
          onUpdateProfile={handleUpdateProfile}
          onClearRecords={handleClearProfileRecords}
          onDeleteProfile={handleDeleteProfile}
          onClose={() => setProfileDialogTargetId(null)}
        />
      )}
    </div>
  );
}
