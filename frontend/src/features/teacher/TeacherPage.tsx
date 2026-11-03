import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { LineChart, Line, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, CartesianGrid } from "recharts";
import { api } from "../../lib/api";
import { Card } from "../../components/Card";
import { EmptyState } from "../../components/EmptyState";
import { BrainCircuit, Play, TrendingUp, AlertTriangle, CheckCircle2 } from "lucide-react";

const schema = z.object({
  hiddenSize: z.coerce.number().int().min(4).max(64),
  learningRate: z.coerce.number().min(0.001).max(1),
  epochs: z.coerce.number().int().min(10).max(500),
});
type Form = z.infer<typeof schema>;

interface Metrics {
  accuracy: number; macroF1: number; macroPrecision: number; macroRecall: number;
  highRiskRecall: number; highRiskFalseNegatives: number; confusionMatrix?: number[][];
}

const CLASSES = ["low risk", "mid risk", "high risk"];

export default function TeacherPage() {
  const { register, handleSubmit, formState: { errors } } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { hiddenSize: 16, learningRate: 0.05, epochs: 120 },
  });
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [history, setHistory] = useState<{ epoch: number; train: number; val: number }[]>([]);
  const [artifact, setArtifact] = useState<string | null>(null);
  const [runId, setRunId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [pastRuns, setPastRuns] = useState<unknown[]>([]);

  useEffect(() => {
    api.teacherRuns().then(setPastRuns).catch(() => {});
    const s = localStorage.getItem("paperdoc_teacher_artifact");
    if (s) setArtifact(s);
  }, []);

  const onSubmit = handleSubmit(async (values) => {
    setLoading(true); setError(null);
    try {
      const res = await api.trainTeacher({ ...values, seed: 42 }) as {
        runId: string; testMetrics: Metrics;
        history: { train_loss: number[]; val_loss: number[] }; artifactPath: string;
      };
      setMetrics(res.testMetrics); setArtifact(res.artifactPath); setRunId(res.runId);
      localStorage.setItem("paperdoc_teacher_artifact", res.artifactPath);
      setHistory(res.history.train_loss.map((t, i) => ({ epoch: i + 1, train: +t.toFixed(4), val: +(res.history.val_loss[i] ?? t).toFixed(4) })));
      setPastRuns(p => [{ runId: res.runId, testMetrics: res.testMetrics }, ...p]);
    } catch (e) { setError(e instanceof Error ? e.message : "Training failed"); }
    finally { setLoading(false); }
  });

  return (
    <div className="space-y-6 max-w-5xl page-enter">
      <div className="page-header">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-violet-100 rounded-xl flex items-center justify-center">
            <BrainCircuit size={20} className="text-violet-600" />
          </div>
          <div>
            <h1 className="section-title">Teacher Model</h1>
            <p className="text-sm text-slate-500 mt-0.5">NumPy neural network trained from scratch — 6 inputs → hidden → 3 risk classes</p>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Config */}
        <Card title="Configuration" className="lg:col-span-1">
          <form onSubmit={onSubmit} className="space-y-4">
            {[
              { field: "hiddenSize" as const, label: "Hidden layer size", hint: "4–64 neurons" },
              { field: "learningRate" as const, label: "Learning rate", hint: "0.001–1.0" },
              { field: "epochs" as const, label: "Epochs", hint: "10–500" },
            ].map(({ field, label, hint }) => (
              <div key={field}>
                <label className="block text-xs font-medium text-slate-600 mb-1">{label}
                  <span className="font-normal text-slate-400 ml-1">({hint})</span>
                </label>
                <input className="input-field" type="number" step="any" {...register(field)} />
                {errors[field] && <p className="text-xs text-red-500 mt-1">{errors[field]?.message}</p>}
              </div>
            ))}
            <button type="submit" disabled={loading} className="btn-navy w-full justify-center mt-2">
              {loading ? (
                <><span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />Training…</>
              ) : (
                <><Play size={14} />Train Teacher</>
              )}
            </button>
          </form>
          {error && <div className="mt-3 p-3 bg-red-50 border border-red-100 rounded-lg text-xs text-red-700">{error}</div>}
          {artifact && !loading && (
            <p className="text-[11px] text-slate-400 mt-3 font-mono truncate">ID: {runId?.slice(0, 8)}…</p>
          )}
        </Card>

        {/* Loss chart */}
        <Card title="Training Loss" subtitle="Train vs validation cross-entropy" className="lg:col-span-2">
          {history.length > 0 ? (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={history} margin={{ top: 5, right: 10, bottom: 5, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="epoch" tick={{ fontSize: 10 }} tickLine={false} />
                  <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8, border: "1px solid #e2e8f0" }} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
                  <Line type="monotone" dataKey="train" name="Train loss" stroke="#0d9488" dot={false} strokeWidth={2} />
                  <Line type="monotone" dataKey="val" name="Val loss" stroke="#8b5cf6" dot={false} strokeWidth={2} strokeDasharray="5 3" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState message="Train the model to see the loss curve" />
          )}
        </Card>
      </div>

      {/* Metrics */}
      {metrics && (
        <div className="grid sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: "Accuracy",        value: `${(metrics.accuracy * 100).toFixed(1)}%`,    highlight: false },
            { label: "Macro F1",        value: metrics.macroF1?.toFixed(3) ?? "—",            highlight: false },
            { label: "Macro Precision", value: metrics.macroPrecision?.toFixed(3) ?? "—",    highlight: false },
            { label: "Macro Recall",    value: metrics.macroRecall?.toFixed(3) ?? "—",        highlight: false },
            { label: "High-Risk Recall",value: `${((metrics.highRiskRecall ?? 0) * 100).toFixed(1)}%`, highlight: true },
            { label: "High-Risk FN",    value: String(metrics.highRiskFalseNegatives ?? "—"), highlight: (metrics.highRiskFalseNegatives ?? 0) > 0 },
          ].map(({ label, value, highlight }) => (
            <div key={label} className={`rounded-xl border p-3 text-center ${highlight ? "border-accent/30 bg-accent-muted" : "border-slate-100 bg-white"}`}>
              <p className="text-[10px] text-slate-500 mb-1">{label}</p>
              <p className={`text-lg font-bold ${highlight ? "text-accent" : "text-navy"}`}>{value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Confusion matrix */}
      {metrics?.confusionMatrix && (
        <Card title="Confusion Matrix" subtitle="Rows = actual class · Columns = predicted class">
          <div className="overflow-x-auto">
            <table className="border-collapse text-xs mx-auto">
              <thead>
                <tr>
                  <th className="p-2 text-slate-400 font-normal" />
                  {CLASSES.map(c => <th key={c} className="p-2 text-slate-600 font-semibold text-center min-w-24">{c}</th>)}
                </tr>
              </thead>
              <tbody>
                {metrics.confusionMatrix.map((row, i) => {
                  const rowTotal = row.reduce((a, b) => a + b, 0);
                  return (
                    <tr key={i}>
                      <td className="p-2 text-slate-600 font-semibold text-right pr-4">{CLASSES[i]}</td>
                      {row.map((val, j) => (
                        <td key={j} className="p-2 text-center rounded-lg" style={{
                          backgroundColor: i === j
                            ? `rgba(13,148,136,${0.1 + 0.8 * (val / (rowTotal || 1))})`
                            : val > 0 ? `rgba(239,68,68,${0.05 + 0.4 * (val / (rowTotal || 1))})` : "transparent"
                        }}>
                          <span className="font-semibold text-sm">{val}</span>
                          {rowTotal > 0 && <span className="block text-[9px] text-slate-500">{((val / rowTotal) * 100).toFixed(0)}%</span>}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-400 mt-3 flex items-center gap-1.5">
            <TrendingUp size={11} /> Diagonal = correct. Green = right. Red = wrong.
          </p>
        </Card>
      )}

      {/* Run history */}
      {pastRuns.length > 0 && (
        <Card title="Run History" subtitle={`${pastRuns.length} training runs`}>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-left text-slate-500">
                  <th className="py-2 pr-4 font-medium">Run ID</th>
                  <th className="py-2 pr-4 font-medium">Accuracy</th>
                  <th className="py-2 font-medium">High-Risk Recall</th>
                </tr>
              </thead>
              <tbody>
                {pastRuns.slice(0, 8).map((r, i) => {
                  const run = r as { runId?: string; testMetrics?: Metrics };
                  const hrr = run.testMetrics?.highRiskRecall;
                  return (
                    <tr key={i} className="border-b border-slate-50 last:border-0 hover:bg-slate-50 transition-colors">
                      <td className="py-2 pr-4 font-mono text-slate-600">{String(run.runId ?? "").slice(0, 8)}…</td>
                      <td className="py-2 pr-4">{run.testMetrics?.accuracy != null ? `${(run.testMetrics.accuracy * 100).toFixed(1)}%` : "—"}</td>
                      <td className="py-2">
                        <span className={`inline-flex items-center gap-1 ${hrr != null && hrr >= 0.8 ? "text-emerald-700" : "text-red-600"}`}>
                          {hrr != null && hrr >= 0.8 ? <CheckCircle2 size={11} /> : <AlertTriangle size={11} />}
                          {hrr != null ? `${(hrr * 100).toFixed(1)}%` : "—"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
