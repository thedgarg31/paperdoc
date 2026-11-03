import { useState } from "react";
import { Card } from "../../components/Card";
import { EmptyState } from "../../components/EmptyState";
import { Download, Globe, FileText, CheckSquare } from "lucide-react";

const BASE = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3001/api/v1";

interface Rule { id: string; enabled: boolean; antecedents: Record<string, string | null>; consequent: string }
interface Rulebook { rules: Rule[]; version?: number }

function RuleLine({ rule }: { rule: Rule }) {
  if (!rule.enabled) return null;
  const ants = Object.entries(rule.antecedents).filter(([, v]) => v != null).map(([k, v]) => `${k} = ${v}`).join(" AND ");
  const color = rule.consequent === "high risk" ? "text-red-600" : rule.consequent === "mid risk" ? "text-amber-600" : "text-emerald-600";
  return (
    <div className="flex items-start gap-3 py-2 border-b border-slate-100 last:border-0 text-xs">
      <span className="font-mono text-slate-400 shrink-0 mt-0.5 w-8">{rule.id}</span>
      <span className="text-slate-600 flex-1">IF <span className="font-medium text-slate-800">{ants}</span></span>
      <span className={`font-bold shrink-0 ${color}`}>→ {rule.consequent}</span>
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
  const activeRules = rulebook?.rules?.filter(r => r.enabled) ?? [];

  async function download() {
    setError(null);
    if (!rulebook) { setError("No rulebook loaded. Complete the Fuzzy or Evolution step first."); return; }
    setDownloading(true);
    try {
      const res = await fetch(`${BASE}/cards/export`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rulebook, rulebookId: candidateId, language: lang }),
      });
      if (!res.ok) throw new Error("PDF export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = `paperdoc-card-${lang}.pdf`; a.click();
      URL.revokeObjectURL(url);
    } catch (e) { setError(e instanceof Error ? e.message : "Export failed"); }
    finally { setDownloading(false); }
  }

  return (
    <div className="space-y-6 max-w-3xl page-enter">
      <div className="page-header">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-orange-50 rounded-xl flex items-center justify-center">
            <FileText size={20} className="text-orange-600" />
          </div>
          <div>
            <h1 className="section-title">Printable Card</h1>
            <p className="text-sm text-slate-500 mt-0.5">Generate a one-page A4 referral decision-support card</p>
          </div>
        </div>
      </div>

      <Card title="Export Settings">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <Globe size={15} className="text-slate-400" />
            <label className="text-sm text-slate-600 font-medium">Language</label>
            <select value={lang} onChange={e => setLang(e.target.value as "en" | "hi")}
              className="ml-2 border border-slate-200 rounded-lg px-3 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-accent/30">
              <option value="en">English</option>
              <option value="hi">Hindi (Devanagari)</option>
            </select>
          </div>
          <button onClick={download} disabled={downloading || !rulebook} className="btn-primary">
            {downloading ? <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Download size={14} />}
            {downloading ? "Generating PDF…" : "Download PDF"}
          </button>
        </div>
        {error && <div className="mt-3 p-3 bg-red-50 border border-red-100 rounded-lg text-xs text-red-700">{error}</div>}
        {lang === "hi" && (
          <div className="mt-3 p-3 bg-amber-50 border border-amber-100 rounded-lg text-xs text-amber-700">
            Hindi rendering requires <code className="font-mono">artifacts/fonts/NotoSansDevanagari-Regular.ttf</code>. Without it, Devanagari characters may appear as boxes.
          </div>
        )}
      </Card>

      {!rulebook ? (
        <EmptyState message="No rulebook loaded" description="Select a Pareto candidate on the Evolution page, or load the default on the Fuzzy page" />
      ) : (
        <Card title="Card Preview" subtitle={`${activeRules.length} active rules · ID: ${String(candidateId).slice(-12)}`}>
          {/* Measurement checklist */}
          <div className="mb-5">
            <p className="text-xs font-semibold text-slate-600 mb-2 flex items-center gap-1.5">
              <CheckSquare size={12} /> Measurements to record
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {["Age (years)", "Systolic BP (mmHg)", "Diastolic BP (mmHg)", "Blood Sugar (mmol/L)", "Body Temp (°F)", "Heart Rate (bpm)"].map(f => (
                <div key={f} className="flex items-center gap-2 bg-slate-50 border border-slate-100 rounded-lg px-3 py-2 text-xs">
                  <span className="w-3 h-3 border border-slate-400 rounded-sm shrink-0" />
                  <span className="text-slate-600">{f}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Rules */}
          <div>
            <p className="text-xs font-semibold text-slate-600 mb-2">Decision Rules</p>
            {activeRules.length === 0
              ? <p className="text-xs text-slate-400">No active rules in this rulebook.</p>
              : activeRules.slice(0, 8).map(r => <RuleLine key={r.id} rule={r} />)}
            {activeRules.length > 8 && (
              <p className="text-xs text-slate-400 mt-2">+{activeRules.length - 8} more (PDF truncates to 8 to fit one page)</p>
            )}
          </div>

          {/* Disclaimer */}
          <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 leading-relaxed">
            ⚕️ <strong>When in doubt or if high risk indicated — refer to a qualified health worker immediately.</strong><br />
            Educational decision-support only. Not for diagnosis. Research prototype.
          </div>
        </Card>
      )}
    </div>
  );
}
