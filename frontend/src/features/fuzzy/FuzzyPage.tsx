import { useEffect, useState } from "react";
import {
  LineChart, Line, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import { api } from "../../lib/api";
import { Card } from "../../components/Card";
import { EmptyState } from "../../components/EmptyState";

const BASE = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3001/api/v1";

const FEATURES = ["Age", "SystolicBP", "DiastolicBP", "BS", "BodyTemp", "HeartRate"];
const TERMS = ["low", "normal", "high"];
const TERM_COLORS: Record<string, string> = { low: "#60a5fa", normal: "#34d399", high: "#f87171" };

interface MfSpec { type: string; params: number[] }
interface Rulebook {
  membershipFunctions: Record<string, Record<string, MfSpec>>;
  rules: Array<{
    id: string;
    enabled: boolean;
    antecedents: Record<string, string | null>;
    consequent: string;
  }>;
}

function triValues(a: number, b: number, c: number, xs: number[]) {
  return xs.map((x) => {
    if (x <= a || x >= c) return 0;
    if (x === b) return 1;
    if (x < b) return b === a ? 0 : (x - a) / (b - a);
    return c === b ? 0 : (c - x) / (c - b);
  });
}

function trapValues(a: number, b: number, c: number, d: number, xs: number[]) {
  return xs.map((x) => {
    if (x <= a || x >= d) return 0;
    if (b <= x && x <= c) return 1;
    if (x < b) return b === a ? 1 : (x - a) / (b - a);
    return d === c ? 1 : (d - x) / (d - c);
  });
}

function MfChart({ feature, mfs }: { feature: string; mfs: Record<string, MfSpec> }) {
  const allParams = Object.values(mfs).flatMap((m) => m.params);
  const lo = Math.min(...allParams) - 2;
  const hi = Math.max(...allParams) + 2;
  const xs = Array.from({ length: 80 }, (_, i) => lo + (i * (hi - lo)) / 79);
  const data = xs.map((x) => {
    const row: Record<string, number> = { x: +x.toFixed(2) };
    for (const [term, spec] of Object.entries(mfs)) {
      const p = spec.params;
      row[term] = spec.type === "tri"
        ? triValues(p[0], p[1], p[2], [x])[0]
        : trapValues(p[0], p[1], p[2], p[3], [x])[0];
    }
    return row;
  });
  return (
    <div className="h-32">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <XAxis dataKey="x" tick={{ fontSize: 9 }} />
          <YAxis domain={[0, 1]} tick={{ fontSize: 9 }} />
          <Tooltip contentStyle={{ fontSize: 10 }} />
          {TERMS.filter((t) => mfs[t]).map((t) => (
            <Line key={t} type="monotone" dataKey={t} stroke={TERM_COLORS[t]} dot={false} strokeWidth={1.5} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

const SAMPLE = { Age: 32, SystolicBP: 138, DiastolicBP: 88, BS: 9.5, BodyTemp: 99, HeartRate: 92 };

export default function FuzzyPage() {
  const [rulebook, setRulebook] = useState<Rulebook | null>(null);
  const [sample, setSample] = useState<Record<string, unknown> | null>(null);
  const [sampleVals, setSampleVals] = useState(SAMPLE);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.defaultRulebook().then((rb) => {
      setRulebook(rb as unknown as Rulebook);
      localStorage.setItem("paperdoc_rulebook", JSON.stringify(rb));
    }).catch(() => setError("Could not load default rulebook. Start the backend."));
  }, []);

  async function runSample() {
    if (!rulebook) return;
    setError(null);
    try {
      const res = await fetch(`${BASE}/fuzzy/evaluate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ features: sampleVals, rulebook }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message ?? "Evaluation failed");
      setSample(json.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Inference failed");
    }
  }

  if (error && !rulebook) return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold text-navy">Fuzzy Rulebook Builder</h1>
      <p className="text-red-600 text-sm bg-red-50 p-3 rounded">{error}</p>
    </div>
  );

  if (!rulebook) return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold text-navy">Fuzzy Rulebook Builder</h1>
      <EmptyState message="Loading default rulebook…" />
    </div>
  );

  return (
    <div className="space-y-5 max-w-5xl">
      <header>
        <h1 className="text-2xl font-semibold text-navy">Fuzzy Rulebook Builder</h1>
        <p className="text-sm text-slate-600 mt-1">
          The default rulebook shows membership functions and hand-crafted starter rules.
          NSGA-II evolves improved rulebooks — select a Pareto candidate on the Evolution page.
        </p>
      </header>

      <Card title="Membership functions">
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((feat) => (
            <div key={feat}>
              <p className="text-xs font-semibold text-slate-600 mb-1">{feat}</p>
              <MfChart feature={feat} mfs={rulebook.membershipFunctions[feat] ?? {}} />
              <div className="flex gap-3 mt-1">
                {TERMS.filter((t) => rulebook.membershipFunctions[feat]?.[t]).map((t) => (
                  <span key={t} className="flex items-center gap-1 text-xs">
                    <span className="w-3 h-0.5 inline-block rounded" style={{ backgroundColor: TERM_COLORS[t] }} />
                    {t}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card title="Active rules">
        <div className="space-y-1">
          {rulebook.rules.map((rule) => (
            <div
              key={rule.id}
              className={`text-xs py-1.5 px-2 rounded ${rule.enabled ? "bg-slate-50" : "opacity-40 line-through"}`}
            >
              <span className="font-mono text-slate-400 mr-2">{rule.id}</span>
              IF{" "}
              {Object.entries(rule.antecedents)
                .filter(([, v]) => v)
                .map(([k, v]) => `${k}=${v}`)
                .join(" AND ")}{" "}
              → <span
                className={`font-semibold ${
                  rule.consequent === "high risk" ? "text-red-600" :
                  rule.consequent === "mid risk" ? "text-yellow-600" : "text-green-600"
                }`}
              >
                {rule.consequent}
              </span>
            </div>
          ))}
        </div>
      </Card>

      <Card title="Sample inference walkthrough">
        <div className="grid sm:grid-cols-3 gap-3 mb-4">
          {Object.entries(sampleVals).map(([k, v]) => (
            <label key={k} className="flex flex-col gap-1 text-xs">
              {k}
              <input
                type="number"
                step="0.1"
                value={v}
                onChange={(e) => setSampleVals((prev) => ({ ...prev, [k]: +e.target.value }))}
                className="border rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-accent"
              />
            </label>
          ))}
        </div>
        <button
          type="button"
          onClick={runSample}
          className="bg-accent text-white px-4 py-2 rounded text-sm font-medium hover:bg-teal-700 transition-colors"
        >
          Run inference
        </button>
        {error && <p className="text-red-600 text-sm mt-2">{error}</p>}
        {sample && (
          <div className="mt-4 space-y-2 text-sm">
            <p>
              Prediction:{" "}
              <span className={`font-semibold px-2 py-0.5 rounded ${
                sample.prediction === "high risk" ? "bg-red-100 text-red-700" :
                sample.prediction === "mid risk" ? "bg-yellow-100 text-yellow-700" :
                "bg-green-100 text-green-700"
              }`}>
                {String(sample.prediction)}
              </span>
              {" "}(crisp output: {typeof sample.crispOutput === "number" ? sample.crispOutput.toFixed(3) : "—"})
            </p>
            {Array.isArray(sample.firedRules) && sample.firedRules.length > 0 && (
              <div>
                <p className="text-xs text-slate-500 mb-1">Fired rules:</p>
                {(sample.firedRules as Array<{ id: string; activation: number; consequent: string }>).map((fr) => (
                  <div key={fr.id} className="text-xs">
                    <span className="font-mono">{fr.id}</span> → {fr.consequent}{" "}
                    <span className="text-slate-400">(activation: {(fr.activation * 100).toFixed(0)}%)</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
