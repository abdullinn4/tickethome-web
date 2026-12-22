"use client";

import { ErrorState } from "@/shared/ui";

export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  return <ErrorState error={{ message: error.message }} onRetry={reset} />;
}
