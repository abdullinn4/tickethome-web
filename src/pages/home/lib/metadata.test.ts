import { describe, expect, it } from "vitest";

import { buildHomeMetadata } from "./metadata";

describe("buildHomeMetadata", () => {
  it("puts the city and budget from the URL into the title", async () => {
    const metadata = await buildHomeMetadata({ searchParams: Promise.resolve({ budget: "1500" }) });

    expect(metadata.title).toContain("Казань");
    expect(String(metadata.title)).toMatch(/1\s500/);
  });

  it("uses defaults for an empty URL", async () => {
    const metadata = await buildHomeMetadata({ searchParams: Promise.resolve({}) });

    expect(String(metadata.title)).toMatch(/2\s000/);
  });
});
