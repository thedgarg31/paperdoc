import { useEffect, useState } from "react";
import { api } from "../../lib/api";
import { Card } from "../../components/Card";
import { EmptyState } from "../../components/EmptyState";
import { RefreshCw } from "lucide-react";

interface TeacherRunSummary {
  runId?: string;
  config?: { hiddenSize?: number; learningRate?: number; epochs?: number; seed?: number };
  testMetrics?: { accuracy?: number; macroF1?: number; highRiskRecall?: number };
  createdAt?: string;
}

interface EvoRunSummary {
  runId?: string;
  config?: { popSize?: number; generations?: number; seed?: number };
  pareto?: unknown[];
  createdAt?: string;
}

export default function ExperimentsPage() {
  const [data, setData] = useState<{ teacherRuns: TeacherRunSummary[]; evolutionRuns: EvoRunSummary[] } | null>(null);
  const [loading, setLoading] = useState(false);

  function load() {
    setLoading(true);
    api.experiments()
      .then((d) => setData(d as unknown as { teacherRuns: TeacherRunSummary[]; evolutionRuns: EvoRunSummary[] }))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  function fmt(iso?: string) {
    if (!iso) return "—";
    return new Date(iso).toLocaleString();
  }

  return (
    <div className="space-y-5 max-w-5xl">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-navy">Experiment History</h1>
          <p className="text-sm text-slate-600 mt-1">All past training and evolution runs with their configurations and seeds.</p>
        </div>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="flex items-center gap-1.5 text-sm border border-slate-300 rounded px-3 py-1.5 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </header>

      {!data ? (
        <EmptyState message="Backend unavailable or no experiments run yet." />
      ) : (
        <>
          <Card title="Teacher runs">
            {data.teacherRuns.length === 0 ? (
              <p className="text-sm text-slate-500">No teacher runs yet. Train the teacher first.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b text-left text-slate-500">
                      <th className="py-2 pr-4">Run ID</th>
                      <th className="py-2 pr-4">Hidden / LR / Epochs</th>
                      <th className="py-2 pr-4">Accuracy</th>
                      <th className="py-2 pr-4">Macro F1</th>
                      <th className="py-2 pr-4">High-risk recall</th>
                      <th className="py-2 pr-4">Seed</th>
                      <th className="py-2">Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.teacherRuns.map((r, i) => (
                      <tr key={i} className="border-b last:border-0 hover:bg-slate-50">
                        <td className="py-2 pr-4 font-mono">{String(r.runId ?? "").slice(0, 8)}…</td>
                        <td className="py-2 pr-4">{r.config?.hiddenSize} / {r.config?.learningRate} / {r.config?.epochs}</td>
                        <td className="py-2 pr-4">{r.testMetrics?.accuracy != null ? `${(r.testMetrics.accuracy * 100).toFixed(1)}%` : "—"}</td>
                        <td className="py-2 pr-4">{r.testMetrics?.macroF1?.toFixed(3) ?? "—"}</td>
                        <td className={`py-2 pr-4 ${r.testMetrics?.highRiskRecall != null && r.testMetrics.highRiskRecall < 0.8 ? "text-red-600 font-semibold" : ""}`}>
                          {r.testMetrics?.highRiskRecall != null ? `${(r.testMetrics.highRiskRecall * 100).toFixed(1)}%` : "—"}
                        </td>
                        <td className="py-2 pr-4">{r.config?.seed ?? 42}</td>
                        <td className="py-2">{fmt(r.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card title="Evolution runs">
            {data.evolutionRuns.length === 0 ? (
              <p className="text-sm text-slate-500">No evolution runs yet. Run NSGA-II from the Evolution Lab.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b text-left text-slate-500">
                      <th className="py-2 pr-4">Run ID</th>
                      <th className="py-2 pr-4">Pop / Gens</th>
                      <th className="py-2 pr-4">Pareto size</th>
                      <th className="py-2 pr-4">Seed</th>
                      <th className="py-2">Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.evolutionRuns.map((r, i) => (
                      <tr key={i} className="border-b last:border-0 hover:bg-slate-50">
                        <td className="py-2 pr-4 font-mono">{String(r.runId ?? "").slice(0, 8)}…</td>
                        <td className="py-2 pr-4">{r.config?.popSize} / {r.config?.generations}</td>
                        <td className="py-2 pr-4">{r.pareto?.length ?? "—"}</td>
                        <td className="py-2 pr-4">{r.config?.seed ?? 42}</td>
                        <td className="py-2">{fmt(r.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
