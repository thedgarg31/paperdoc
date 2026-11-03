import { useEffect, useState } from "react";
import { api } from "../../lib/api";
import { Card } from "../../components/Card";
import { EmptyState } from "../../components/EmptyState";
import { RefreshCw, FlaskConical, CheckCircle2, AlertTriangle } from "lucide-react";

interface TRun { runId?: string; config?: { hiddenSize?: number; learningRate?: number; epochs?: number; seed?: number }; testMetrics?: { accuracy?: number; macroF1?: number; highRiskRecall?: number }; createdAt?: string }
interface ERun { runId?: string; config?: { popSize?: number; generations?: number; seed?: number }; pareto?: unknown[]; createdAt?: string }

export default function ExperimentsPage() {
  const [data, setData] = useState<{ teacherRuns: TRun[]; evolutionRuns: ERun[] } | null>(null);
  const [loading, setLoading] = useState(false);

  function load() {
    setLoading(true);
    api.experiments().then(d => setData(d as never)).catch(() => setData(null)).finally(() => setLoading(false));
  }
  useEffect(load, []);

  const fmt = (iso?: string) => iso ? new Date(iso).toLocaleString() : "—";

  return (
    <div className="space-y-6 max-w-5xl page-enter">
      <div className="page-header flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center">
            <FlaskConical size={20} className="text-indigo-600" />
          </div>
          <div>
            <h1 className="section-title">Experiment History</h1>
            <p className="text-sm text-slate-500 mt-0.5">All training and evolution runs with configurations and seeds</p>
          </div>
        </div>
        <button onClick={load} disabled={loading} className="btn-secondary">
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Refresh
        </button>
      </div>

      {!data ? (
        <EmptyState message="No experiments yet" description="Train the teacher or run NSGA-II to see results here" />
      ) : (
        <div className="space-y-6">
          <Card title="Teacher Runs" subtitle={`${data.teacherRuns.length} runs`}>
            {data.teacherRuns.length === 0 ? (
              <p className="text-sm text-slate-500">No teacher runs yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-left text-slate-500">
                      {["Run ID", "Config (H/LR/E)", "Accuracy", "Macro F1", "High-Risk Recall", "Seed", "Created"].map(h => (
                        <th key={h} className="py-2.5 pr-4 font-medium">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.teacherRuns.map((r, i) => {
                      const hrr = r.testMetrics?.highRiskRecall;
                      return (
                        <tr key={i} className="border-b border-slate-50 last:border-0 hover:bg-slate-50 transition-colors">
                          <td className="py-2.5 pr-4 font-mono text-slate-500">{String(r.runId ?? "").slice(0, 8)}…</td>
                          <td className="py-2.5 pr-4">{r.config?.hiddenSize} / {r.config?.learningRate} / {r.config?.epochs}</td>
                          <td className="py-2.5 pr-4 font-medium">{r.testMetrics?.accuracy != null ? `${(r.testMetrics.accuracy * 100).toFixed(1)}%` : "—"}</td>
                          <td className="py-2.5 pr-4">{r.testMetrics?.macroF1?.toFixed(3) ?? "—"}</td>
                          <td className="py-2.5 pr-4">
                            <span className={`flex items-center gap-1 ${hrr != null && hrr >= 0.8 ? "text-emerald-700" : hrr != null ? "text-red-600" : "text-slate-400"}`}>
                              {hrr != null && hrr >= 0.8 ? <CheckCircle2 size={11} /> : hrr != null ? <AlertTriangle size={11} /> : null}
                              {hrr != null ? `${(hrr * 100).toFixed(1)}%` : "—"}
                            </span>
                          </td>
                          <td className="py-2.5 pr-4 text-slate-400">{r.config?.seed ?? 42}</td>
                          <td className="py-2.5 text-slate-400">{fmt(r.createdAt)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card title="Evolution Runs" subtitle={`${data.evolutionRuns.length} runs`}>
            {data.evolutionRuns.length === 0 ? (
              <p className="text-sm text-slate-500">No evolution runs yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-left text-slate-500">
                      {["Run ID", "Pop / Gens", "Pareto size", "Seed", "Created"].map(h => (
                        <th key={h} className="py-2.5 pr-4 font-medium">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.evolutionRuns.map((r, i) => (
                      <tr key={i} className="border-b border-slate-50 last:border-0 hover:bg-slate-50 transition-colors">
                        <td className="py-2.5 pr-4 font-mono text-slate-500">{String(r.runId ?? "").slice(0, 8)}…</td>
                        <td className="py-2.5 pr-4">{r.config?.popSize} / {r.config?.generations}</td>
                        <td className="py-2.5 pr-4 font-medium text-accent">{r.pareto?.length ?? "—"}</td>
                        <td className="py-2.5 pr-4 text-slate-400">{r.config?.seed ?? 42}</td>
                        <td className="py-2.5 text-slate-400">{fmt(r.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
