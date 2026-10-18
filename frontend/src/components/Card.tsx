import { ReactNode } from "react";

export function Card({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm">
      {title ? <h2 className="text-base font-semibold text-navy mb-3">{title}</h2> : null}
      {children}
    </section>
  );
}
