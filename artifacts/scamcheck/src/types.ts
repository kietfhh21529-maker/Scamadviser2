export interface AnalysisResult {
  risk_percentage: number;
  risk_level: "Thấp" | "Trung bình" | "Cao" | "Rất cao";
  summary: string;
  reasons: string[];
  evidence: string[];
  recommended_actions: string[];
}

export interface HistoryItem {
  timestamp: string;
  message: string;
  result: AnalysisResult;
}
