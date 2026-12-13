import { useMemo, useState } from 'react';
import { Ban, CheckCircle2, RotateCcw, Search } from 'lucide-react';
import { ALL_CHAMPION_TAGS, ROLES, ROLE_BY_ID, TAG_LABELS_TR } from '../constants/roles';
import type { Champion, ChampionTag, RoleId } from '../types/lol';
import { RoleIcon } from './RoleIcon';

interface ChampionGalleryProps {
  champions: readonly Champion[];
  excludedChampionIds: ReadonlySet<string>;
  assignedChampionIds: ReadonlySet<string>;
  onToggleExclude: (championId: string) => void;
  onClearExcluded: () => void;
}

export function ChampionGallery({
  champions,
  excludedChampionIds,
  assignedChampionIds,
  onToggleExclude,
  onClearExcluded,
}: ChampionGalleryProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRole, setSelectedRole] = useState<RoleId | 'ALL'>('ALL');
  const [selectedTag, setSelectedTag] = useState<ChampionTag | 'ALL'>('ALL');
  const [onlyBanned, setOnlyBanned] = useState(false);

  const filteredChampions = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase('tr');
    return champions.filter((champ) => {
      if (onlyBanned && !excludedChampionIds.has(champ.id)) {
        return false;
      }
      if (selectedRole !== 'ALL' && !champ.roles.includes(selectedRole)) {
        return false;
      }
      if (selectedTag !== 'ALL' && !champ.tags.includes(selectedTag)) {
        return false;
      }
      if (query) {
        const matchesName = champ.name.toLocaleLowerCase('tr').includes(query);
        const matchesTitle = champ.title.toLocaleLowerCase('tr').includes(query);
        if (!matchesName && !matchesTitle) {
          return false;
        }
      }
      return true;
    });
  }, [champions, excludedChampionIds, onlyBanned, searchQuery, selectedRole, selectedTag]);

  const activeCount = champions.length - excludedChampionIds.size;

  return (
    <section className="gallery-section" aria-label="Şampiyon Havuzu">
      <div className="gallery-header">
        <div>
          <h2 className="section-title">Şampiyon Havuzu & Yasaklama</h2>
          <p className="section-subtitle">
            Tüm şampiyonlar Data Dragon ve koridor havuzlarıyla canlı çekilir. İstemezsen tıklayıp havuzdan çıkarabilirsin.
          </p>
        </div>

        <div className="gallery-stats">
          <span className="pool-counter">
            <CheckCircle2 size={15} />
            {activeCount} / {champions.length} Aktif
          </span>
          {excludedChampionIds.size > 0 && (
            <button
              type="button"
              className="secondary-btn compact-btn"
              onClick={onClearExcluded}
            >
              <RotateCcw size={14} />
              <span>Yasakları Temizle ({excludedChampionIds.size})</span>
            </button>
          )}
        </div>
      </div>

      <div className="gallery-toolbar">
        <div className="search-box">
          <Search size={16} />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Şampiyon veya unvan ara (örn. Jinx, Darkin)..."
            aria-label="Şampiyon ara"
          />
        </div>

        <div className="tag-filter-row" role="group" aria-label="Koridor filtresi">
          <button
            type="button"
            className={`filter-chip ${selectedRole === 'ALL' ? 'is-active' : ''}`}
            onClick={() => setSelectedRole('ALL')}
          >
            Tüm Roller
          </button>
          {ROLES.map((role) => (
            <button
              key={role.id}
              type="button"
              className={`filter-chip role-filter-chip ${
                selectedRole === role.id ? 'is-active' : ''
              }`}
              onClick={() => setSelectedRole(role.id)}
            >
              <span className="role-chip-icon" style={{ color: role.accentColor }}>
                <RoleIcon role={role.id} />
              </span>
              <span>{role.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="gallery-subtoolbar">
        <div className="tag-filter-row" role="group" aria-label="Sınıf filtresi">
          <button
            type="button"
            className={`filter-chip ${selectedTag === 'ALL' ? 'is-active' : ''}`}
            onClick={() => setSelectedTag('ALL')}
          >
            Tüm Sınıflar
          </button>
          {ALL_CHAMPION_TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              className={`filter-chip ${selectedTag === tag ? 'is-active' : ''}`}
              onClick={() => setSelectedTag(tag)}
            >
              {TAG_LABELS_TR[tag]}
            </button>
          ))}
          <button
            type="button"
            className={`filter-chip banned-toggle ${onlyBanned ? 'is-active' : ''}`}
            onClick={() => setOnlyBanned((v) => !v)}
          >
            <Ban size={13} />
            <span>Yasaklılar ({excludedChampionIds.size})</span>
          </button>
        </div>
      </div>

      {filteredChampions.length === 0 ? (
        <div className="gallery-empty">
          Aramana veya seçili filtreye uyan şampiyon bulunamadı.
        </div>
      ) : (
        <div className="champion-grid" role="group" aria-label="Şampiyon Kartları">
          {filteredChampions.map((champ) => {
            const isBanned = excludedChampionIds.has(champ.id);
            const isAssigned = assignedChampionIds.has(champ.id);
            const roleSummary = champ.roles.map((r) => ROLE_BY_ID[r].label).join(' / ');
            return (
              <button
                key={champ.id}
                type="button"
                className={`champ-tile ${isBanned ? 'is-banned' : ''} ${
                  isAssigned ? 'is-picked' : ''
                }`}
                onClick={() => onToggleExclude(champ.id)}
                aria-pressed={isBanned}
                title={`${champ.name} — ${champ.title} (${roleSummary}) • ${
                  isBanned ? 'Havuza geri ekle' : 'Havuzdan çıkar'
                }`}
              >
                <div className="champ-tile-img-wrap">
                  <img
                    src={champ.iconUrl}
                    alt={champ.name}
                    loading="lazy"
                    className="champ-tile-img"
                  />
                  {isBanned && (
                    <span className="champ-banned-badge" aria-hidden="true">
                      <Ban size={18} />
                    </span>
                  )}
                  {isAssigned && !isBanned && (
                    <span className="champ-picked-dot" title="Takımda seçili" />
                  )}
                </div>
                <span className="champ-tile-name">{champ.name}</span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
