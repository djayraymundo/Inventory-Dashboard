import { defineConfig, globalIgnores } from "eslint/config";
import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

export default defineConfig([
  ...nextCoreWebVitals,
  ...nextTypescript,
  globalIgnores([".claude/**", ".next/**", "next-env.d.ts", "playwright-report/**", "test-results/**"]),
  {
    rules: {
      // New with eslint-config-next 16. Existing code breaks them; clean that up apart from the upgrade.
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/refs": "warn",
    },
  },
]);
