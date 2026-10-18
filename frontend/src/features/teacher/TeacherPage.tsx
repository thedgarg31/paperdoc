import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { api } from "../../lib/api";
import { Card } from "../../components/Card";
import { EmptyState } from "../../components/EmptyState";

const schema = z.object({
  hiddenSize: z.coerce.number().int().min(4).max(64),
  learningRate: z.coerce.number().min(0.001).max(1),
  epochs: z.coerce.number().int().min(10).max(500),
});
type Form = z.infer<typeof schema>;

interface TeacherMetrics {
  accuracy: number;
  macroF1: number;
  macroPrecision: number;
  macroRecall: number;
  highRiskRecall: number;
  highRiskFalseNegatives: number;
  confusionMatrix?: number[][];
}

const CLASSES = ["low risk", "mid risk", "high risk"];

function MetricBadge({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className={`rounded border p-3 text-center ${highlight ? "border-accent bg-teal-50" : "border-slate-200"}`}>
      <p className="text-xs text-slate-500 mb-1">{label}</p>
      <p className={`text-lg font-semibold ${highlight ? "text-accent" : "text-navy"}`}>{value}</p>
    </div>
  );
}

function ConfusionMatrix({ matrix }: { matrix: number[][] }) {
  const maxVal = Math.max(...matrix.flat());
  return (
    <div>
      <p className="text-xs text-slate-500 mb-2">
        Rows = actual class, columns = predicted class.
      </p>
      <table className="border-collapse text-xs">
        <thead>
          <tr>
            <th className="p-2" />
            {CLASSES.map((c) => (
              <th key={c} className="p-2 text-slate-600 font-medium">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {matrix.map((row, i) => (
            <tr key={i}>
              <td className="p-2 text-slate-600 font-medium text-right">{CLASSES[i]}</td>
              {row.map((val, j) => (
                <td
                  key={j}
                  className="p-2 text-center rounded"
                  style={{
                    backgroundColor:
                      i === j
                        ? `rgba(13,148,136,${0.15 + 0.7 * (val / (maxVal || 1))})`
                        : val > 0
                        ? `rgba(239,68,68,${0.1 + 0.5 * (val / (maxVal || 1))})`
                        : "transparent",
                  }}
                >
                  {val}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function TeacherPage() {
  const { register, handleSubmit, formState: { errors } } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { hiddenSize: 16, learningRate: 0.05, epochs: 120 },
  });
  const [metrics, setMetrics] = useState<TeacherMetrics | null>(null);
  const [history, setHistory] = useState<{ epoch: number; train: number; val: number }[]>([]);
  const [artifact, setArtifact] = useState<string | null>(null);
  const [runId, setRunId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [pastRuns, setPastRuns] = useState<unknown[]>([]);

  useEffect(() => {
    api.teacherRuns().then(setPastRuns).catch(() => {});
    const stored = localStorage.getItem("paperdoc_teacher_artifact");
    if (stored) setArtifact(stored);
  }, []);

  const onSubmit = handleSubmit(async (values) => {
    setLoading(true);
    setError(null);
    try {
      const res = (await api.trainTeacher({ ...values, seed: 42 })) as {
        runId: string;
        testMetrics: TeacherMetrics;
        history: { train_loss: number[]; val_loss: number[] };
        artifactPath: string;
      };
      setMetrics(res.testMetrics);
      setArtifact(res.artifactPath);
      setRunId(res.runId);
      localStorage.setItem("paperdoc_teacher_artifact", res.artifactPath);
      const chart = res.history.train_loss.map((t, i) => ({
        epoch: i + 1,
        train: +t.toFixed(4),
        val: +(res.history.val_loss[i] ?? t).toFixed(4),
      }));
      setHistory(chart);
      setPastRuns((prev) => [{ runId: res.runId, testMetrics: res.testMetrics }, ...prev]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Training failed");
    } finally {
      setLoading(false);
    }
  });

  return (
    <div className="space-y-5 max-w-4xl">
      <header>
        <h1 className="text-2xl font-semibold text-navy">Teacher Model</h1>
        <p className="text-sm text-slate-600 mt-1">
          Train a NumPy neural network from scratch. The teacher's predictions are the reference
          for NSGA-II distillation. Not a clinically validated predictor.
        </p>
      </header>

      <Card title="Training configuration">
        <form onSubmit={onSubmit} className="grid sm:grid-cols-3 gap-4 text-sm">
          <label className="flex flex-col gap-1">
            Hidden layer size
            <input
              className="border rounded px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-accent"
              type="number"
              {...register("hiddenSize")}
            />
            {errors.hiddenSize && (
              <span className="text-red-500 text-xs">{errors.hiddenSize.message}</span>
            )}
          </label>
          <label className="flex flex-col gap-1">
            Learning rate
            <input
              className="border rounded px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-accent"
              step="0.005"
              type="number"
              {...register("learningRate")}
            />
          </label>
          <label className="flex flex-col gap-1">
            Epochs
            <input
              className="border rounded px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-accent"
              type="number"
              {...register("epochs")}
            />
          </label>
          <button
            type="submit"
            disabled={loading}
            className="sm:col-span-3 bg-navy text-white py-2 rounded text-sm font-medium hover:bg-navy-light disabled:opacity-50 transition-colors"
          >
            {loading ? "Training…" : "Train teacher"}
          </button>
        </form>
        {error ? (
          <p className="text-red-600 text-sm mt-3 bg-red-50 rounded p-2">{error}</p>
        ) : null}
        {artifact && !loading && (
          <p className="text-xs text-slate-400 mt-2">
            Artifact saved. Run ID: <code>{runId ?? "—"}</code>
          </p>
        )}
      </Card>

      {history.length > 0 && (
        <Card title="Training & validation loss">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={history}>
                <XAxis dataKey="epoch" tick={{ fontSize: 11 }} label={{ value: "Epoch", position: "insideBottom", offset: -2, fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="train" name="Train loss" stroke="#0d9488" dot={false} strokeWidth={2} />
                <Line type="monotone" dataKey="val" name="Val loss" stroke="#1e293b" dot={false} strokeWidth={2} strokeDasharray="4 2" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}

      {metrics ? (
        <>
          <Card title="Test set metrics">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <MetricBadge label="Accuracy" value={`${(metrics.accuracy * 100).toFixed(1)}%`} />
              <MetricBadge label="Macro F1" value={metrics.macroF1?.toFixed(3) ?? "—"} />
              <MetricBadge label="Macro Precision" value={metrics.macroPrecision?.toFixed(3) ?? "—"} />
              <MetricBadge label="Macro Recall" value={metrics.macroRecall?.toFixed(3) ?? "—"} />
              <MetricBadge label="High-risk recall" value={`${((metrics.highRiskRecall ?? 0) * 100).toFixed(1)}%`} highlight />
              <MetricBadge
                label="High-risk false negatives"
                value={String(metrics.highRiskFalseNegatives ?? "—")}
                highlight={!!metrics.highRiskFalseNegatives && metrics.highRiskFalseNegatives > 0}
              />
            </div>
            <p className="text-xs text-slate-400 mt-3">
              High-risk recall is the primary safety metric. False negatives on the high-risk class are the most dangerous errors.
            </p>
          </Card>

          {metrics.confusionMatrix && (
            <Card title="Confusion matrix">
              <ConfusionMatrix matrix={metrics.confusionMatrix} />
            </Card>
          )}
        </>
      ) : !loading ? (
        <EmptyState message="Train the teacher to see metrics and the loss history chart." />
      ) : null}

      {pastRuns.length > 0 && (
        <Card title="Run history">
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b text-left text-slate-500">
                  <th className="py-2 pr-4">Run ID</th>
                  <th className="py-2 pr-4">Accuracy</th>
                  <th className="py-2 pr-4">High-risk recall</th>
                </tr>
              </thead>
              <tbody>
                {pastRuns.slice(0, 10).map((r: unknown, i) => {
                  const run = r as { runId?: string; testMetrics?: TeacherMetrics };
                  return (
                    <tr key={i} className="border-b last:border-0 hover:bg-slate-50">
                      <td className="py-2 pr-4 font-mono">{String(run.runId ?? "").slice(0, 8)}…</td>
                      <td className="py-2 pr-4">{run.testMetrics?.accuracy != null ? `${(run.testMetrics.accuracy * 100).toFixed(1)}%` : "—"}</td>
                      <td className="py-2 pr-4">{run.testMetrics?.highRiskRecall != null ? `${(run.testMetrics.highRiskRecall * 100).toFixed(1)}%` : "—"}</td>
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
