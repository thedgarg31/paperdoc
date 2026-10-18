import { useState } from "react";
import { api } from "../../lib/api";
import { Card } from "../../components/Card";

export default function DatasetPage() {
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const [split, setSplit] = useState<{ splitDir: string; id: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function validate() {
    setLoading(true);
    setError(null);
    try {
      setResult(await api.validateDataset({}));
      localStorage.removeItem("paperdoc_split_dir");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setLoading(false);
    }
  }

  async function prepare() {
    setLoading(true);
    setError(null);
    try {
      const r = await api.prepareDataset({ seed: 42 });
      setSplit(r);
      localStorage.setItem("paperdoc_split_dir", r.splitDir);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4 max-w-3xl">
      <h1 className="text-2xl font-semibold text-navy">Dataset Explorer</h1>
      <p className="text-sm text-slate-600">
        Place the maternal health CSV in <code className="bg-slate-100 px-1">data/</code> or use the
        synthetic fixture for tests.
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={validate}
          disabled={loading}
          className="bg-accent text-white px-4 py-2 rounded text-sm disabled:opacity-50"
        >
          Validate
        </button>
        <button
          type="button"
          onClick={prepare}
          disabled={loading}
          className="border border-slate-300 px-4 py-2 rounded text-sm"
        >
          Create splits
        </button>
      </div>
      {error ? <p className="text-red-600 text-sm">{error}</p> : null}
      {result ? (
        <Card title="Validation">
          <pre className="text-xs overflow-auto">{JSON.stringify(result, null, 2)}</pre>
        </Card>
      ) : null}
      {split ? (
        <Card title="Splits">
          <p className="text-sm">Split directory: {split.splitDir}</p>
        </Card>
      ) : null}
    </div>
  );
}
