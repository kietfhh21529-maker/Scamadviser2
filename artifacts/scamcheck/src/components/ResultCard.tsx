import type { AnalysisResult } from "@/types";

interface Props {
  result: AnalysisResult;
}

function getRiskClass(pct: number): string {
  if (pct <= 25) return "risk-low";
  if (pct <= 50) return "risk-medium";
  if (pct <= 75) return "risk-high";
  return "risk-critical";
}

function getRiskIcon(level: string): string {
  const icons: Record<string, string> = {
    "Thấp": "✅",
    "Trung bình": "⚠️",
    "Cao": "🔴",
    "Rất cao": "🚨",
  };
  return icons[level] ?? "⚠️";
}

export default function ResultCard({ result }: Props) {
  const { risk_percentage, risk_level, summary, reasons, evidence, recommended_actions } = result;
  const pct = Number(risk_percentage) || 0;
  const riskClass = getRiskClass(pct);

  return (
    <section className={`result-card ${riskClass}`} aria-live="polite" aria-label="Kết quả phân tích">
      {/* Header */}
      <div className="result-header">
        <span className={`risk-badge ${riskClass}`}>
          {getRiskIcon(risk_level)} {risk_level}
        </span>
        <div className={`risk-percentage ${riskClass}`}>{pct}%</div>

        <div
          className="progress-container"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
        >
          <div className={`progress-bar ${riskClass}`} style={{ width: `${pct}%` }} />
        </div>

        <p className="result-summary">{summary}</p>
      </div>

      {/* Body */}
      <div className="result-body">
        <ResultSection
          icon="💬"
          title="Lý do đánh giá"
          items={reasons}
          listClass="reasons"
        />
        <ResultSection
          icon="🔍"
          title="Bằng chứng trong tin nhắn"
          items={evidence}
          listClass="evidence"
        />
        <ResultSection
          icon="✅"
          title="Hành động khuyến nghị"
          items={recommended_actions}
          listClass="actions"
        />
      </div>
    </section>
  );
}

function ResultSection({
  icon,
  title,
  items,
  listClass,
}: {
  icon: string;
  title: string;
  items: string[];
  listClass: string;
}) {
  return (
    <div className="result-section">
      <h3 className="result-section-title">
        <span aria-hidden="true">{icon}</span> {title}
      </h3>
      {Array.isArray(items) && items.length > 0 ? (
        <ul className={`result-list ${listClass}`}>
          {items.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      ) : (
        <p className="no-data">Không có dữ liệu.</p>
      )}
    </div>
  );
}
