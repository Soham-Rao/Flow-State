import { AlertTriangle, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";

interface PageErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function PageErrorState({
  title = "Something interrupted this page",
  message,
  onRetry
}: PageErrorStateProps): JSX.Element {
  return (
    <div role="alert" data-fs-surface="reading" className="rounded-xl border border-fs-divider p-4 text-fs-ink">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-fs-danger" />
        <div className="min-w-0 space-y-2">
          <p className="text-sm font-semibold">{title}</p>
          <p className="text-sm opacity-90">{message}</p>
          {onRetry && (
            <Button material type="button" variant="secondary" size="sm" className="gap-2" onClick={onRetry}>
              <RotateCcw className="h-4 w-4" />
              Retry
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
