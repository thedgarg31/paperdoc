import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../lib/api";
import { Card } from "../../components/Card";
import {
  CheckCircle2, XCircle, Clock, ArrowRight,
  Database, BrainCircuit, GitBranch, FileText,
  TrendingUp, AlertTriangle, Zap, BookOpen
} from "lucide-react";

function StatusPill({ ok }: { ok: boolean | null }) {
  if (ok === null) return (
    <span className="flex items-center gap-1.5 text-xs text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
      <Clock size={11} /> Checking…
    </span>
  );
  return ok ? (
    <span className="flex items-center gap-1.5 text-xs text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full font-medium">
      <CheckCircle2 size={11} /> Online
    </span>
  ) : (
    <span className="flex items-center gap-1.5 text-xs text-red-600 bg-red-50 px-2.5 py-1 rounded-full font-medium">
      <XCircle size={11} /> Offline
    </span>
  );
}

const WORKFLOW = [
  { step: 1, label: "Validate Dataset",    path: "/dataset",      icon: Database,     color: "bg-blue-50 text-blue-600",   desc: "Load and inspect the CSV" },
  { step: 2, label: "Train Teacher",       path: "/teacher",      icon: BrainCircuit, color: "bg-violet-50 text-violet-600", desc: "NumPy neural network" },
  { step: 3, label: "Run NSGA-II",         path: "/evolution",    icon: GitBranch,    color: "bg-accent-muted text-accent", desc: "Evolve fuzzy rulebooks" },
  { step: 4, label: "Export Card",         path: "/card",         icon: FileText,     color: "bg-orange-50 text-orange-600", desc: "Download printable PDF" },
];

