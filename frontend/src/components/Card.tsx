import { ReactNode } from "react";

interface CardProps {
  title?: string;
  subtitle?: string;
  children: ReactNode;
  className?: string;
  accent?: boolean;
  action?: ReactNode;
}

export function Card({ title, subtitle, children, className = "", accent, action }: CardProps) {
  return (
    <section className={`bg-white border border-slate-100 rounded-xl shadow-card ${className}`}>
      {(title || action) && (
        <div className={`flex items-start justify-between px-5 pt-5 ${accent ? "pb-3 border-b border-slate-100" : "pb-0"}`}>
          <div>
            {title && (
              <h2 className="text-sm font-semibold text-navy tracking-tight">{title}</h2>
            )}
            {subtitle && (
              <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
            )}
          </div>
          {action && <div className="shrink-0 ml-4">{action}</div>}
        </div>
      )}
      <div className={title ? "px-5 pb-5 pt-4" : "p-5"}>
        {children}
      </div>
    </section>
  );
}
