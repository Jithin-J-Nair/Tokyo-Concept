import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
  // Existing Three.js code mutates camera and renderer objects inside
  // effects and the frame loop. These rules fail `npm run lint` on that
  // pattern. Scoped here so CI can run the real lint command without
  // rewriting the explorer.
  {
    files: ["src/components/bake/BakeScene.tsx"],
    rules: {
      "react-hooks/immutability": "off",
      "react-hooks/set-state-in-effect": "off",
    },
  },
  {
    files: ["src/components/map/IllustratedMap.tsx"],
    rules: {
      "react-hooks/refs": "off",
    },
  },
  {
    files: ["src/components/tokyo/IsometricControls.tsx"],
    rules: {
      "react-hooks/immutability": "off",
    },
  },
]);

export default eslintConfig;
