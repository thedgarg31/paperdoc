import { useEffect, useState } from "react";
import { ScatterChart, Scatter, XAxis, YAxis, Tooltip, ResponsiveContainer, ZAxis, CartesianGrid } from "recharts";
import { api, ParetoPoint } from "../../lib/api";
import { Card } from "../../components/Card";
import { EmptyState } from "../../components/EmptyState";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { GitBranch, Play, CheckCircle2 } from "lucide-react";

const schema = z.object({
  popSize: z.coerce.number().int().min(8).max(100),
  generations: z.coerce.number().int().min(3).max(50),
  crossoverProb: z.coerce.number().min(0.5).max(1),
  mutationProb: z.coerce.number().min(0.01).max(0.5),
  seed: z.coerce.number().int(),
});
type Form = z.infer<typeof schema>;

export default function EvolutionPage() {
  const [pareto, setPareto] = useState<ParetoPoint[]>([]);
  const [selected, setSelected] = useState<ParetoPoint | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { register, handleSubmit } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { popSize: 24, generations: 12, crossoverProb: 0.9, mutationProb: 0.12, seed: 42 },
  });

  useEffect(() => {
    const stored = localStorage.getItem("paperdoc_pareto");
    if (stored) { try { setPareto(JSON.parse(stored)); } catch {} }
  }, []);

  const onSubmit = handleSubmit(async (values) => {
    setLoading(true); setError(null);
    try {
      const teacherArtifact = localStorage.getItem("paperdoc_teacher_artifact") ?? undefined;
      const res = await api.runEvolution({ ...values, teacherArtifact });
      setPareto(res.pareto);
      localStorage.setItem("paperdoc_pareto", JSON.stringify(res.pareto));
      localStorage.setItem("paperdoc_evo_run", res.runId);
    } catch (e) { setError(e instanceof Error ? e.message : "Evolution failed"); }
    finally { setLoading(false); }
  });

  function selectCandidate(id: string) {
    const p = pareto.find(x => x.candidateId === id);
    if (p) {
      setSelected(p);
      localStorage.setItem("paperdoc_selected_candidate", JSON.stringify(p));
      localStorage.setItem("paperdoc_rulebook", JSON.stringify(p.rulebook));
    }
  }

  const chartData = pareto.map(p => ({
    rules: p.objectives.activeRules,
    agreement: +(p.objectives.teacherAgreement * 100).toFixed(1),
    conditions: p.objectives.activeConditions,
    id: p.candidateId,
  }));

  return (
    <div className="space-y-6 max-w-5xl page-enter">
      <div className="page-header">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-accent-muted rounded-xl flex items-center justify-center">
            <GitBranch size={20} className="text-accent" />
          </div>
          <div>
            <h1 className="section-title">Evolution Lab</h1>
            <p className="text-sm text-slate-500 mt-0.5">NSGA-II optimises fuzzy rulebooks across 3 objectives — train the teacher first</p>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card title="NSGA-II Configuration" className="lg:col-span-1">
          <form onSubmit={onSubmit} className="space-y-3">
            {[
              { field: "popSize" as const, label: "Population size" },
              { field: "generations" as const, label: "Generations" },
              { field: "crossoverProb" as const, label: "Crossover prob." },
              { field: "mutationProb" as const, label: "Mutation prob." },
              { field: "seed" as const, label: "Random seed" },
            ].map(({ field, label }) => (
              <div key={field}>
                <label className="block text-xs font-medium text-slate-600 mb-1">{label}</label>
                <input className="input-field" type="number" step="any" {...register(field)} />
              </div>
            ))}
            <button type="submit" disabled={loading} className="btn-accent w-full justify-center mt-2"
              style={{ background: loading ? undefined : undefined }}
            >
              <span className="btn-navy w-full justify-center flex items-center gap-2 bg-accent text-white py-2 rounded-lg text-sm font-medium hover:bg-accent-dark disabled:opacity-50 transition-all">
                {loading
                  ? <><span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />Running…</>
                  : <><Play size={14} />Run NSGA-II</>}
              </span>
            </button>
          </form>
          {error && <div className="mt-3 p-3 bg-red-50 border border-red-100 rounded-lg text-xs text-red-700">{error}</div>}
        </Card>

        <Card title="Pareto Frontier" subtitle="Teacher agreement vs. active rule count — click a point to select" className="lg:col-span-2">
          {pareto.length === 0 ? (
            <EmptyState message="Run NSGA-II to see the Pareto frontier" description="Each point is a candidate fuzzy rulebook" />
          ) : (
            <>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart margin={{ top: 10, right: 20, bottom: 30, left: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis type="number" dataKey="rules" name="Rules" tick={{ fontSize: 10 }} tickLine={false}
                      label={{ value: "Active rules", position: "insideBottom", offset: -12, fontSize: 10, fill: "#94a3b8" }} />
                    <YAxis type="number" dataKey="agreement" name="Agreement (%)" domain={[0, 100]} tick={{ fontSize: 10 }} tickLine={false} axisLine={false}
                      label={{ value: "Agreement (%)", angle: -90, position: "insideLeft", fontSize: 10, fill: "#94a3b8" }} />
                    <ZAxis type="number" dataKey="conditions" range={[40, 300]} />
                    <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8, border: "1px solid #e2e8f0" }}
                      formatter={(val, name) => [name === "Agreement (%)" ? `${val}%` : val, name]} />
                    <Scatter data={chartData} fill="#0d9488" fillOpacity={0.8}
                      onClick={d => selectCandidate((d as { id: string }).id)} cursor="pointer" />
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
              <p className="text-xs text-slate-400 mt-2">Bubble size ≈ conditions. Higher agreement + fewer rules = better distillation.</p>
            </>
          )}
        </Card>
      </div>

      {selected && (
        <Card title={`Selected Candidate`} subtitle={`ID: ${selected.candidateId.slice(-12)}`}
          action={<span className="flex items-center gap-1.5 text-xs text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full font-medium"><CheckCircle2 size={11} />Stored</span>}>
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: "Teacher Agreement", value: `${(selected.objectives.teacherAgreement * 100).toFixed(1)}%`, accent: true },
              { label: "Active Rules", value: String(selected.objectives.activeRules), accent: false },
              { label: "Active Conditions", value: String(selected.objectives.activeConditions), accent: false },
            ].map(({ label, value, accent }) => (
              <div key={label} className={`rounded-xl border p-4 text-center ${accent ? "border-accent/30 bg-accent-muted" : "border-slate-100"}`}>
                <p className="text-xs text-slate-500">{label}</p>
                <p className={`text-2xl font-bold mt-1 ${accent ? "text-accent" : "text-navy"}`}>{value}</p>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-400 mt-3">Rulebook saved to localStorage — accessible in Disagreements, Robustness, and Printable Card.</p>
          <details className="mt-3">
            <summary className="text-xs text-accent cursor-pointer font-medium">View rulebook JSON</summary>
            <pre className="text-xs mt-2 max-h-48 overflow-auto bg-slate-50 rounded-lg p-3 border border-slate-100">
              {JSON.stringify(selected.rulebook, null, 2)}
            </pre>
          </details>
        </Card>
      )}

      {pareto.length > 0 && (
        <Card title="All Pareto Candidates" subtitle={`${pareto.length} non-dominated solutions`}>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-left text-slate-500">
                  {["Candidate", "Agreement", "Rules", "Conditions", ""].map(h => (
                    <th key={h} className="py-2 pr-4 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pareto.map(p => (
                  <tr key={p.candidateId}
                    className={`border-b border-slate-50 last:border-0 hover:bg-slate-50 transition-colors ${selected?.candidateId === p.candidateId ? "bg-accent-muted" : ""}`}>
                    <td className="py-2.5 pr-4 font-mono text-slate-600">{p.candidateId.slice(-8)}</td>
                    <td className="py-2.5 pr-4 font-semibold text-accent">{(p.objectives.teacherAgreement * 100).toFixed(1)}%</td>
                    <td className="py-2.5 pr-4">{p.objectives.activeRules}</td>
                    <td className="py-2.5 pr-4">{p.objectives.activeConditions}</td>
                    <td className="py-2.5">
                      <button type="button" onClick={() => selectCandidate(p.candidateId)}
                        className="text-xs text-accent font-medium hover:text-accent-dark transition-colors">
                        {selected?.candidateId === p.candidateId ? "✓ Selected" : "Select"}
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