export default function DashboardPage() {
  const [apiOk, setApiOk] = useState<boolean | null>(null);
  const [mlOk, setMlOk] = useState<boolean | null>(null);
  const [summary, setSummary] = useState<{
    teacherRuns: Array<{ testMetrics?: { accuracy?: number; highRiskRecall?: number } }>;
    evolutionRuns: Array<{ pareto?: Array<{ objectives?: { teacherAgreement?: number; activeRules?: number } }> }>;
  } | null>(null);

  useEffect(() => {
    const base = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3001/api/v1";
    fetch(`${base}/health/ready`)
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        const mlOk = j?.data?.ml === "ok";
        // Treat API as online when the health payload is reachable; Mongo is optional.
        setApiOk(Boolean(j?.data?.ready) || mlOk || r.ok);
        setMlOk(mlOk);
      })
      .catch(() => { setApiOk(false); setMlOk(false); });

    api.experiments().then(e => setSummary(e as never)).catch(() => {});
  }, []);

  const latestTeacher = summary?.teacherRuns?.[0];
  const latestEvo = summary?.evolutionRuns?.[0];
  const bestPareto = latestEvo?.pareto?.[0];

  return (
    <div className="space-y-8 max-w-6xl page-enter">
      {/* Hero */}
      <div className="relative bg-gradient-to-br from-navy via-navy-light to-navy rounded-2xl p-8 overflow-hidden">
        <div className="absolute inset-0 opacity-10" style={{
          backgroundImage: "radial-gradient(circle at 80% 50%, #0d9488 0%, transparent 60%)"
        }} />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className="text-xs font-semibold text-accent-light bg-accent/20 px-2.5 py-1 rounded-full">
                Research Prototype
              </span>
              <span className="text-xs text-slate-400">Soft Computing & Applications</span>
            </div>
            <h1 className="text-3xl font-bold text-white tracking-tight">PaperDoc</h1>
            <p className="text-slate-300 mt-2 max-w-lg text-sm leading-relaxed">
              Distils a neural network teacher into an interpretable fuzzy rulebook — small enough to print as a one-page referral card for offline maternal health triage.
            </p>
          </div>
          <div className="flex flex-col gap-2 min-w-40">
            <div className="flex items-center justify-between bg-white/10 rounded-lg px-3 py-2">
              <span className="text-xs text-slate-300">API</span>
              <StatusPill ok={apiOk} />
            </div>
            <div className="flex items-center justify-between bg-white/10 rounded-lg px-3 py-2">
              <span className="text-xs text-slate-300">ML Service</span>
              <StatusPill ok={mlOk} />
            </div>
          </div>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Teacher Runs",        value: summary?.teacherRuns.length ?? "—",     icon: BrainCircuit, color: "text-violet-600", bg: "bg-violet-50" },
          { label: "Teacher Accuracy",    value: latestTeacher?.testMetrics?.accuracy != null ? `${(latestTeacher.testMetrics.accuracy * 100).toFixed(1)}%` : "—", icon: TrendingUp, color: "text-blue-600", bg: "bg-blue-50" },
          { label: "High-Risk Recall",    value: latestTeacher?.testMetrics?.highRiskRecall != null ? `${(latestTeacher.testMetrics.highRiskRecall * 100).toFixed(1)}%` : "—", icon: AlertTriangle, color: "text-accent", bg: "bg-accent-muted" },
          { label: "Best Pareto Agreement", value: bestPareto?.objectives?.teacherAgreement != null ? `${(bestPareto.objectives.teacherAgreement * 100).toFixed(1)}%` : "—", icon: Zap, color: "text-orange-600", bg: "bg-orange-50" },
        ].map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className="stat-card">
            <div className="flex items-center gap-3">
              <div className={`w-9 h-9 ${bg} rounded-lg flex items-center justify-center`}>
                <Icon size={16} className={color} />
              </div>
              <div>
                <p className="text-xs text-slate-500">{label}</p>
                <p className="text-xl font-bold text-navy mt-0.5">{value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Workflow */}
      <Card title="Research Workflow" subtitle="Follow these steps in order to complete a full experiment">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-1">
          {WORKFLOW.map(({ step, label, path, icon: Icon, color, desc }) => (
            <Link
              key={path}
              to={path}
              className="group relative flex flex-col gap-3 p-4 rounded-xl border border-slate-100 hover:border-accent/30 hover:shadow-card-hover transition-all duration-200"
            >
              <div className="flex items-center justify-between">
                <div className={`w-9 h-9 ${color} rounded-xl flex items-center justify-center`}>
                  <Icon size={16} strokeWidth={2} />
                </div>
                <span className="text-[10px] font-bold text-slate-300">0{step}</span>
              </div>
              <div>
                <p className="text-sm font-semibold text-navy group-hover:text-accent transition-colors">{label}</p>
                <p className="text-xs text-slate-500 mt-0.5">{desc}</p>
              </div>
              <ArrowRight size={14} className="text-slate-300 group-hover:text-accent group-hover:translate-x-1 transition-all" />
            </Link>
          ))}
        </div>
      </Card>

      {/* Bottom row */}
      <div className="grid lg:grid-cols-2 gap-6">
        <Card title="Key Innovation" subtitle="What makes PaperDoc different">
          <div className="space-y-3 mt-1">
            {[
              ["Pareto Frontier", "Shows the exact cost of each rule removed — no single answer, a full trade-off curve"],
              ["Safety-First", "High-risk false negatives tracked as the primary safety metric, not just accuracy"],
              ["Offline-Ready", "Final card is a printable PDF — no phone, no internet, no app needed"],
              ["From Scratch", "Teacher (NumPy), fuzzy engine (Mamdani), NSGA-II — all implemented without ML libraries"],
            ].map(([title, desc]) => (
              <div key={title} className="flex gap-3">
                <div className="w-1.5 h-1.5 rounded-full bg-accent mt-2 shrink-0" />
                <div>
                  <span className="text-sm font-medium text-navy">{title}</span>
                  <span className="text-xs text-slate-500"> — {desc}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Team" subtitle="Initial ownership allocation">
          <div className="space-y-3 mt-1">
            {[
              { name: "Daksh Garg",     role: "Fuzzy Engine, Full-Stack, PDF Cards",         initials: "DG", color: "bg-violet-100 text-violet-700" },
              { name: "Shriya Dwivedi", role: "Dataset, Preprocessing, Teacher Network",      initials: "SD", color: "bg-blue-100 text-blue-700" },
              { name: "Anant Arora",    role: "NSGA-II, Chromosome, Robustness Evaluation",   initials: "AA", color: "bg-accent-muted text-accent" },
            ].map(({ name, role, initials, color }) => (
              <div key={name} className="flex items-center gap-3">
                <div className={`w-8 h-8 ${color} rounded-full flex items-center justify-center text-xs font-bold shrink-0`}>
                  {initials}
                </div>
                <div>
                  <p className="text-sm font-medium text-navy">{name}</p>
                  <p className="text-xs text-slate-500">{role}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 pt-4 border-t border-slate-100">
            <Link to="/about" className="text-xs text-accent hover:text-accent-dark flex items-center gap-1 font-medium">
              <BookOpen size={12} /> View full documentation
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
