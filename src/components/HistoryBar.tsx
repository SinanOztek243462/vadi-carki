import { History } from 'lucide-react';
import { ROLE_BY_ID } from '../constants/roles';
import type { RollHistoryEntry } from '../types/lol';

interface HistoryBarProps {
  history: readonly RollHistoryEntry[];
  onRestore: (entry: RollHistoryEntry) => void;
}

export function HistoryBar({ history, onRestore }: HistoryBarProps) {
  if (history.length === 0) {
    return null;
  }

  return (
    <section className="history-bar" aria-label="Son Çekilişler">
      <div className="history-label">
        <History size={15} />
        <span>Son Çekilişler</span>
      </div>
      <div className="history-list">
        {history.map((entry, idx) => {
          const timeText = new Date(entry.timestamp).toLocaleTimeString('tr-TR', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          });
          return (
            <button
              key={entry.id}
              type="button"
              className="history-chip"
              onClick={() => onRestore(entry)}
              title="Bu çekilişi geri yükle"
            >
              <span className="history-time">
                #{history.length - idx} • {timeText}
              </span>
              <span className="history-avatars">
                {entry.assignments.map((item) => (
                  <img
                    key={item.slotIndex}
                    src={item.champion.iconUrl}
                    alt={`${item.playerName}: ${item.champion.name} (${ROLE_BY_ID[item.role].shortLabel})`}
                    title={`${item.playerName} • ${ROLE_BY_ID[item.role].shortLabel} → ${item.champion.name}`}
                  />
                ))}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
