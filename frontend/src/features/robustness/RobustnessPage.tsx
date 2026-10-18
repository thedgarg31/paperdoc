import { useState } from "react";
import { Card } from "../../components/Card";
import { EmptyState } from "../../components/EmptyState";

const BASE = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3001/api/v1";

interface RobustnessResult {
  sigmaFraction: number;
  teacherStudentAgreementClean: number;
  teacherStudentAgreementNoisy: number;
  studentHighRiskRecallClean: number;
  studentHighRiskRecallNoisy: number;
  studentMetricsClean: { accuracy: number; macroF1: number };
  studentMetricsNoisy: { accuracy: number; macroF1: number };
}

function DeltaBadge({ label, clean, noisy }: { label: string; clean: number; noisy: number }) {
  const delta = noisy - clean;
  const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
  return (
    <div className="border rounded p-3 text-sm">
      <p className="text-xs text-slate-500 mb-1">{label}</p>
      <div className="flex items-baseline gap-2">
        <span className="font-semibold text-navy">{pct(clean)}</span>
        <span className="text-slate-400">→</span>
        <span className="font-semibold text-navy">{pct(noisy)}</span>
        <span className={`text-xs ml-auto ${delta < -0.02 ? "text-red-500" : "text-slate-400"}`}>
          {delta >= 0 ? "+" : ""}{pct(delta)}
        </span>
      </div>
      <p className="text-[10px] text-slate-400 mt-0.5">clean → noisy</p>
    </div>
  );
}

export default function RobustnessPage() {
  const [result, setResult] = useState<RobustnessResult | null>(null);
  const [sigma, setSigma] = useState(0.05);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function run() {
    setError(null);
    const splitDir = localStorage.getItem("paperdoc_split_dir");
    const teacherArtifact = localStorage.getItem("paperdoc_teacher_artifact");
    const rulebook = localStorage.getItem("paperdoc_rulebook");
    if (!splitDir || !teacherArtifact || !rulebook) {
      setError("Complete dataset, teacher, and rulebook steps first.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${BASE}/analysis/robustness`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          splitDir,
          teacherArtifact,
          rulebook: JSON.parse(rulebook),
          sigmaFraction: sigma,
        }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message ?? "Failed");
      setResult(json.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Robustness test failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5 max-w-3xl">
      <header>
        <h1 className="text-2xl font-semibold text-navy">Robustness Lab</h1>
        <p className="text-sm text-slate-600 mt-1">
          Adds synthetic Gaussian noise to numeric measurements to stress-test the fuzzy student. This is
          not proof of real-world device robustness — it is a controlled sensitivity experiment.
        </p>
      </header>

      <Card title="Configuration">
        <div className="flex items-center gap-4 text-sm">
          <label className="flex flex-col gap-1 flex-1">
            Noise sigma fraction
            <input
              type="range"
              min="0.01"
              max="0.20"
              step="0.01"
              value={sigma}
              onChange={(e) => setSigma(+e.target.value)}
              className="accent-teal-600"
            />
            <span className="text-xs text-slate-500">{(sigma * 100).toFixed(0)}% of feature magnitude</span>
          </label>
          <button
            type="button"
            onClick={run}
            disabled={loading}
            className="self-end bg-navy text-white px-5 py-2 rounded text-sm font-medium hover:bg-navy-light disabled:opacity-50 transition-colors"
          >
            {loading ? "Running…" : "Run experiment"}
          </button>
        </div>
        {error && <p className="text-red-600 text-sm mt-3 bg-red-50 p-2 rounded">{error}</p>}
      </Card>

      {!result && !loading ? (
        <EmptyState message="Run the noise experiment to see how the fuzzy student responds to measurement perturbations." />
      ) : result ? (
        <>
          <Card title="Before vs. after noise">
            <div className="grid sm:grid-cols-2 gap-3">
              <DeltaBadge
                label="Teacher–student agreement"
                clean={result.teacherStudentAgreementClean}
                noisy={result.teacherStudentAgreementNoisy}
              />
              <DeltaBadge
                label="Student high-risk recall"
                clean={result.studentHighRiskRecallClean}
                noisy={result.studentHighRiskRecallNoisy}
              />
              <DeltaBadge
                label="Student accuracy"
                clean={result.studentMetricsClean?.accuracy ?? 0}
                noisy={result.studentMetricsNoisy?.accuracy ?? 0}
              />
              <DeltaBadge
                label="Student macro F1"
                clean={result.studentMetricsClean?.macroF1 ?? 0}
                noisy={result.studentMetricsNoisy?.macroF1 ?? 0}
              />
            </div>
          </Card>
          <Card title="Interpretation">
            <p className="text-sm text-slate-600">
              Sigma fraction = {(result.sigmaFraction * 100).toFixed(0)}%.{" "}
              {result.studentHighRiskRecallClean - result.studentHighRiskRecallNoisy > 0.05
                ? "High-risk recall drops significantly with noise — the rulebook is sensitive to measurement error."
                : "High-risk recall is relatively stable under this noise level."}
            </p>
            <p className="text-xs text-slate-400 mt-2">
              Noise is applied only to fuzzy student inputs (raw feature values). The teacher's scaled
              inputs are unchanged in this experiment. This models measurement noise not captured in the
              teacher's normalisation.
            </p>
          </Card>
        </>
      ) : null}
    </div>
  );
}
