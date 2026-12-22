import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier";
import boundaries from "eslint-plugin-boundaries";

const SLICED_LAYERS = ["pages", "widgets", "features", "entities"];
const PUBLIC_API = "index.{ts,tsx}";

// Слой может импортировать только слои ниже себя. У срезов — только через index.ts.
const allowLayers = (from, lower) => ({
  from: { element: { type: from } },
  allow: {
    to: lower.map((type) => ({
      element: SLICED_LAYERS.includes(type) ? { type, fileInternalPath: PUBLIC_API } : { type },
    })),
  },
});

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier,
  {
    files: ["app/**/*.{ts,tsx}", "src/**/*.{ts,tsx}"],
    plugins: { boundaries },
    settings: {
      "boundaries/elements": [
        { type: "next-routes", pattern: "app", partialMatch: false },
        { type: "app", pattern: "src/app", partialMatch: false },
        { type: "pages", pattern: "src/pages/*", partialMatch: false },
        { type: "widgets", pattern: "src/widgets/*", partialMatch: false },
        { type: "features", pattern: "src/features/*", partialMatch: false },
        { type: "entities", pattern: "src/entities/*", partialMatch: false },
        { type: "shared", pattern: "src/shared", partialMatch: false },
      ],
    },
    rules: {
      "boundaries/dependencies": [
        2,
        {
          default: "disallow",
          policies: [
            allowLayers("next-routes", ["app", "pages", "widgets", "shared"]),
            allowLayers("app", ["pages", "widgets", "features", "entities", "shared"]),
            allowLayers("pages", ["widgets", "features", "entities", "shared"]),
            allowLayers("widgets", ["features", "entities", "shared"]),
            allowLayers("features", ["entities", "shared"]),
            allowLayers("entities", ["shared"]),
            {
              from: { element: { type: "shared" } },
              allow: { to: { element: { type: "app" } }, dependency: { kind: "type" } },
            },
          ],
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    "src/shared/api/generated/api.generated.ts",
    "public/mockServiceWorker.js",
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "src/shared/api/generated/**",
  ]),
]);

export default eslintConfig;
