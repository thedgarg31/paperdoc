import { useState } from "react";
import { Card } from "../../components/Card";
import { EmptyState } from "../../components/EmptyState";
import { AlertTriangle, CheckCircle } from "lucide-react";

const BASE = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3001/api/v1";

interface Disagreement {
  index: number;
  split: string;
  features: Record<string, number>;
  teacherPrediction: string;
  studentPrediction: string;
  teacherProbabilities?: Record<string, number>;
  firedRules: Array<{ id: string; activation: number; consequent: string }>;
  highRiskDisagreement: boolean;
  teacherHighMissedByStudent: boolean;
}

const FEAT_LABELS: Record<string, string> = {
  Age: "Age (yr)",
  SystolicBP: "SBP (mmHg)",
  DiastolicBP: "DBP (mmHg)",
  BS: "BS (mmol/L)",
  BodyTemp: "Temp (°F)",
  HeartRate: "HR (bpm)",
};

export default function DisagreementsPage() {
  const [rows, setRows] = useState<Disagreement[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<"all" | "high-risk-only">("all");
  const [expanded, setExpanded] = useState<number | null>(null);

  async function analyze() {
    setError(null);
    const splitDir = localStorage.getItem("paperdoc_split_dir");
    const teacherArtifact = localStorage.getItem("paperdoc_teacher_artifact");
    const rulebook = localStorage.getItem("paperdoc_rulebook");
    if (!splitDir || !teacherArtifact || !rulebook) {
      setError(
        "Complete these steps first: 1) Prepare dataset splits, 2) Train teacher, 3) Load or select a rulebook (Fuzzy or Evolution page)."
      );
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${BASE}/analysis/disagreements`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          splitDir,
          teacherArtifact,
          rulebook: JSON.parse(rulebook),
        }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message ?? "Failed");
      setRows(json.data.disagreements ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Analysis failed");
    } finally {
      setLoading(false);
    }
  }

  const displayed = filter === "high-risk-only" ? rows.filter((r) => r.highRiskDisagreement) : rows;
  const highRiskMisses = rows.filter((r) => r.teacherHighMissedByStudent).length;

  return (
    <div className="space-y-5 max-w-5xl">
      <header>
        <h1 className="text-2xl font-semibold text-navy">Disagreement Analysis</h1>
        <p className="text-sm text-slate-600 mt-1">
          Cases where the teacher and fuzzy student predict different risk levels. High-risk
          disagreements — especially teacher=high, student=lower — are the most safety-critical.
        </p>
      </header>

      <div className="flex gap-2 flex-wrap items-center">
        <button
          type="button"
          onClick={analyze}
          disabled={loading}
          className="bg-accent text-white px-4 py-2 rounded text-sm font-medium disabled:opacity-50 hover:bg-teal-700 transition-colors"
        >
          {loading ? "Analyzing…" : "Find disagreements"}
        </button>
        {rows.length > 0 && (
          <div className="flex gap-1 ml-auto">
            <button
              type="button"
              onClick={() => setFilter("all")}
              className={`px-3 py-1 rounded text-sm border ${filter === "all" ? "bg-navy text-white border-navy" : "border-slate-300"}`}
            >
              All ({rows.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter("high-risk-only")}
              className={`px-3 py-1 rounded text-sm border ${filter === "high-risk-only" ? "bg-red-600 text-white border-red-600" : "border-slate-300"}`}
            >
              High-risk ({rows.filter((r) => r.highRiskDisagreement).length})
            </button>
          </div>
        )}
      </div>

      {error ? <p className="text-red-600 text-sm bg-red-50 rounded p-3">{error}</p> : null}

      {rows.length > 0 && (
        <div className="grid grid-cols-3 gap-4">
          <Card>
            <p className="text-xs text-slate-500">Total disagreements</p>
            <p className="text-2xl font-semibold text-navy mt-1">{rows.length}</p>
          </Card>
          <Card>
            <p className="text-xs text-slate-500">High-risk disagreements</p>
            <p className="text-2xl font-semibold text-navy mt-1">{rows.filter((r) => r.highRiskDisagreement).length}</p>
          </Card>
          <Card>
            <p className="text-xs text-slate-500">Teacher=high missed by student</p>
            <p className={`text-2xl font-semibold mt-1 ${highRiskMisses > 0 ? "text-red-600" : "text-navy"}`}>{highRiskMisses}</p>
            {highRiskMisses > 0 && (
              <p className="text-xs text-red-500 mt-0.5">Safety-critical</p>
            )}
          </Card>
        </div>
      )}

      {rows.length === 0 && !loading && !error ? (
        <EmptyState message="Run disagreement analysis to compare teacher and fuzzy student predictions case-by-case." />
      ) : null}

      {displayed.length > 0 && (
        <Card title={`${filter === "high-risk-only" ? "High-risk " : ""}Disagreements (showing ${displayed.length})`}>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b text-left text-slate-500">
                  <th className="py-2 pr-3">#</th>
                  <th className="py-2 pr-3">Split</th>
                  <th className="py-2 pr-3">Teacher</th>
                  <th className="py-2 pr-3">Student</th>
                  <th className="py-2 pr-3">High-risk</th>
                  <th className="py-2 pr-3">Safety flag</th>
                  <th className="py-2">Details</th>
                </tr>
              </thead>
              <tbody>
                {displayed.slice(0, 50).map((r) => (
                  <>
                    <tr
                      key={r.index}
                      className="border-b last:border-0 hover:bg-slate-50 cursor-pointer"
                      onClick={() => setExpanded(expanded === r.index ? null : r.index)}
                    >
                      <td className="py-2 pr-3 text-slate-400">{r.index}</td>
                      <td className="py-2 pr-3">{r.split}</td>
                      <td className="py-2 pr-3">
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${r.teacherPrediction === "high risk" ? "bg-red-100 text-red-700" : r.teacherPrediction === "mid risk" ? "bg-yellow-100 text-yellow-700" : "bg-green-100 text-green-700"}`}>
                          {r.teacherPrediction}
                        </span>
                      </td>
                      <td className="py-2 pr-3">
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${r.studentPrediction === "high risk" ? "bg-red-100 text-red-700" : r.studentPrediction === "mid risk" ? "bg-yellow-100 text-yellow-700" : "bg-green-100 text-green-700"}`}>
                          {r.studentPrediction}
                        </span>
                      </td>
                      <td className="py-2 pr-3">
                        {r.highRiskDisagreement ? (
                          <AlertTriangle size={14} className="text-red-500" />
                        ) : (
                          <CheckCircle size={14} className="text-slate-300" />
                        )}
                      </td>
                      <td className="py-2 pr-3">
                        {r.teacherHighMissedByStudent ? (
                          <span className="text-red-600 font-semibold">MISSED</span>
                        ) : "—"}
                      </td>
                      <td className="py-2 text-accent underline text-[10px]">
                        {expanded === r.index ? "collapse" : "expand"}
                      </td>
                    </tr>
                    {expanded === r.index && (
                      <tr key={`${r.index}-detail`} className="bg-slate-50">
                        <td colSpan={7} className="px-4 py-3">
                          <div className="grid sm:grid-cols-3 gap-4 text-xs">
                            <div>
                              <p className="font-medium text-slate-600 mb-1">Features</p>
                              {Object.entries(r.features).map(([k, v]) => (
                                <div key={k} className="flex justify-between">
                                  <span className="text-slate-500">{FEAT_LABELS[k] ?? k}</span>
                                  <span>{typeof v === "number" ? v.toFixed(1) : String(v)}</span>
                                </div>
                              ))}
                            </div>
                            <div>
                              <p className="font-medium text-slate-600 mb-1">Teacher probabilities</p>
                              {r.teacherProbabilities
                                ? Object.entries(r.teacherProbabilities).map(([cls, prob]) => (
                                    <div key={cls} className="flex justify-between">
                                      <span className="text-slate-500">{cls}</span>
                                      <span>{(+(prob ?? 0) * 100).toFixed(1)}%</span>
                                    </div>
                                  ))
                                : <span className="text-slate-400">—</span>}
                            </div>
                            <div>
                              <p className="font-medium text-slate-600 mb-1">Fired rules</p>
                              {r.firedRules.length === 0
                                ? <span className="text-slate-400">None fired</span>
                                : r.firedRules.map((fr) => (
                                    <div key={fr.id}>
                                      <span className="font-mono">{fr.id}</span> → {fr.consequent}{" "}
                                      <span className="text-slate-400">({(fr.activation * 100).toFixed(0)}%)</span>
                                    </div>
                                  ))}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                ))}
              </tbody>
            </table>
            {displayed.length > 50 && (
              <p className="text-xs text-slate-400 mt-2">Showing first 50 of {displayed.length}.</p>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}
