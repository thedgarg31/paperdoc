import { useState } from "react";
import { Card } from "../../components/Card";
import { EmptyState } from "../../components/EmptyState";
import { AlertTriangle, CheckCircle2, Search } from "lucide-react";

const BASE = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3001/api/v1";

interface Disagreement {
  index: number; split: string;
  features: Record<string, number>;
  teacherPrediction: string; studentPrediction: string;
  teacherProbabilities?: Record<string, number>;
  firedRules: Array<{ id: string; activation: number; consequent: string }>;
  highRiskDisagreement: boolean; teacherHighMissedByStudent: boolean;
}

const FEAT = { Age: "Age (yr)", SystolicBP: "SBP (mmHg)", DiastolicBP: "DBP (mmHg)", BS: "BS (mmol/L)", BodyTemp: "Temp (°F)", HeartRate: "HR (bpm)" };

function RiskBadge({ label }: { label: string }) {
  const cls = label === "high risk" ? "badge-high" : label === "mid risk" ? "badge-mid" : "badge-low";
  return <span className={cls}>{label}</span>;
}

export default function DisagreementsPage() {
  const [rows, setRows] = useState<Disagreement[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<"all" | "high">("all");
  const [expanded, setExpanded] = useState<number | null>(null);

  async function analyze() {
    setError(null);
    const splitDir = localStorage.getItem("paperdoc_split_dir");
    const teacherArtifact = localStorage.getItem("paperdoc_teacher_artifact");
    const rulebook = localStorage.getItem("paperdoc_rulebook");
    if (!splitDir || !teacherArtifact || !rulebook) {
      setError("Complete these steps first: 1) Prepare dataset splits, 2) Train teacher, 3) Select a rulebook.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${BASE}/analysis/disagreements`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ splitDir, teacherArtifact, rulebook: JSON.parse(rulebook) }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message ?? "Failed");
      setRows(json.data.disagreements ?? []);
    } catch (e) { setError(e instanceof Error ? e.message : "Analysis failed"); }
    finally { setLoading(false); }
  }

  const displayed = filter === "high" ? rows.filter(r => r.highRiskDisagreement) : rows;
  const missed = rows.filter(r => r.teacherHighMissedByStudent).length;

  return (
    <div className="space-y-6 max-w-5xl page-enter">
      <div className="page-header">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-red-50 rounded-xl flex items-center justify-center">
            <AlertTriangle size={20} className="text-red-500" />
          </div>
          <div>
            <h1 className="section-title">Disagreement Analysis</h1>
            <p className="text-sm text-slate-500 mt-0.5">Cases where teacher and fuzzy student predict different risk levels</p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <button onClick={analyze} disabled={loading} className="btn-primary">
          {loading ? <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Search size={14} />}
          Find Disagreements
        </button>
        {rows.length > 0 && (
          <div className="flex gap-1.5 ml-auto">
            {(["all", "high"] as const).map(f => (
              <button key={f} onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${filter === f ? (f === "high" ? "bg-red-600 text-white" : "bg-navy text-white") : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"}`}>
                {f === "all" ? `All (${rows.length})` : `High-risk (${rows.filter(r => r.highRiskDisagreement).length})`}
              </button>
            ))}
          </div>
        )}
      </div>

      {error && <div className="p-3 bg-red-50 border border-red-100 rounded-xl text-sm text-red-700">{error}</div>}

      {rows.length > 0 && (
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: "Total Disagreements", value: rows.length, color: "text-navy", bg: "" },
            { label: "High-risk Involved", value: rows.filter(r => r.highRiskDisagreement).length, color: "text-amber-700", bg: "border-amber-100 bg-amber-50" },
            { label: "Teacher=High Missed", value: missed, color: missed > 0 ? "text-red-600" : "text-emerald-700", bg: missed > 0 ? "border-red-100 bg-red-50" : "border-emerald-100 bg-emerald-50" },
          ].map(({ label, value, color, bg }) => (
            <div key={label} className={`stat-card ${bg}`}>
              <p className="text-xs text-slate-500">{label}</p>
              <p className={`text-3xl font-bold mt-1 ${color}`}>{value}</p>
              {label === "Teacher=High Missed" && value > 0 && <p className="text-xs text-red-500 mt-1 font-medium">⚠ Safety-critical</p>}
            </div>
          ))}
        </div>
      )}

      {rows.length === 0 && !loading && !error && (
        <EmptyState message="Run disagreement analysis to compare predictions" description="Requires splits, trained teacher, and a selected rulebook" />
      )}

      {displayed.length > 0 && (
        <Card title={`${filter === "high" ? "High-risk " : ""}Disagreements`} subtitle={`Showing ${Math.min(displayed.length, 50)} of ${displayed.length}`}>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-left text-slate-500">
                  {["#", "Split", "Teacher", "Student", "Safety", ""].map(h => (
                    <th key={h} className="py-2.5 pr-4 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {displayed.slice(0, 50).map(r => (
                  <>
                    <tr key={r.index} onClick={() => setExpanded(expanded === r.index ? null : r.index)}
                      className="border-b border-slate-50 last:border-0 hover:bg-slate-50 cursor-pointer transition-colors">
                      <td className="py-2.5 pr-4 text-slate-400">{r.index}</td>
                      <td className="py-2.5 pr-4 text-slate-500 capitalize">{r.split}</td>
                      <td className="py-2.5 pr-4"><RiskBadge label={r.teacherPrediction} /></td>
                      <td className="py-2.5 pr-4"><RiskBadge label={r.studentPrediction} /></td>
                      <td className="py-2.5 pr-4">
                        {r.teacherHighMissedByStudent
                          ? <span className="badge-high flex items-center gap-1 w-fit"><AlertTriangle size={10} />MISSED</span>
                          : r.highRiskDisagreement
                          ? <span className="badge-mid flex items-center gap-1 w-fit"><AlertTriangle size={10} />High-risk</span>
                          : <span className="text-slate-300">—</span>}
                      </td>
                      <td className="py-2.5 text-accent text-[10px] font-medium">
                        {expanded === r.index ? "▲ collapse" : "▼ expand"}
                      </td>
                    </tr>
                    {expanded === r.index && (
                      <tr key={`${r.index}-d`} className="bg-slate-50">
                        <td colSpan={6} className="px-4 py-4">
                          <div className="grid sm:grid-cols-3 gap-4 text-xs">
                            <div>
                              <p className="font-semibold text-slate-600 mb-2">Feature values</p>
                              {Object.entries(r.features).map(([k, v]) => (
                                <div key={k} className="flex justify-between py-0.5">
                                  <span className="text-slate-500">{(FEAT as Record<string, string>)[k] ?? k}</span>
                                  <span className="font-medium">{typeof v === "number" ? v.toFixed(1) : String(v)}</span>
                                </div>
                              ))}
                            </div>
                            <div>
                              <p className="font-semibold text-slate-600 mb-2">Teacher probabilities</p>
                              {r.teacherProbabilities ? Object.entries(r.teacherProbabilities).map(([cls, prob]) => (
                                <div key={cls} className="flex items-center gap-2 py-0.5">
                                  <span className="text-slate-500 w-20">{cls}</span>
                                  <div className="flex-1 h-1.5 bg-slate-200 rounded-full"><div className="h-full bg-accent rounded-full" style={{ width: `${+(prob ?? 0) * 100}%` }} /></div>
                                  <span className="text-slate-600 w-8 text-right">{(+(prob ?? 0) * 100).toFixed(0)}%</span>
                                </div>
                              )) : <span className="text-slate-400">—</span>}
                            </div>
                            <div>
                              <p className="font-semibold text-slate-600 mb-2">Fired rules</p>
                              {r.firedRules.length === 0 ? <span className="text-slate-400">None fired</span>
                                : r.firedRules.map(fr => (
                                  <div key={fr.id} className="flex items-center gap-2 py-0.5">
                                    <span className="font-mono text-slate-400">{fr.id}</span>
                                    <span className="text-slate-600">→ {fr.consequent}</span>
                                    <span className="text-slate-400 ml-auto">{(fr.activation * 100).toFixed(0)}%</span>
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
          </div>
        </Card>
      )}
    </div>
  );
}
