import { useState } from "react";
import { Card } from "../../components/Card";
import { EmptyState } from "../../components/EmptyState";
import { Shield, Play, TrendingDown, TrendingUp, Minus } from "lucide-react";

const BASE = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3001/api/v1";

interface Result {
  sigmaFraction: number;
  teacherStudentAgreementClean: number; teacherStudentAgreementNoisy: number;
  studentHighRiskRecallClean: number; studentHighRiskRecallNoisy: number;
  studentMetricsClean: { accuracy: number; macroF1: number };
  studentMetricsNoisy: { accuracy: number; macroF1: number };
}

function DeltaCard({ label, clean, noisy }: { label: string; clean: number; noisy: number }) {
  const delta = noisy - clean;
  const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
  const Icon = delta < -0.02 ? TrendingDown : delta > 0.02 ? TrendingUp : Minus;
  const color = delta < -0.02 ? "text-red-500" : delta > 0.02 ? "text-emerald-600" : "text-slate-400";
  return (
    <div className="bg-slate-50 border border-slate-100 rounded-xl p-4">
      <p className="text-xs font-medium text-slate-500 mb-3">{label}</p>
      <div className="flex items-end gap-3">
        <div>
          <p className="text-[10px] text-slate-400">Clean</p>
          <p className="text-xl font-bold text-navy">{pct(clean)}</p>
        </div>
        <Icon size={16} className={`${color} mb-1`} />
        <div>
          <p className="text-[10px] text-slate-400">Noisy</p>
          <p className="text-xl font-bold text-navy">{pct(noisy)}</p>
        </div>
        <div className="ml-auto text-right">
          <p className="text-[10px] text-slate-400">Delta</p>
          <p className={`text-sm font-bold ${color}`}>{delta >= 0 ? "+" : ""}{pct(delta)}</p>
        </div>
      </div>
    </div>
  );
}

export default function RobustnessPage() {
  const [result, setResult] = useState<Result | null>(null);
  const [sigma, setSigma] = useState(0.05);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function run() {
    setError(null);
    const splitDir = localStorage.getItem("paperdoc_split_dir");
    const teacherArtifact = localStorage.getItem("paperdoc_teacher_artifact");
    const rulebook = localStorage.getItem("paperdoc_rulebook");
    if (!splitDir || !teacherArtifact || !rulebook) {
      setError("Complete dataset, teacher, and rulebook steps first."); return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${BASE}/analysis/robustness`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ splitDir, teacherArtifact, rulebook: JSON.parse(rulebook), sigmaFraction: sigma }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message ?? "Failed");
      setResult(json.data);
    } catch (e) { setError(e instanceof Error ? e.message : "Failed"); }
    finally { setLoading(false); }
  }

  return (
    <div className="space-y-6 max-w-3xl page-enter">
      <div className="page-header">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center">
            <Shield size={20} className="text-slate-600" />
          </div>
          <div>
            <h1 className="section-title">Robustness Lab</h1>
            <p className="text-sm text-slate-500 mt-0.5">Synthetic noise stress test — not proof of real device robustness</p>
          </div>
        </div>
      </div>

      <Card title="Noise Configuration">
        <div className="space-y-4">
          <div>
            <div className="flex justify-between text-xs mb-2">
              <label className="font-medium text-slate-600">Sigma fraction</label>
              <span className="font-bold text-navy">{(sigma * 100).toFixed(0)}% of feature magnitude</span>
            </div>
            <input type="range" min="0.01" max="0.20" step="0.01" value={sigma}
              onChange={e => setSigma(+e.target.value)}
              className="w-full h-2 rounded-full appearance-none bg-slate-200 accent-teal-600 cursor-pointer" />
            <div className="flex justify-between text-[10px] text-slate-400 mt-1">
              <span>1% (minimal)</span><span>10% (moderate)</span><span>20% (severe)</span>
            </div>
          </div>
          <button onClick={run} disabled={loading} className="btn-navy">
            {loading ? <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Play size={14} />}
            Run Noise Experiment
          </button>
        </div>
        {error && <div className="mt-3 p-3 bg-red-50 border border-red-100 rounded-lg text-xs text-red-700">{error}</div>}
      </Card>

      {!result && !loading && <EmptyState message="Run the noise experiment to test stability" description="Gaussian noise is added to raw feature values to simulate measurement error" />}

      {result && (
        <>
          <div className="grid sm:grid-cols-2 gap-4">
            <DeltaCard label="Teacher–Student Agreement" clean={result.teacherStudentAgreementClean} noisy={result.teacherStudentAgreementNoisy} />
            <DeltaCard label="Student High-Risk Recall" clean={result.studentHighRiskRecallClean} noisy={result.studentHighRiskRecallNoisy} />
            <DeltaCard label="Student Accuracy" clean={result.studentMetricsClean?.accuracy ?? 0} noisy={result.studentMetricsNoisy?.accuracy ?? 0} />
            <DeltaCard label="Student Macro F1" clean={result.studentMetricsClean?.macroF1 ?? 0} noisy={result.studentMetricsNoisy?.macroF1 ?? 0} />
          </div>
          <Card title="Interpretation">
            <div className="space-y-2 text-sm text-slate-600">
              <p>Noise level: <span className="font-semibold text-navy">{(result.sigmaFraction * 100).toFixed(0)}%</span> of each feature's magnitude</p>
              <p>{result.studentHighRiskRecallClean - result.studentHighRiskRecallNoisy > 0.05
                ? "⚠️ High-risk recall drops significantly with noise — the rulebook is sensitive to measurement error."
                : "✅ High-risk recall is relatively stable under this noise level."}</p>
              <p className="text-xs text-slate-400 mt-2 pt-2 border-t border-slate-100">
                Noise applies only to fuzzy student inputs (raw values). The teacher uses pre-scaled features so its outputs are unchanged. This models measurement imprecision not captured in normalisation.
              </p>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
