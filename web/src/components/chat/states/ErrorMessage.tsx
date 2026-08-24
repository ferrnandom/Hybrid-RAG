import { RotateCw, TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/Button";

interface ErrorMessageProps {
  message: string;
  onRetry: () => void;
}

export function ErrorMessage({ message, onRetry }: ErrorMessageProps) {
  return (
    <div className="border-danger/30 bg-danger-soft rounded-lg border px-4 py-3">
      <div className="text-danger flex items-start gap-2 text-sm">
        <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
        <p className="min-w-0 break-words">{message}</p>
      </div>
      <Button
        variant="outline"
        size="sm"
        onClick={onRetry}
        className="mt-3"
      >
        <RotateCw className="h-3 w-3" />
        Retry
      </Button>
    </div>
  );
}
