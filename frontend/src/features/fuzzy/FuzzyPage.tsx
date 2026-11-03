import { useEffect, useState } from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { api } from "../../lib/api";
import { Card } from "../../components/Card";
import { EmptyState } from "../../components/EmptyState";
import { Layers, Play } from "lucide-react";

const BASE = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3001/api/v1";
const FEATURES = ["Age", "SystolicBP", "DiastolicBP", "BS", "BodyTemp", "HeartRate"];
const TERMS = ["low", "normal", "high"];
const COLORS: Record<string, string> = { low: "#60a5fa", normal: "#34d399", high: "#f87171" };

interface MfSpec { type: string; params: number[] }
interface Rulebook {
  membershipFunctions: Record<string, Record<string, MfSpec>>;
  rules: Array<{ id: string; enabled: boolean; antecedents: Record<string, string | null>; consequent: string }>;
}

function tri(x: number, a: number, b: number, c: number) {
  if (x <= a || x >= c) return 0;
  if (x < b) return b === a ? 0 : (x - a) / (b - a);
  return c === b ? 0 : (c - x) / (c - b);
}
function trap(x: number, a: number, b: number, c: number, d: number) {
  if (x <= a || x >= d) return 0;
  if (b <= x && x <= c) return 1;
  if (x < b) return b === a ? 1 : (x - a) / (b - a);
  return d === c ? 1 : (d - x) / (d - c);
}

