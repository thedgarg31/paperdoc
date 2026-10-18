const BASE = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3001/api/v1";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.error?.message ?? "Request failed");
  }
  return json.data as T;
}

export const api = {
  health: () => request<{ status: string }>("/health"),
  validateDataset: (body: { path?: string }) =>
    request<Record<string, unknown>>("/datasets/validate", { method: "POST", body: JSON.stringify(body) }),
  prepareDataset: (body: { path?: string; seed?: number }) =>
    request<{ splitDir: string; id: string }>("/datasets/prepare", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  trainTeacher: (body: Record<string, unknown>) =>
    request("/teacher/train", { method: "POST", body: JSON.stringify(body) }),
  teacherRuns: () => request<unknown[]>("/teacher/runs"),
  defaultRulebook: () => request<Record<string, unknown>>("/fuzzy/default-rulebook"),
  runEvolution: (body: Record<string, unknown>) =>
    request<{ runId: string; pareto: ParetoPoint[] }>("/evolution/runs", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  evolutionRuns: () => request<unknown[]>("/evolution/runs"),
  experiments: () => request<{ teacherRuns: unknown[]; evolutionRuns: unknown[] }>("/experiments"),
};

export type ParetoPoint = {
  candidateId: string;
  objectives: {
    teacherAgreement: number;
    activeRules: number;
    activeConditions: number;
  };
  rulebook: Record<string, unknown>;
};
