import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";

export default defineConfig([
  ...nextVitals,
  {
    rules: {
      "react-hooks/set-state-in-effect": "off",
    },
  },
  globalIgnores([".next/**", ".tmp-test/**", "dist/**", ".vinext/**", ".wrangler/**", "generated/**", "node_modules.preproduction-audit/**", "package-lock.preproduction-audit.json"]),
]);
