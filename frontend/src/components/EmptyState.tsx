import { ReactNode } from "react";
import { AlertCircle } from "lucide-react";

interface Props {
  message: string;
  action?: { label: string; onClick: () => void };
  icon?: ReactNode;
}

/** Displayed when no data is available yet. Shows a helpful next-step message. */
export function EmptyState({ message, action, icon }: Props) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center text-slate-500">
      <span className="mb-3 text-slate-300">
        {icon ?? <AlertCircle size={40} strokeWidth={1.5} />}
      </span>
      <p className="text-sm max-w-xs">{message}</p>
      {action ? (
        <button
          type="button"
          onClick={action.onClick}
          className="mt-4 text-accent underline text-sm"
        >
          {action.label}
        </button>
      ) : null}
    </div>
  );
}
