import { useState, useEffect, useCallback } from "react";
import type { HistoryItem, AnalysisResult } from "@/types";

interface Props {
  onSelect: (message: string, result: AnalysisResult) => void;
}

function getRiskClass(pct: number): string {
  if (pct <= 25) return "risk-low";
  if (pct <= 50) return "risk-medium";
  if (pct <= 75) return "risk-high";
  return "risk-critical";
}

function formatTime(isoString: string): string {
  const date = new Date(isoString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffMin < 1) return "Vừa xong";
  if (diffMin < 60) return `${diffMin} phút trước`;
  if (diffHour < 24) return `${diffHour} giờ trước`;
  if (diffDay < 7) return `${diffDay} ngày trước`;
  return date.toLocaleDateString("vi-VN");
}

export default function HistorySidebar({ onSelect }: Props) {
  const [items, setItems] = useState<HistoryItem[]>([]);

  const loadHistory = useCallback(() => {
    try {
      const raw = localStorage.getItem("scamcheck_history");
      setItems(raw ? JSON.parse(raw) : []);
    } catch {
      setItems([]);
    }
  }, []);

  useEffect(() => {
    loadHistory();
    // Refresh history when storage changes (e.g. new analysis saved)
    const handler = () => loadHistory();
    window.addEventListener("storage", handler);
    return () => window.removeEventListener("storage", handler);
  }, [loadHistory]);

  // Also poll briefly so same-tab updates show
  useEffect(() => {
    const interval = setInterval(loadHistory, 1000);
    return () => clearInterval(interval);
  }, [loadHistory]);

  return (
    <aside className="sidebar" aria-label="Lịch sử phân tích">
      <div className="sidebar-header">
        <h2>🕐 Lịch sử</h2>
      </div>
      <div className="history-list" role="list">
        {items.length === 0 ? (
          <p className="history-empty">Chưa có lịch sử phân tích.</p>
        ) : (
          items.map((item, i) => {
            const pct = item.result?.risk_percentage ?? 0;
            const riskClass = getRiskClass(pct);
            return (
              <button
                key={i}
                className="history-item"
                role="listitem"
                onClick={() => onSelect(item.message, item.result)}
                aria-label={`Lịch sử: ${item.message.slice(0, 50)}`}
              >
                <div className="history-item-time">{formatTime(item.timestamp)}</div>
                <div className="history-item-preview">
                  {item.message.slice(0, 60)}{item.message.length > 60 ? "…" : ""}
                </div>
                <span className={`history-item-risk ${riskClass}`}>
                  {item.result?.risk_level} ({pct}%)
                </span>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
}
