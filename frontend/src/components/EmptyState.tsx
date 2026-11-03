import { ReactNode } from "react";
import { Inbox } from "lucide-react";

interface Props {
  message: string;
  description?: string;
  action?: { label: string; onClick: () => void };
  icon?: ReactNode;
}

export function EmptyState({ message, description, action, icon }: Props) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center mb-4 text-slate-400">
        {icon ?? <Inbox size={24} strokeWidth={1.5} />}
      </div>
      <p className="text-sm font-medium text-slate-600 max-w-xs">{message}</p>
      {description && (
        <p className="text-xs text-slate-400 mt-1 max-w-sm">{description}</p>
      )}
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          className="mt-4 btn-primary"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}
