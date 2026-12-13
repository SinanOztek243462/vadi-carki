import { Swords, X } from 'lucide-react';
import { ROLE_BY_ID } from '../constants/roles';
import type { Champion, ItemInfo, RecommendedBuild, RoleId } from '../types/lol';
import { RoleIcon } from './RoleIcon';

interface BuildModalProps {
  champion: Champion;
  role: RoleId;
  build: RecommendedBuild;
  onClose: () => void;
}

function ItemTile({ item }: { item: ItemInfo }) {
  return (
    <div className="build-item-tile" title={item.plaintext ? `${item.name} — ${item.plaintext}` : item.name}>
      <img src={item.iconUrl} alt={item.name} className="build-item-img" />
      <div className="build-item-info">
        <span className="build-item-name">{item.name}</span>
        {item.goldTotal > 0 && <span className="build-item-gold">{item.goldTotal} Altın</span>}
      </div>
    </div>
  );
}

export function BuildModal({ champion, role, build, onClose }: BuildModalProps) {
  const roleMeta = ROLE_BY_ID[role];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-panel build-modal-panel"
        role="dialog"
        aria-modal="true"
        aria-label={`${champion.name} Önerilen Build`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div className="build-modal-hero">
            <img src={champion.iconUrl} alt={champion.name} className="build-hero-avatar" />
            <div>
              <div className="build-hero-topline">
                <span className="build-role-pill" style={{ borderColor: roleMeta.accentColor }}>
                  <RoleIcon role={role} />
                  <span>{roleMeta.label}</span>
                </span>
                <span className="build-archetype-pill">{build.archetypeLabel}</span>
              </div>
              <h2 className="modal-title">
                <Swords size={18} /> {champion.name} — Önerilen Build
              </h2>
            </div>
          </div>

          <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Kapat">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body build-modal-grid">
          <div className="build-row-split">
            <section className="build-block">
              <h3 className="build-block-title">Rün Dizilimi</h3>
              {build.keystone ? (
                <div className="rune-showcase">
                  <div className="rune-primary">
                    <img
                      src={build.keystone.iconUrl}
                      alt={build.keystone.name}
                      className="rune-keystone-img"
                    />
                    <div>
                      <div className="rune-name">{build.keystone.name}</div>
                      <div className="rune-sub">{build.keystone.treeName} (Ana Ağaç)</div>
                    </div>
                  </div>
                  {build.secondaryTree && (
                    <div className="rune-secondary">
                      <img
                        src={build.secondaryTree.iconUrl}
                        alt={build.secondaryTree.name}
                        className="rune-tree-img"
                      />
                      <span>{build.secondaryTree.name} (İkincil)</span>
                    </div>
                  )}
                </div>
              ) : (
                <p className="muted-note">Rün verisi bulunamadı.</p>
              )}
            </section>

            <section className="build-block">
              <h3 className="build-block-title">Sihirdar Büyüleri</h3>
              <div className="spells-row">
                {build.spells.map((spell) => (
                  <div key={spell.id} className="spell-pill" title={spell.description}>
                    <img src={spell.iconUrl} alt={spell.name} className="spell-img" />
                    <span>{spell.name}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <div className="build-row-split">
            <section className="build-block">
              <h3 className="build-block-title">Başlangıç</h3>
              <div className="build-items-list">
                {build.starter.map((item) => (
                  <ItemTile key={item.id} item={item} />
                ))}
              </div>
            </section>

            <section className="build-block">
              <h3 className="build-block-title">Çizme</h3>
              <div className="build-items-list">
                {build.boots ? <ItemTile item={build.boots} /> : <span className="muted-note">-</span>}
              </div>
            </section>
          </div>

          <section className="build-block">
            <h3 className="build-block-title">Ana Eşyalar (Çekirdek Dizilim)</h3>
            <div className="build-items-grid">
              {build.coreItems.map((item) => (
                <ItemTile key={item.id} item={item} />
              ))}
            </div>
          </section>

          {build.situationalItems.length > 0 && (
            <section className="build-block">
              <h3 className="build-block-title">Duruma Göre Tercihler</h3>
              <div className="build-items-grid">
                {build.situationalItems.map((item) => (
                  <ItemTile key={item.id} item={item} />
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
