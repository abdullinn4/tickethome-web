import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll } from "vitest";

import { resetMocks, setScenario } from "@/shared/api/mocks";
import { server } from "@/shared/api/mocks/server";

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));

afterEach(() => {
  cleanup();
  server.resetHandlers();
  resetMocks();
  setScenario("success");
});

afterAll(() => server.close());
