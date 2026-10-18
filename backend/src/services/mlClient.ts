import { env } from "../config/env.js";

export async function mlFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${env.mlServiceUrl}${path}`;
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`ML service error ${res.status}: ${text}`);
  }
  return res.json() as Promise<T>;
}
