import { defineConfig } from "tsup"

export default defineConfig({
  entry: {
    index: "src/index.ts",
    og: "src/og.tsx",
  },
  format: ["esm", "cjs"],
  dts: true,
  clean: true,
  minify: false,
  sourcemap: true,
  splitting: false,
  external: ["next", "react", "react-dom", "tailwindcss", "@ctrodoc/core", "@ctrodoc/ui"],
})
