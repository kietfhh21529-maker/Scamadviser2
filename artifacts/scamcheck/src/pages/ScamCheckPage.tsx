import { useState, useCallback } from "react";
import { useAnalyzeMessage } from "@workspace/api-client-react";
import HistorySidebar from "@/components/HistorySidebar";
import ResultCard from "@/components/ResultCard";
import type { AnalysisResult } from "@/types";

export default function ScamCheckPage() {
  const [message, setMessage] = useState("");
  const [validationError, setValidationError] = useState("");
  const [result, setResult] = useState<AnalysisResult | null>(null);

  const mutation = useAnalyzeMessage({
    mutation: {
      onSuccess: (data) => {
        const analysis = data as AnalysisResult;
        setResult(analysis);
        saveToHistory(message, analysis);
      },
      onError: (err: unknown) => {
        const msg =
          err && typeof err === "object" && "data" in err
            ? (err as { data?: { error?: string } }).data?.error
            : undefined;
        setValidationError(msg ?? "Không thể kết nối đến máy chủ. Vui lòng thử lại.");
      },
    },
  });

  function saveToHistory(msg: string, analysis: AnalysisResult) {
    try {
      const history = JSON.parse(localStorage.getItem("scamcheck_history") ?? "[]");
      history.unshift({ timestamp: new Date().toISOString(), message: msg, result: analysis });
      localStorage.setItem("scamcheck_history", JSON.stringify(history.slice(0, 10)));
    } catch {}
  }

  const handleAnalyze = useCallback(() => {
    const trimmed = message.trim();
    if (!trimmed) {
      setValidationError("Vui lòng nhập tin nhắn trước khi phân tích.");
      return;
    }
    setValidationError("");
    mutation.mutate({ data: { message: trimmed } });
  }, [message, mutation]);

  const handleHistorySelect = useCallback((msg: string, analysis: AnalysisResult) => {
    setMessage(msg);
    setResult(analysis);
    setValidationError("");
  }, []);

  return (
    <div className="app-wrapper">
      <HistorySidebar onSelect={handleHistorySelect} />

      <main className="main-content">
        {/* Header */}
        <header className="app-header">
          <div className="header-icon">🛡️</div>
          <h1 className="app-title">
            ScamCheck <span>AI</span>
          </h1>
          <p className="app-subtitle">Kiểm tra tin nhắn có phải lừa đảo hay không</p>
        </header>

        {/* Input card */}
        <section className="input-card">
          <label className="input-label" htmlFor="messageInput">
            📋 Dán tin nhắn đáng ngờ vào đây
          </label>

          <textarea
            id="messageInput"
            className={`message-textarea${validationError ? " textarea-error" : ""}`}
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              if (e.target.value.trim()) setValidationError("");
            }}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === "Enter") handleAnalyze();
            }}
            placeholder="Dán nội dung tin nhắn vào đây..."
            rows={6}
            aria-label="Nội dung tin nhắn cần kiểm tra"
          />

          {validationError && (
            <p className="validation-msg" role="alert">
              ⚠️ {validationError}
            </p>
          )}

          <div className="buttons-row">
            {/* Voice button — Voice recognition will be added later. */}
            <button
              id="voiceButton"
              className="voice-btn"
              type="button"
              aria-label="Nhập bằng giọng nói (sắp ra mắt)"
              title="Nhập bằng giọng nói (sắp ra mắt)"
              onClick={() => {/* Voice recognition will be added later. */}}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"
                fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
                <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
                <line x1="12" y1="19" x2="12" y2="23"/>
                <line x1="8" y1="23" x2="16" y2="23"/>
              </svg>
            </button>

            <button
              className="analyze-btn"
              type="button"
              disabled={mutation.isPending}
              onClick={handleAnalyze}
              aria-label="Phân tích tin nhắn"
            >
              {mutation.isPending ? (
                <>
                  <span className="spinner" aria-hidden="true" />
                  Đang phân tích…
                </>
              ) : (
                "Phân tích"
              )}
            </button>
          </div>

          <p className="shortcut-hint">Ctrl+Enter để phân tích nhanh</p>
        </section>

        {/* Result */}
        {result && <ResultCard result={result} />}
      </main>
    </div>
  );
}
