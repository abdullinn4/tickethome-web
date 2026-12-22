"use client";

import { useEffect, useState } from "react";

const MOCKING = process.env.NEXT_PUBLIC_API_MOCKING === "true";

let started: Promise<unknown> | undefined;

const startWorker = () =>
  (started ??= import("@/shared/api/mocks/browser").then(({ worker }) =>
    worker.start({ onUnhandledFrame: "bypass" }),
  ));

/** Включает MSW в браузере (только при `NEXT_PUBLIC_API_MOCKING=true`) и ждёт старта, чтобы первые запросы не ушли в сеть. */
export function MockProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(!MOCKING);

  useEffect(() => {
    if (!MOCKING) return;
    let active = true;
    startWorker().then(() => active && setReady(true));
    return () => {
      active = false;
    };
  }, []);

  return ready ? children : null;
}
