import { useMemo, useState } from 'react';
import { ImagePlus, Trash2, Trophy, Upload, UserPlus, Users, X } from 'lucide-react';
import { ALL_ROLE_IDS, ROLE_BY_ID } from '../constants/roles';
import { computeProfileStats, resolveAvatarUrl } from '../services/profiles';
import type { Champion, PlayerProfile, ProfileAvatar } from '../types/lol';
import { RoleIcon } from './RoleIcon';

interface ProfileDialogProps {
  profiles: PlayerProfile[];
  patchVersion: string;
  champions: Champion[];
  profileIconIds: string[];
  initialProfileId?: string;
  onCreateProfile: (name: string, avatar: ProfileAvatar) => PlayerProfile;
  onUpdateProfile: (
    profileId: string,
    patch: Partial<Pick<PlayerProfile, 'name' | 'avatar'>>
  ) => void;
  onClearRecords: (profileId: string) => void;
  onDeleteProfile: (profileId: string) => void;
  onClose: () => void;
}

export function ProfileDialog({
  profiles,
  patchVersion,
  champions,
  profileIconIds,
  initialProfileId,
  onCreateProfile,
  onUpdateProfile,
  onClearRecords,
  onDeleteProfile,
  onClose,
}: ProfileDialogProps) {
  const [selectedId, setSelectedId] = useState<string>(
    initialProfileId && profiles.some((p) => p.id === initialProfileId)
      ? initialProfileId
      : profiles[0]?.id ?? ''
  );
  const [newName, setNewName] = useState('');
  const [newAvatar, setNewAvatar] = useState<ProfileAvatar>({
    kind: 'icon',
    value: profileIconIds[0] ?? '588',
  });
  const [avatarTab, setAvatarTab] = useState<'icons' | 'champions'>('icons');
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);

  const activeProfile = useMemo(
    () => profiles.find((p) => p.id === selectedId) ?? profiles[0],
    [profiles, selectedId]
  );

  const stats = useMemo(
    () => (activeProfile ? computeProfileStats(activeProfile) : null),
    [activeProfile]
  );

  const handleAddProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const created = onCreateProfile(newName.trim(), newAvatar);
    setNewName('');
    setSelectedId(created.id);
  };

  const handleCustomUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'active' | 'new'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const avatar: ProfileAvatar = { kind: 'custom', value: reader.result };
        if (target === 'active' && activeProfile) {
          onUpdateProfile(activeProfile.id, { avatar });
        } else {
          setNewAvatar(avatar);
        }
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-panel profile-modal-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Oyuncu Profilleri ve Çekiliş Kayıtları"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 className="modal-title">
            <Users size={20} /> Resimli Oyuncu Profilleri & Çekiliş Kayıtları
          </h2>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Kapat">
            <X size={18} />
          </button>
        </div>

        <div className="profile-layout">
          <aside className="profile-sidebar">
            <div className="profile-list">
              {profiles.map((profile) => {
                const avatarUrl = resolveAvatarUrl(profile.avatar, patchVersion, champions);
                const isSelected = activeProfile?.id === profile.id;
                return (
                  <button
                    key={profile.id}
                    type="button"
                    className={`profile-list-item ${isSelected ? 'is-active' : ''}`}
                    onClick={() => setSelectedId(profile.id)}
                  >
                    <img src={avatarUrl} alt={profile.name} className="profile-avatar-thumb" />
                    <div className="profile-list-meta">
                      <span className="profile-list-name">{profile.name}</span>
                      <span className="profile-list-count">{profile.records.length} Çekiliş</span>
                    </div>
                  </button>
                );
              })}
            </div>

            <form className="new-profile-form" onSubmit={handleAddProfile}>
              <div className="new-profile-title">
                <UserPlus size={15} /> Yeni Resimli Profil
              </div>
              <div className="new-profile-row">
                <img
                  src={resolveAvatarUrl(newAvatar, patchVersion, champions)}
                  alt="Yeni profil resmi"
                  className="profile-avatar-thumb"
                />
                <input
                  type="text"
                  className="profile-text-input"
                  placeholder="Oyuncu adı..."
                  aria-label="Yeni profil adı"
                  maxLength={24}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                />
              </div>
              <div className="new-profile-icons-mini">
                {profileIconIds.slice(0, 6).map((iconId) => (
                  <button
                    key={iconId}
                    type="button"
                    className={`mini-avatar-choice ${
                      newAvatar.kind === 'icon' && newAvatar.value === iconId ? 'is-selected' : ''
                    }`}
                    onClick={() => setNewAvatar({ kind: 'icon', value: iconId })}
                  >
                    <img
                      src={resolveAvatarUrl({ kind: 'icon', value: iconId }, patchVersion, champions)}
                      alt={`İkon ${iconId}`}
                    />
                  </button>
                ))}
                <label className="mini-avatar-upload" title="Özel resim yükle">
                  <Upload size={13} />
                  <input
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={(e) => handleCustomUpload(e, 'new')}
                  />
                </label>
              </div>
              <button type="submit" className="secondary-btn full-width-btn">
                <UserPlus size={15} />
                <span>Profil Ekle</span>
              </button>
            </form>
          </aside>

          {activeProfile && stats && (
            <div className="profile-detail-pane">
              <div className="profile-hero-card">
                <div className="profile-hero-avatar-wrap">
                  <img
                    src={resolveAvatarUrl(activeProfile.avatar, patchVersion, champions)}
                    alt={activeProfile.name}
                    className="profile-hero-avatar"
                  />
                  <button
                    type="button"
                    className="change-avatar-btn"
                    onClick={() => setShowAvatarPicker((v) => !v)}
                  >
                    <ImagePlus size={13} /> Resmi Değiştir
                  </button>
                </div>

                <div className="profile-hero-info">
                  <input
                    type="text"
                    className="profile-hero-name-input"
                    aria-label="Seçili profil adı"
                    value={activeProfile.name}
                    maxLength={24}
                    onChange={(e) => onUpdateProfile(activeProfile.id, { name: e.target.value })}
                  />
                  <div className="profile-summary-badges">
                    <span className="status-pill">{stats.totalRolls} Çekiliş Kaydı</span>
                    {stats.topChampions[0] && (
                      <span className="status-pill">
                        <Trophy size={13} /> En Çok: {stats.topChampions[0].championName} (
                        {stats.topChampions[0].count})
                      </span>
                    )}
                  </div>
                </div>

                <div className="profile-hero-actions">
                  {activeProfile.records.length > 0 && (
                    <button
                      type="button"
                      className="secondary-btn compact-btn"
                      onClick={() => onClearRecords(activeProfile.id)}
                    >
                      Geçmişi Sıfırla
                    </button>
                  )}
                  {profiles.length > 1 && (
                    <button
                      type="button"
                      className="danger-btn compact-btn"
                      onClick={() => {
                        const fallback = profiles.find((p) => p.id !== activeProfile.id);
                        onDeleteProfile(activeProfile.id);
                        if (fallback) setSelectedId(fallback.id);
                      }}
                    >
                      <Trash2 size={14} /> Sil
                    </button>
                  )}
                </div>
              </div>

              {showAvatarPicker && (
                <div className="avatar-picker-drawer">
                  <div className="avatar-picker-tabs">
                    <button
                      type="button"
                      className={`mini-chip ${avatarTab === 'icons' ? 'is-active' : ''}`}
                      onClick={() => setAvatarTab('icons')}
                    >
                      Sihirdar İkonları
                    </button>
                    <button
                      type="button"
                      className={`mini-chip ${avatarTab === 'champions' ? 'is-active' : ''}`}
                      onClick={() => setAvatarTab('champions')}
                    >
                      Şampiyon Portreleri
                    </button>
                    <label className="mini-chip upload-chip">
                      <Upload size={13} /> Bilgisayardan Resim Seç
                      <input
                        type="file"
                        accept="image/*"
                        hidden
                        onChange={(e) => handleCustomUpload(e, 'active')}
                      />
                    </label>
                  </div>

                  <div className="avatar-picker-grid">
                    {avatarTab === 'icons'
                      ? profileIconIds.slice(0, 32).map((iconId) => (
                          <button
                            key={iconId}
                            type="button"
                            className="avatar-grid-choice"
                            onClick={() => {
                              onUpdateProfile(activeProfile.id, {
                                avatar: { kind: 'icon', value: iconId },
                              });
                              setShowAvatarPicker(false);
                            }}
                          >
                            <img
                              src={resolveAvatarUrl(
                                { kind: 'icon', value: iconId },
                                patchVersion,
                                champions
                              )}
                              alt={`İkon ${iconId}`}
                            />
                          </button>
                        ))
                      : champions.slice(0, 48).map((champ) => (
                          <button
                            key={champ.id}
                            type="button"
                            className="avatar-grid-choice"
                            title={champ.name}
                            onClick={() => {
                              onUpdateProfile(activeProfile.id, {
                                avatar: { kind: 'champion', value: champ.id },
                              });
                              setShowAvatarPicker(false);
                            }}
                          >
                            <img src={champ.iconUrl} alt={champ.name} />
                          </button>
                        ))}
                  </div>
                </div>
              )}

              <div className="profile-stats-row">
                <div className="profile-stat-box">
                  <h3 className="build-block-title">Rol Dağılımı</h3>
                  <div className="role-bars-list">
                    {ALL_ROLE_IDS.map((roleId) => {
                      const count = stats.roleCounts[roleId];
                      const pct = stats.totalRolls > 0 ? Math.round((count / stats.totalRolls) * 100) : 0;
                      const meta = ROLE_BY_ID[roleId];
                      return (
                        <div key={roleId} className="role-stat-line">
                          <span className="role-stat-label">
                            <RoleIcon role={roleId} /> {meta.shortLabel}
                          </span>
                          <div className="role-stat-track">
                            <div
                              className="role-stat-fill"
                              style={{ width: `${pct}%`, background: meta.accentColor }}
                            />
                          </div>
                          <span className="role-stat-num">{count}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="profile-stat-box">
                  <h3 className="build-block-title">En Çok Gelen Şampiyonlar</h3>
                  {stats.topChampions.length > 0 ? (
                    <div className="top-champs-chips">
                      {stats.topChampions.map((entry) => (
                        <div key={entry.championId} className="top-champ-chip">
                          <img src={entry.championIconUrl} alt={entry.championName} />
                          <span>{entry.championName}</span>
                          <strong>{entry.count}x</strong>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="muted-note">Henüz çekiliş kaydı yok.</p>
                  )}
                </div>
              </div>

              <div className="profile-records-section">
                <h3 className="build-block-title">Son Gelen Şampiyonlar ve Roller</h3>
                {activeProfile.records.length > 0 ? (
                  <div className="profile-records-list">
                    {activeProfile.records.map((rec) => {
                      const roleMeta = ROLE_BY_ID[rec.role];
                      return (
                        <div key={rec.id} className="profile-record-row">
                          <img
                            src={rec.championIconUrl}
                            alt={rec.championName}
                            className="record-champ-icon"
                          />
                          <div className="record-main-text">
                            <strong>{rec.championName}</strong>
                            <span className="record-role-tag" style={{ color: roleMeta.accentColor }}>
                              <RoleIcon role={rec.role} /> {roleMeta.label}
                            </span>
                          </div>
                          <span className="record-time">
                            {new Date(rec.timestamp).toLocaleTimeString('tr-TR', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="muted-note">
                    Çekiliş yapıldığında bu profile gelen tüm şampiyon ve roller otomatik olarak burada saklanır.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
