import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../lib/api";
import { Card } from "../../components/Card";
import { CheckCircle, XCircle, Clock } from "lucide-react";

interface ExperimentSummary {
  teacherRuns: Array<{
    runId?: string;
    testMetrics?: { accuracy?: number; highRiskRecall?: number };
    createdAt?: string;
  }>;
  evolutionRuns: Array<{
    runId?: string;
    pareto?: Array<{ objectives?: { teacherAgreement?: number; activeRules?: number } }>;
    createdAt?: string;
  }>;
}

function StatusDot({ ok }: { ok: boolean | null }) {
  if (ok === null) return <Clock size={14} className="text-slate-400" />;
  return ok ? <CheckCircle size={14} className="text-green-500" /> : <XCircle size={14} className="text-red-500" />;
}

const STEPS: [string, string, string][] = [
  ["/dataset", "1", "Validate dataset"],
  ["/teacher", "2", "Train teacher"],
  ["/evolution", "3", "Run NSGA-II"],
  ["/disagreements", "4", "Disagreement analysis"],
  ["/card", "5", "Export card"],
];

export default function DashboardPage() {
  const [apiOk, setApiOk] = useState<boolean | null>(null);
  const [mlOk, setMlOk] = useState<boolean | null>(null);
  const [summary, setSummary] = useState<ExperimentSummary | null>(null);

  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3001/api/v1"}/health/ready`)
      .then((r) => r.json())
      .then((j) => {
        setApiOk(j.data?.ready ?? false);
        setMlOk(j.data?.ml === "ok");
      })
      .catch(() => {
        setApiOk(false);
        setMlOk(false);
      });

    api.experiments()
      .then((ex) => setSummary(ex as unknown as ExperimentSummary))
      .catch(() => {});
  }, []);

  const latestTeacher = summary?.teacherRuns?.[0];
  const latestEvo = summary?.evolutionRuns?.[0];
  const bestPareto = latestEvo?.pareto?.[0];

  return (
    <div className="space-y-6 max-w-5xl">
      <header>
        <h1 className="text-2xl font-semibold text-navy">PaperDoc Overview</h1>
        <p className="text-slate-600 mt-1 max-w-2xl text-sm">
          Distil a neural-network teacher into a printable fuzzy-rulebook card for offline maternal
          health referral triage. Educational research prototype — not for diagnosis.
        </p>
      </header>

      {/* Service status */}
      <div className="flex gap-4 text-sm">
        <div className="flex items-center gap-1.5">
          <StatusDot ok={apiOk} />
          <span className="text-slate-600">API</span>
        </div>
        <div className="flex items-center gap-1.5">
          <StatusDot ok={mlOk} />
          <span className="text-slate-600">ML service</span>
        </div>
      </div>

      {/* Workflow steps */}
      <Card title="Workflow">
        <ol className="space-y-2">
          {STEPS.map(([path, num, label]) => (
            <li key={path} className="flex items-center gap-3">
              <span className="w-6 h-6 rounded-full bg-navy text-white text-xs flex items-center justify-center shrink-0">
                {num}
              </span>
              <Link to={path} className="text-accent underline text-sm">
                {label}
              </Link>
            </li>
          ))}
        </ol>
      </Card>

      {/* Latest experiment metrics */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <p className="text-xs text-slate-500">Teacher runs</p>
          <p className="text-2xl font-semibold text-navy mt-1">{summary?.teacherRuns.length ?? "—"}</p>
        </Card>
        <Card>
          <p className="text-xs text-slate-500">Latest teacher accuracy</p>
          <p className="text-2xl font-semibold text-navy mt-1">
            {latestTeacher?.testMetrics?.accuracy != null
              ? `${(latestTeacher.testMetrics.accuracy * 100).toFixed(1)}%`
              : "—"}
          </p>
        </Card>
        <Card>
          <p className="text-xs text-slate-500">High-risk recall (teacher)</p>
          <p className="text-2xl font-semibold text-accent mt-1">
            {latestTeacher?.testMetrics?.highRiskRecall != null
              ? `${(latestTeacher.testMetrics.highRiskRecall * 100).toFixed(1)}%`
              : "—"}
          </p>
        </Card>
        <Card>
          <p className="text-xs text-slate-500">Best Pareto agreement</p>
          <p className="text-2xl font-semibold text-navy mt-1">
            {bestPareto?.objectives?.teacherAgreement != null
              ? `${(bestPareto.objectives.teacherAgreement * 100).toFixed(1)}%`
              : "—"}
          </p>
        </Card>
      </div>

      {/* Safety note */}
      <Card title="Safety note">
        <p className="text-sm text-slate-600">
          High-risk recall is the primary safety metric. The Pareto frontier shows the cost in
          teacher agreement of each rule removed. Always check high-risk false-negative count before
          selecting a Pareto candidate for the printed card.
        </p>
        <p className="text-xs text-slate-400 mt-2">
          This prototype is not clinically validated. Teacher-student agreement is distillation
          fidelity, not independently verified clinical accuracy.
        </p>
      </Card>
    </div>
  );
}
