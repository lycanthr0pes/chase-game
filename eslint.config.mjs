import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypeScript from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTypeScript,
  {
    files: ["lib/game/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "react",
                "react/*",
                "react-dom",
                "react-dom/*",
                "next",
                "next/*",
                "@/components",
                "@/components/*",
                "@/components/**",
                "@/lib/visual",
                "@/lib/visual/*",
                "@/lib/visual/**",
                "**/components/*",
                "**/components/**"
              ],
              message:
                "lib/game must remain independent from React, Next.js, components, and visual modules."
            },
            {
              regex:
                "^(?:\\.\\.?/)+(?:.*?/)?(?:components|visual)(?:/|$)",
              message:
                "lib/game must not import components or visual modules through relative paths."
            }
          ]
        }
      ]
    }
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "coverage/**",
    "playwright-report/**",
    "test-results/**",
    "next-env.d.ts"
  ])
]);