function MfChart({ mfs }: { mfs: Record<string, MfSpec> }) {
  const allParams = Object.values(mfs).flatMap(m => m.params);
  if (!allParams.length) return null;
  const lo = Math.min(...allParams) - 2, hi = Math.max(...allParams) + 2;
  const xs = Array.from({ length: 60 }, (_, i) => lo + (i * (hi - lo)) / 59);
  const data = xs.map(x => {
    const row: Record<string, number> = { x: +x.toFixed(1) };
    for (const [term, spec] of Object.entries(mfs)) {
      const p = spec.params;
      row[term] = spec.type === "tri" ? tri(x, p[0], p[1], p[2]) : trap(x, p[0], p[1], p[2], p[3]);
    }
    return row;
  });
  return (
    <div className="h-28">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <XAxis dataKey="x" tick={{ fontSize: 8 }} tickLine={false} />
          <YAxis domain={[0, 1]} tick={{ fontSize: 8 }} tickLine={false} axisLine={false} width={20} />
          <Tooltip contentStyle={{ fontSize: 10, borderRadius: 6 }} />
          {TERMS.filter(t => mfs[t]).map(t => (
            <Line key={t} type="monotone" dataKey={t} stroke={COLORS[t]} dot={false} strokeWidth={1.5} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

const SAMPLE_DEFAULTS = { Age: 32, SystolicBP: 138, DiastolicBP: 88, BS: 9.5, BodyTemp: 99, HeartRate: 92 };

export default function FuzzyPage() {
  const [rulebook, setRulebook] = useState<Rulebook | null>(null);
  const [sample, setSample] = useState<Record<string, unknown> | null>(null);
  const [vals, setVals] = useState(SAMPLE_DEFAULTS);
  const [error, setError] = useState<string | null>(null);
  const [inferring, setInferring] = useState(false);

  useEffect(() => {
    api.defaultRulebook().then(rb => {
      setRulebook(rb as unknown as Rulebook);
      localStorage.setItem("paperdoc_rulebook", JSON.stringify(rb));
    }).catch(() => setError("Could not load default rulebook. Start the backend."));
  }, []);

  async function runSample() {
    if (!rulebook) return;
    setInferring(true); setError(null);
    try {
      const res = await fetch(`${BASE}/fuzzy/evaluate`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ features: vals, rulebook }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message ?? "Failed");
      setSample(json.data);
    } catch (e) { setError(e instanceof Error ? e.message : "Inference failed"); }
    finally { setInferring(false); }
  }

  const riskColor = (pred: string) =>
    pred === "high risk" ? "bg-red-100 text-red-700 border-red-200" :
    pred === "mid risk" ? "bg-amber-100 text-amber-700 border-amber-200" :
    "bg-emerald-100 text-emerald-700 border-emerald-200";

  return (
    <div className="space-y-6 max-w-5xl page-enter">
      <div className="page-header">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-purple-50 rounded-xl flex items-center justify-center">
            <Layers size={20} className="text-purple-600" />
          </div>
          <div>
            <h1 className="section-title">Fuzzy Rulebook Builder</h1>
            <p className="text-sm text-slate-500 mt-0.5">Mamdani inference engine — triangular/trapezoidal membership functions</p>
          </div>
        </div>
      </div>

      {!rulebook && !error && <EmptyState message="Loading default rulebook…" />}
      {error && !rulebook && <div className="p-4 bg-red-50 border border-red-100 rounded-xl text-sm text-red-700">{error}</div>}

      {rulebook && (
        <>
          <Card title="Membership Functions" subtitle="How each feature maps to linguistic terms (low / normal / high)">
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-1">
              {FEATURES.map(feat => (
                <div key={feat} className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                  <p className="text-xs font-semibold text-slate-700 mb-2">{feat}</p>
                  <MfChart mfs={rulebook.membershipFunctions[feat] ?? {}} />
                  <div className="flex gap-3 mt-2">
                    {TERMS.filter(t => rulebook.membershipFunctions[feat]?.[t]).map(t => (
                      <span key={t} className="flex items-center gap-1 text-[10px] text-slate-500">
                        <span className="w-2.5 h-0.5 rounded-full inline-block" style={{ backgroundColor: COLORS[t] }} />
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <div className="grid lg:grid-cols-2 gap-6">
            <Card title="Active Rules" subtitle={`${rulebook.rules.filter(r => r.enabled).length} of ${rulebook.rules.length} rules enabled`}>
              <div className="space-y-1.5 max-h-72 overflow-y-auto">
                {rulebook.rules.map(rule => (
                  <div key={rule.id}
                    className={`text-xs py-2 px-3 rounded-lg flex items-start gap-2 ${rule.enabled ? "bg-slate-50 border border-slate-100" : "opacity-40 line-through bg-slate-50"}`}>
                    <span className="font-mono text-slate-400 shrink-0 mt-0.5">{rule.id}</span>
                    <span className="text-slate-600">
                      IF {Object.entries(rule.antecedents).filter(([, v]) => v).map(([k, v]) => `${k}=${v}`).join(" AND ")}
                    </span>
                    <span className="ml-auto shrink-0">
                      <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold ${
                        rule.consequent === "high risk" ? "bg-red-100 text-red-700" :
                        rule.consequent === "mid risk" ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700"}`}>
                        {rule.consequent}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            </Card>

            <Card title="Sample Inference" subtitle="Try the fuzzy engine with custom inputs">
              <div className="grid grid-cols-2 gap-2 mb-4">
                {Object.entries(vals).map(([k, v]) => (
                  <label key={k} className="flex flex-col gap-1">
                    <span className="text-[10px] font-medium text-slate-500">{k}</span>
                    <input type="number" step="0.1" value={v}
                      onChange={e => setVals(prev => ({ ...prev, [k]: +e.target.value }))}
                      className="input-field text-sm py-1.5" />
                  </label>
                ))}
              </div>
              <button onClick={runSample} disabled={inferring} className="btn-primary w-full justify-center">
                {inferring ? <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Play size={14} />}
                Run Inference
              </button>
              {error && <p className="text-xs text-red-600 mt-2">{error}</p>}
              {sample && (
                <div className="mt-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <span className="text-sm text-slate-600">Prediction:</span>
                    <span className={`px-3 py-1 rounded-full text-sm font-semibold border ${riskColor(String(sample.prediction))}`}>
                      {String(sample.prediction)}
                    </span>
                    <span className="text-xs text-slate-400">crisp: {typeof sample.crispOutput === "number" ? sample.crispOutput.toFixed(3) : "—"}</span>
                  </div>
                  {Array.isArray(sample.firedRules) && sample.firedRules.length > 0 && (
                    <div>
                      <p className="text-[10px] font-semibold text-slate-500 uppercase mb-1">Fired rules</p>
                      {(sample.firedRules as Array<{ id: string; activation: number; consequent: string }>).map(fr => (
                        <div key={fr.id} className="text-xs flex items-center gap-2 py-1">
                          <span className="font-mono text-slate-400">{fr.id}</span>
                          <span className="text-slate-600">→ {fr.consequent}</span>
                          <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden ml-2">
                            <div className="h-full bg-accent rounded-full" style={{ width: `${fr.activation * 100}%` }} />
                          </div>
                          <span className="text-slate-400">{(fr.activation * 100).toFixed(0)}%</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
