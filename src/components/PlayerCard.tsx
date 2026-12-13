import { useEffect, useState } from 'react';
import { Lock, RefreshCw, Sparkles, Swords, Unlock } from 'lucide-react';
import { ALL_ROLE_IDS, ROLE_BY_ID, TAG_LABELS_TR } from '../constants/roles';
import type { PlayerProfile, PlayerSlot, RecommendedBuild, RoleId } from '../types/lol';
import { RoleIcon } from './RoleIcon';

interface PlayerCardProps {
  slot: PlayerSlot;
  profiles: PlayerProfile[];
  avatarUrl: string;
  recommendedBuild: RecommendedBuild | null;
  rollPulseId: number;
  isRolling: boolean;
  onNameChange: (slotIndex: number, name: string) => void;
  onSelectProfile: (slotIndex: number, profileId: string) => void;
  onOpenProfileModal: (profileId: string) => void;
  onOpenBuildModal: (slotIndex: number) => void;
  onRoleChange: (slotIndex: number, role: RoleId) => void;
  onToggleRoleLock: (slotIndex: number) => void;
  onToggleChampionLock: (slotIndex: number) => void;
  onRerollChampion: (slotIndex: number) => void;
}

export function PlayerCard({
  slot,
  profiles,
  avatarUrl,
  recommendedBuild,
  rollPulseId,
  isRolling,
  onNameChange,
  onSelectProfile,
  onOpenProfileModal,
  onOpenBuildModal,
  onRoleChange,
  onToggleRoleLock,
  onToggleChampionLock,
  onRerollChampion,
}: PlayerCardProps) {
  const [useIconFallback, setUseIconFallback] = useState(false);

  useEffect(() => {
    setUseIconFallback(false);
  }, [slot.champion?.id]);

  const roleMeta = slot.role ? ROLE_BY_ID[slot.role] : null;
  const champion = slot.champion;

  const cardStyle = {
    '--role-accent': roleMeta ? roleMeta.accentColor : '#c89b3c',
  } as React.CSSProperties;

  const previewItems = recommendedBuild
    ? [...(recommendedBuild.boots ? [recommendedBuild.boots] : []), ...recommendedBuild.coreItems].slice(0, 4)
    : [];

  return (
    <article
      className={`player-card ${champion ? 'has-champion' : 'is-empty'} ${
        slot.championLocked ? 'is-champ-locked' : ''
      } ${isRolling && !slot.championLocked ? 'is-rolling' : ''}`}
      style={cardStyle}
      data-testid={`player-card-${slot.slotIndex}`}
      data-role={slot.role ?? ''}
      data-champion-id={champion?.id ?? ''}
    >
      <div className="player-card-header">
        <button
          type="button"
          className="player-avatar-btn"
          onClick={() => onOpenProfileModal(slot.profileId)}
          title="Resimli profil ve çekiliş geçmişini aç"
        >
          <img src={avatarUrl} alt={`${slot.playerName} avatar`} className="player-slot-avatar" />
        </button>

        <div className="player-header-fields">
          <input
            type="text"
            className="player-name-input"
            value={slot.playerName}
            maxLength={24}
            aria-label={`Oyuncu ${slot.slotIndex + 1} adı`}
            onChange={(e) => onNameChange(slot.slotIndex, e.target.value)}
          />
          <select
            className="profile-Quick-select"
            aria-label={`Oyuncu ${slot.slotIndex + 1} profili`}
            value={slot.profileId}
            onChange={(e) => onSelectProfile(slot.slotIndex, e.target.value)}
          >
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>
                Profil: {p.name} ({p.records.length})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="role-bar">
        <div className="role-badge-wrap">
          {roleMeta ? (
            <span className="role-icon-box" style={{ color: roleMeta.accentColor }}>
              <RoleIcon role={roleMeta.id} />
            </span>
          ) : (
            <span className="role-icon-box role-icon-empty">?</span>
          )}
          <select
            className="role-select"
            aria-label={`Oyuncu ${slot.slotIndex + 1} rolü`}
            value={slot.role ?? ''}
            onChange={(e) => {
              if (e.target.value) {
                onRoleChange(slot.slotIndex, e.target.value as RoleId);
              }
            }}
          >
            {!slot.role && <option value="">Rol Bekleniyor</option>}
            {ALL_ROLE_IDS.map((roleId) => (
              <option key={roleId} value={roleId}>
                {ROLE_BY_ID[roleId].label}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          className={`icon-lock-btn ${slot.roleLocked ? 'is-locked' : ''}`}
          onClick={() => onToggleRoleLock(slot.slotIndex)}
          disabled={!slot.role}
          aria-label={slot.roleLocked ? 'Rol Kilidini Aç' : 'Rolü Kilitle'}
          title={slot.roleLocked ? 'Rol kilitli (açmak için tıkla)' : 'Rolü kilitle'}
        >
          {slot.roleLocked ? <Lock size={14} /> : <Unlock size={14} />}
        </button>
      </div>

      <div className="champion-stage" key={`${slot.slotIndex}-${champion?.id ?? 'empty'}-${rollPulseId}`}>
        {champion ? (
          <>
            <img
              className={`champion-portrait ${useIconFallback ? 'is-square-fallback' : ''}`}
              src={useIconFallback ? champion.iconUrl : champion.loadingUrl}
              alt={`${champion.name} portresi`}
              loading="lazy"
              onError={() => {
                if (!useIconFallback) {
                  setUseIconFallback(true);
                }
              }}
            />
            <div className="champion-vignette" />
            <div className="champion-meta">
              <div className="champion-identity">
                <img
                  className="champion-mini-icon"
                  src={champion.iconUrl}
                  alt={champion.name}
                />
                <div className="champion-titles">
                  <h3 className="champion-name">{champion.name}</h3>
                  <p className="champion-subtitle">{champion.title}</p>
                </div>
              </div>
              <div className="champion-tags">
                {champion.tags.map((tag) => (
                  <span key={tag} className="tag-pill">
                    {TAG_LABELS_TR[tag] ?? tag}
                  </span>
                ))}
              </div>
            </div>
          </>
        ) : (
          <div className="champion-placeholder">
            <div className="hextech-crest">
              <Sparkles size={28} />
            </div>
            <p className="placeholder-title">Vadi Kaderi</p>
            <span className="placeholder-sub">Rol ve şampiyon için çekilişi başlat</span>
          </div>
        )}
      </div>

      {champion && recommendedBuild && (
        <div className="build-strip">
          <div className="build-strip-icons">
            {recommendedBuild.keystone && (
              <img
                src={recommendedBuild.keystone.iconUrl}
                alt={recommendedBuild.keystone.name}
                title={`Anahtar Rün: ${recommendedBuild.keystone.name}`}
                className="strip-rune-icon"
              />
            )}
            {recommendedBuild.spells.map((sp) => (
              <img
                key={sp.id}
                src={sp.iconUrl}
                alt={sp.name}
                title={sp.name}
                className="strip-spell-icon"
              />
            ))}
            {previewItems.map((it) => (
              <img
                key={it.id}
                src={it.iconUrl}
                alt={it.name}
                title={it.name}
                className="strip-item-icon"
              />
            ))}
          </div>
          <button
            type="button"
            className="open-build-btn"
            onClick={() => onOpenBuildModal(slot.slotIndex)}
          >
            <Swords size={13} />
            <span>Önerilen Build</span>
          </button>
        </div>
      )}

      <div className="player-card-footer">
        <button
          type="button"
          className="card-action-btn reroll-btn"
          onClick={() => onRerollChampion(slot.slotIndex)}
          disabled={!champion}
          title="Sadece bu oyuncunun şampiyonunu yenile"
        >
          <RefreshCw size={14} />
          <span>Şampiyon Yenile</span>
        </button>

        <button
          type="button"
          className={`card-action-btn lock-champ-btn ${slot.championLocked ? 'is-locked' : ''}`}
          onClick={() => onToggleChampionLock(slot.slotIndex)}
          disabled={!champion}
          aria-pressed={slot.championLocked}
          aria-label={slot.championLocked ? 'Şampiyon Kilidini Aç' : 'Şampiyonu Kilitle'}
          title={slot.championLocked ? 'Şampiyon kilitli' : 'Şampiyonu kilitle'}
        >
          {slot.championLocked ? <Lock size={14} /> : <Unlock size={14} />}
        </button>
      </div>
    </article>
  );
}
