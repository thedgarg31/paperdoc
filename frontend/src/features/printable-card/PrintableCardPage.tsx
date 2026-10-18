import { useState } from "react";
import { Card } from "../../components/Card";
import { EmptyState } from "../../components/EmptyState";
import { Download, Globe } from "lucide-react";

const BASE = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3001/api/v1";

interface Rule {
  id: string;
  enabled: boolean;
  antecedents: Record<string, string | null>;
  consequent: string;
}

interface Rulebook {
  rules: Rule[];
  version?: number;
}

function RulePreview({ rule }: { rule: Rule }) {
  if (!rule.enabled) return null;
  const antParts = Object.entries(rule.antecedents)
    .filter(([, v]) => v != null)
    .map(([k, v]) => `${k} = ${v}`)
    .join(" AND ");
  return (
    <div className="text-xs py-1.5 border-b last:border-0">
      <span className="font-mono text-slate-400 mr-2">{rule.id}</span>
      <span className="text-slate-700">IF </span>
      <span className="font-medium">{antParts}</span>
      <span className="text-slate-700"> THEN </span>
      <span
        className={`font-semibold ${
          rule.consequent === "high risk"
            ? "text-red-600"
            : rule.consequent === "mid risk"
            ? "text-yellow-600"
            : "text-green-600"
        }`}
      >
        {rule.consequent}
      </span>
    </div>
  );
}

export default function PrintableCardPage() {
  const [lang, setLang] = useState<"en" | "hi">("en");
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  const rawRulebook = localStorage.getItem("paperdoc_rulebook");
  const candidate = localStorage.getItem("paperdoc_selected_candidate");
  const rulebook: Rulebook | null = rawRulebook ? JSON.parse(rawRulebook) : null;
  const candidateId = candidate ? JSON.parse(candidate).candidateId : "draft";
  const activeRules = rulebook?.rules?.filter((r) => r.enabled) ?? [];

  async function download() {
    setError(null);
    if (!rulebook) {
      setError("No rulebook loaded. Complete the Fuzzy or Evolution step first.");
      return;
    }
    setDownloading(true);
    try {
      const res = await fetch(`${BASE}/cards/export`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rulebook,
          rulebookId: candidateId,
          language: lang,
        }),
      });
      if (!res.ok) throw new Error("PDF export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `paperdoc-card-${lang}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Export failed");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="space-y-5 max-w-3xl">
      <header>
        <h1 className="text-2xl font-semibold text-navy">Printable Card</h1>
        <p className="text-sm text-slate-600 mt-1">
          Generate a one-page A4 PDF referral decision-support card from the selected Pareto
          candidate. The printed card works offline without any device or internet connection.
        </p>
      </header>

      <Card title="Card settings">
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <label className="flex items-center gap-2">
            <Globe size={16} className="text-slate-400" />
            Language
            <select
              className="ml-1 border rounded px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-accent"
              value={lang}
              onChange={(e) => setLang(e.target.value as "en" | "hi")}
            >
              <option value="en">English</option>
              <option value="hi">Hindi (Devanagari)</option>
            </select>
          </label>
          <button
            type="button"
            onClick={download}
            disabled={downloading || !rulebook}
            className="flex items-center gap-2 bg-accent text-white px-4 py-2 rounded text-sm font-medium hover:bg-teal-700 disabled:opacity-50 transition-colors"
          >
            <Download size={14} />
            {downloading ? "Generating…" : "Download PDF"}
          </button>
        </div>
        {error && <p className="text-red-600 text-sm mt-3 bg-red-50 p-2 rounded">{error}</p>}
        {lang === "hi" && (
          <p className="text-xs text-amber-600 mt-2">
            Hindi rendering requires{" "}
            <code>artifacts/fonts/NotoSansDevanagari-Regular.ttf</code>. Without it, Devanagari
            characters may appear as boxes.
          </p>
        )}
      </Card>

      {!rulebook ? (
        <EmptyState message="No rulebook loaded. Select a Pareto candidate on the Evolution page, or load the default on the Fuzzy page." />
      ) : (
        <>
          <Card title="Card preview — active rules">
            <p className="text-xs text-slate-400 mb-3">
              Rulebook ID: <code>{candidateId?.slice(-12)}</code> · {activeRules.length} active rules
            </p>
            <div className="mb-4">
              <p className="text-xs font-semibold text-slate-600 mb-2">Measurements to record:</p>
              {["Age", "SystolicBP", "DiastolicBP", "BS", "BodyTemp", "HeartRate"].map((f) => (
                <div key={f} className="text-xs py-1 border-b last:border-0 flex gap-2">
                  <span className="w-3 h-3 border border-slate-400 inline-block rounded-sm shrink-0 mt-0.5" />
                  <span className="font-medium">{f}</span>
                  <span className="text-slate-400">__________</span>
                </div>
              ))}
            </div>
            <p className="text-xs font-semibold text-slate-600 mb-2">Rules:</p>
            {activeRules.length === 0 ? (
              <p className="text-xs text-slate-400">No active rules in this rulebook.</p>
            ) : (
              activeRules.slice(0, 8).map((r) => <RulePreview key={r.id} rule={r} />)
            )}
            {activeRules.length > 8 && (
              <p className="text-xs text-slate-400 mt-2">
                +{activeRules.length - 8} more rules (truncated in PDF to fit one page).
              </p>
            )}
            <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded text-xs text-amber-800">
              When unsure or if high risk is indicated, refer to a qualified health worker immediately.
              Educational decision-support only. Not for diagnosis.
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
