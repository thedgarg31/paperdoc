import { useState } from "react";
import { api } from "../../lib/api";
import { Card } from "../../components/Card";
import { EmptyState } from "../../components/EmptyState";
import { Database, CheckCircle2, XCircle, AlertTriangle, Scissors } from "lucide-react";

export default function DatasetPage() {
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const [split, setSplit] = useState<{ splitDir: string; id: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function validate() {
    setLoading(true); setError(null);
    try { setResult(await api.validateDataset({})); localStorage.removeItem("paperdoc_split_dir"); }
    catch (e) { setError(e instanceof Error ? e.message : "Failed"); }
    finally { setLoading(false); }
  }

  async function prepare() {
    setLoading(true); setError(null);
    try {
      const r = await api.prepareDataset({ seed: 42 });
      setSplit(r); localStorage.setItem("paperdoc_split_dir", r.splitDir);
    } catch (e) { setError(e instanceof Error ? e.message : "Failed"); }
    finally { setLoading(false); }
  }

  const v = result as { valid?: boolean; rowCount?: number; labelCounts?: Record<string, number>; missingByFeature?: Record<string, number>; duplicateRows?: number; issues?: string[] } | null;

  return (
    <div className="space-y-6 max-w-3xl page-enter">
      <div className="page-header">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center">
            <Database size={20} className="text-blue-600" />
          </div>
          <div>
            <h1 className="section-title">Dataset Explorer</h1>
            <p className="text-sm text-slate-500 mt-0.5">Validate and split the maternal health risk CSV</p>
          </div>
        </div>
      </div>

      <Card title="Dataset Location">
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 font-mono text-xs text-slate-600 mb-4">
          data/Maternal Health Risk Data Set.csv
        </div>
        <p className="text-xs text-slate-500 mb-4">
          Download from{" "}
          <a href="https://archive.ics.uci.edu/dataset/863/maternal+health+risk" target="_blank"
            className="text-accent underline">UCI ML Repository</a>{" "}
          and place at the path above. If absent, the synthetic fixture is used automatically for testing.
        </p>
        <div className="flex gap-3">
          <button onClick={validate} disabled={loading} className="btn-primary">
            {loading ? <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <CheckCircle2 size={14} />}
            Validate Dataset
          </button>
          <button onClick={prepare} disabled={loading} className="btn-secondary">
            <Scissors size={14} /> Create Splits
          </button>
        </div>
        {error && <div className="mt-3 p-3 bg-red-50 border border-red-100 rounded-lg text-xs text-red-700">{error}</div>}
      </Card>

      {v && (
        <div className="grid sm:grid-cols-2 gap-4">
          <Card title="Summary">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Total rows</span>
                <span className="font-semibold text-navy">{v.rowCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Duplicate rows</span>
                <span className="font-semibold text-navy">{v.duplicateRows}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Status</span>
                {v.valid
                  ? <span className="flex items-center gap-1 text-emerald-700 text-xs font-semibold"><CheckCircle2 size={12} />Valid</span>
                  : <span className="flex items-center gap-1 text-red-600 text-xs font-semibold"><XCircle size={12} />Issues found</span>}
              </div>
            </div>
            {v.issues && v.issues.length > 0 && (
              <div className="mt-3 space-y-1">
                {(v.issues as string[]).map((issue, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs text-red-600">
                    <AlertTriangle size={11} className="mt-0.5 shrink-0" />
                    {issue}
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card title="Class Distribution">
            <div className="space-y-3">
              {Object.entries(v.labelCounts ?? {}).map(([label, count]) => {
                const total = Object.values(v.labelCounts ?? {}).reduce((a: number, b) => a + (b as number), 0);
                const pct = total > 0 ? ((count as number) / total) * 100 : 0;
                return (
                  <div key={label}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-600 capitalize">{label}</span>
                      <span className="font-semibold text-navy">{count as number} <span className="text-slate-400 font-normal">({pct.toFixed(1)}%)</span></span>
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-accent rounded-full transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      )}

      {split && (
        <Card title="Splits Created">
          <div className="flex items-center gap-2 text-sm text-emerald-700">
            <CheckCircle2 size={16} />
            Stratified 70/15/15 split created successfully
          </div>
          <p className="text-xs text-slate-500 mt-2 font-mono">{split.splitDir}</p>
        </Card>
      )}

      {!result && !loading && (
        <EmptyState message="Validate the dataset to inspect its contents" description="Row count, class distribution, missing values, and issues will appear here" />
      )}
    </div>
  );
}
