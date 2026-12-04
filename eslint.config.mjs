import coreWebVitals from "eslint-config-next/core-web-vitals";
import typescriptConfig from "eslint-config-next/typescript";

const eslintConfig = [
  ...coreWebVitals,
  ...typescriptConfig,
  {
    ignores: [
      "node_modules/**",
      ".next/**",
      "out/**",
      "public/content/**",
      "src/content/generated/**",
      ".superpowers/**",
      "90_langkah_lolos_cpns_2026.html",
      "index.html",
      "mockup.html",
      // Legacy era Python — dipertahankan sebagai oracle/rollback, tidak digerbangi lint.
      "legacy-app/**",
      "core/**",
      "server.py",
    ],
  },
];

export default eslintConfig;
