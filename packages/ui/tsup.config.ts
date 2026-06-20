import { defineConfig } from "tsup"

export default defineConfig({
  entry: {
    index: "src/index.ts",
    fonts: "src/fonts.ts",
    preset: "src/preset.ts",
  },
  format: ["esm", "cjs"],
  dts: true,
  clean: true,
  minify: false,
  sourcemap: true,
  splitting: false,
  external: ["react", "react-dom", "tailwindcss"],
})
