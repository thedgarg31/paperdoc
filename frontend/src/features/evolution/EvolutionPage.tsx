import { useEffect, useState } from "react";
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ZAxis,
  ReferenceLine,
} from "recharts";
import { api, ParetoPoint } from "../../lib/api";
import { Card } from "../../components/Card";
import { EmptyState } from "../../components/EmptyState";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

const schema = z.object({
  popSize: z.coerce.number().int().min(8).max(100),
  generations: z.coerce.number().int().min(3).max(50),
  crossoverProb: z.coerce.number().min(0.5).max(1),
  mutationProb: z.coerce.number().min(0.01).max(0.5),
  seed: z.coerce.number().int(),
});
type Form = z.infer<typeof schema>;

interface HistoryEntry {
  generation: number;
  paretoSize: number;
  bestAgreement: number;
}

export default function EvolutionPage() {
  const [pareto, setPareto] = useState<ParetoPoint[]>([]);
  const [selected, setSelected] = useState<ParetoPoint | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { register, handleSubmit } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { popSize: 24, generations: 12, crossoverProb: 0.9, mutationProb: 0.12, seed: 42 },
  });

  useEffect(() => {
    const stored = localStorage.getItem("paperdoc_pareto");
    if (stored) {
      try {
        setPareto(JSON.parse(stored));
      } catch {}
    }
  }, []);

  const onSubmit = handleSubmit(async (values) => {
    setLoading(true);
    setError(null);
    try {
      const teacherArtifact = localStorage.getItem("paperdoc_teacher_artifact") ?? undefined;
      const res = await api.runEvolution({ ...values, teacherArtifact });
      setPareto(res.pareto);
      setHistory((res as unknown as { history: HistoryEntry[] }).history ?? []);
      localStorage.setItem("paperdoc_pareto", JSON.stringify(res.pareto));
      localStorage.setItem("paperdoc_evo_run", res.runId);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Evolution failed");
    } finally {
      setLoading(false);
    }
  });

  const chartData = pareto.map((p) => ({
    rules: p.objectives.activeRules,
    agreement: +(p.objectives.teacherAgreement * 100).toFixed(1),
    conditions: p.objectives.activeConditions,
    id: p.candidateId,
  }));

  function selectCandidate(id: string) {
    const p = pareto.find((x) => x.candidateId === id);
    if (p) {
      setSelected(p);
      localStorage.setItem("paperdoc_selected_candidate", JSON.stringify(p));
      localStorage.setItem("paperdoc_rulebook", JSON.stringify(p.rulebook));
    }
  }

  return (
    <div className="space-y-5 max-w-4xl">
      <header>
        <h1 className="text-2xl font-semibold text-navy">Evolution Lab</h1>
        <p className="text-sm text-slate-600 mt-1">
          NSGA-II optimises the fuzzy rulebook for three objectives simultaneously: maximise teacher
          agreement, minimise active rules, minimise active conditions. Train the teacher first.
        </p>
      </header>

      <Card title="NSGA-II configuration">
        <form onSubmit={onSubmit} className="grid sm:grid-cols-2 gap-4 text-sm">
          {[
            { field: "popSize" as const, label: "Population size", type: "number" },
            { field: "generations" as const, label: "Generations", type: "number" },
            { field: "crossoverProb" as const, label: "Crossover probability", type: "number" },
            { field: "mutationProb" as const, label: "Mutation probability", type: "number" },
            { field: "seed" as const, label: "Random seed", type: "number" },
          ].map(({ field, label, type }) => (
            <label key={field} className="flex flex-col gap-1">
              {label}
              <input
                className="border rounded px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-accent"
                type={type}
                step="any"
                {...register(field)}
              />
            </label>
          ))}
          <button
            type="submit"
            disabled={loading}
            className="sm:col-span-2 bg-navy text-white py-2 rounded text-sm font-medium hover:bg-navy-light disabled:opacity-50 transition-colors"
          >
            {loading ? "Running NSGA-II…" : "Run NSGA-II"}
          </button>
        </form>
        {error && <p className="text-red-600 text-sm mt-3 bg-red-50 p-2 rounded">{error}</p>}
      </Card>

      {pareto.length === 0 ? (
        <EmptyState message="Run NSGA-II to see the Pareto frontier. Each point is a rulebook candidate." />
      ) : (
        <Card title="Pareto frontier — teacher agreement vs. rule count">
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 20, bottom: 30, left: 10 }}>
                <XAxis
                  type="number"
                  dataKey="rules"
                  name="Active rules"
                  label={{ value: "Active rules", position: "insideBottom", offset: -10, fontSize: 11 }}
                  tick={{ fontSize: 11 }}
                />
                <YAxis
                  type="number"
                  dataKey="agreement"
                  name="Teacher agreement (%)"
                  domain={[0, 100]}
                  label={{ value: "Teacher agreement (%)", angle: -90, position: "insideLeft", fontSize: 11 }}
                  tick={{ fontSize: 11 }}
                />
                <ZAxis type="number" dataKey="conditions" range={[40, 400]} name="Conditions" />
                <Tooltip
                  cursor={{ strokeDasharray: "3 3" }}
                  formatter={(val, name) =>
                    name === "Teacher agreement (%)" ? `${val}%` : val
                  }
                />
                <ReferenceLine y={80} stroke="#e2e8f0" strokeDasharray="4 2" />
                <Scatter
                  data={chartData}
                  fill="#0d9488"
                  fillOpacity={0.75}
                  onClick={(d) => selectCandidate((d as { id: string }).id)}
                  cursor="pointer"
                />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-slate-500 mt-2">
            Bubble size ≈ total conditions. Click a point to select a candidate and store its rulebook.
            Higher agreement + fewer rules = better distillation quality.
          </p>
        </Card>
      )}

      {selected && (
        <Card title={`Selected: ${selected.candidateId.slice(-8)}`}>
          <div className="grid sm:grid-cols-3 gap-3 text-sm">
            <div className="rounded border p-3">
              <p className="text-xs text-slate-500">Teacher agreement</p>
              <p className="text-xl font-semibold text-accent mt-0.5">
                {(selected.objectives.teacherAgreement * 100).toFixed(1)}%
              </p>
            </div>
            <div className="rounded border p-3">
              <p className="text-xs text-slate-500">Active rules</p>
              <p className="text-xl font-semibold text-navy mt-0.5">{selected.objectives.activeRules}</p>
            </div>
            <div className="rounded border p-3">
              <p className="text-xs text-slate-500">Active conditions</p>
              <p className="text-xl font-semibold text-navy mt-0.5">{selected.objectives.activeConditions}</p>
            </div>
          </div>
          <p className="text-xs text-slate-400 mt-3">
            Rulebook stored for Disagreement Analysis, Robustness Lab, and Printable Card.
          </p>
          <details className="mt-3">
            <summary className="text-xs text-accent cursor-pointer">View rulebook JSON</summary>
            <pre className="text-xs mt-2 max-h-48 overflow-auto bg-slate-50 p-2 rounded">
              {JSON.stringify(selected.rulebook, null, 2)}
            </pre>
          </details>
        </Card>
      )}

      {pareto.length > 0 && (
        <Card title="All Pareto candidates">
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b text-left text-slate-500">
                  <th className="py-2 pr-3">Candidate</th>
                  <th className="py-2 pr-3">Agreement</th>
                  <th className="py-2 pr-3">Rules</th>
                  <th className="py-2 pr-3">Conditions</th>
                  <th className="py-2">Action</th>
                </tr>
              </thead>
              <tbody>
                {pareto.map((p) => (
                  <tr
                    key={p.candidateId}
                    className={`border-b last:border-0 hover:bg-slate-50 ${selected?.candidateId === p.candidateId ? "bg-teal-50" : ""}`}
                  >
                    <td className="py-2 pr-3 font-mono">{p.candidateId.slice(-8)}</td>
                    <td className="py-2 pr-3">{(p.objectives.teacherAgreement * 100).toFixed(1)}%</td>
                    <td className="py-2 pr-3">{p.objectives.activeRules}</td>
                    <td className="py-2 pr-3">{p.objectives.activeConditions}</td>
                    <td className="py-2">
                      <button
                        type="button"
                        onClick={() => selectCandidate(p.candidateId)}
                        className="text-accent underline"
                      >
                        Select
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
