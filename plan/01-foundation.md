# Phase 1 — Foundation & Workspace Setup

**Goal:** A production-ready monorepo mirroring the ctroenv structure — all tooling,
configs, and CI in place before any code is written.

---

## 1.1 Root Directory Structure

```
ctrodoc/
├── packages/
│   ├── core/        # @ctrodoc/core (scaffold only)
│   ├── ui/          # @ctrodoc/ui (scaffold only)
│   ├── nextjs/      # @ctrodoc/nextjs (scaffold only)
│   ├── tsdoc/       # @ctrodoc/tsdoc (scaffold only)
│   └── cli/         # create-ctrodoc (scaffold only)
├── apps/
│   └── demo/        # Demo docs site (scaffold only)
├── plan/            # Phase plans
├── package.json     # Root workspace
├── tsconfig.json    # Base TypeScript config
├── tsconfig.build.json
├── biome.json       # Lint + format
├── vitest.config.ts # Tests
├── .editorconfig
├── .gitignore
├── .npmrc
├── AGENTS.md
├── LICENSE
└── README.md
```

---

## 1.2 Root package.json

```jsonc
{
  "name": "ctrodoc",
  "private": true,
  "workspaces": [
    "packages/*"
  ],
  "scripts": {
    "build": "npm run build --workspaces",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:coverage": "vitest run --coverage",
    "lint": "biome check .",
    "lint:fix": "biome check --write .",
    "format": "biome format .",
    "format:fix": "biome format --write .",
    "typecheck": "tsc -p tsconfig.build.json --noEmit",
    "clean": "rimraf packages/*/dist apps/*/.next",
    "prepare": "husky"
  },
  "devDependencies": {
    "@biomejs/biome": "^2.4.16",
    "@types/node": "^25.9.2",
    "husky": "^9.1.7",
    "lint-staged": "^16.4.0",
    "rimraf": "^6.1.3",
    "tsup": "^8.5.1",
    "typescript": "^6.0.3",
    "vitest": "^4.1.8"
  },
  "lint-staged": {
    "*.{ts,tsx}": [
      "biome check --write",
      "biome format"
    ],
    "*.{json,md,yaml}": [
      "biome format"
    ]
  },
  "engines": {
    "node": ">=20"
  }
}
```

---

## 1.3 TypeScript Configuration

### tsconfig.json (base)

```jsonc
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "lib": ["ES2022"],
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "exactOptionalPropertyTypes": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "isolatedModules": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "types": ["node"]
  },
  "exclude": ["node_modules", "dist", "apps", "**/*.test.ts"]
}
```

### tsconfig.build.json

```jsonc
{
  "extends": "./tsconfig.json",
  "compilerOptions": {
    "noEmit": true
  },
  "include": ["packages/*/src"],
  "exclude": ["**/__tests__"]
}
```

---

## 1.4 Biome Configuration

```jsonc
{
  "$schema": "https://biomejs.dev/schemas/2.4.16/schema.json",
  "files": {
    "includes": ["**/*", "!!apps", "!!dist", "!!**/.next", "!!**/.vercel"]
  },
  "linter": {
    "enabled": true,
    "rules": {
      "recommended": true,
      "complexity": {
        "noForEach": "off"
      },
      "style": {
        "noNonNullAssertion": "warn",
        "useConst": "error"
      },
      "suspicious": {
        "noExplicitAny": "warn"
      }
    }
  },
  "formatter": {
    "enabled": true,
    "indentStyle": "space",
    "indentWidth": 2,
    "lineWidth": 100
  },
  "javascript": {
    "formatter": {
      "semicolons": "asNeeded",
      "trailingCommas": "all",
      "quoteStyle": "double"
    }
  }
}
```

---

## 1.5 Vitest Configuration

```ts
import { defineConfig } from "vitest/config"

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    include: ["packages/*/src/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["packages/*/src/**"],
      thresholds: {
        branches: 85,
        functions: 85,
        lines: 85,
        statements: 85,
      },
    },
  },
})
```

---

## 1.6 Per-Package Scaffold

Every package under `packages/*` gets:

```
packages/<name>/
├── src/
│   └── index.ts          # Single entry: "export const name = 'placeholder'"
├── src/__tests__/
│   └── index.test.ts     # Single test: import name, assert truthy
├── package.json
├── tsconfig.json
└── tsup.config.ts
```

### Generic tsup.config.ts

```ts
import { defineConfig } from "tsup"

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm", "cjs"],
  dts: true,
  clean: true,
  minify: false,
  sourcemap: true,
  splitting: false,
})
```

### Generic package.json

```jsonc
{
  "name": "@ctrodoc/<name>",
  "version": "0.0.1",
  "description": "<description>",
  "type": "module",
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "import": "./dist/index.js",
      "require": "./dist/index.cjs"
    }
  },
  "main": "./dist/index.cjs",
  "module": "./dist/index.js",
  "types": "./dist/index.d.ts",
  "files": ["dist"],
  "scripts": {
    "build": "tsup",
    "dev": "tsup --watch",
    "test": "vitest run",
    "typecheck": "tsc --noEmit"
  },
  "engines": {
    "node": ">=20"
  },
  "sideEffects": false,
  "publishConfig": {
    "access": "public",
    "provenance": false
  }
}
```

### Generic tsconfig.json (per package)

```jsonc
{
  "extends": "../../tsconfig.json",
  "compilerOptions": {
    "outDir": "./dist",
    "rootDir": "./src"
  },
  "include": ["src"]
}
```

---

## 1.7 CI Workflow

`.github/workflows/ci.yml`:

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  quality:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        node-version: [20, 22]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: ${{ matrix.node-version }}
          cache: npm
      - run: npm ci
      - run: npm run lint
      - run: npm run typecheck
      - run: npm test
      - run: npm run build
```

---

## 1.8 Release Workflow

`.github/workflows/release.yml`:

```yaml
name: Release

on:
  push:
    branches: [main]
    paths:
      - 'packages/*/package.json'

concurrency: ${{ github.workflow }}-${{ github.ref }}

jobs:
  release:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
          registry-url: 'https://registry.npmjs.org'
      - run: npm ci
      - run: npm run build
      - name: Publish changed packages
        run: |
          for dir in packages/*/; do
            pkg=$(basename "$dir")
            if git diff HEAD~1 --name-only | grep -q "^packages/$pkg/"; then
              cd "$dir"
              npm publish
              cd ../..
            fi
          done
        env:
          NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}
```

---

## 1.9 Support Files

### .editorconfig

```ini
root = true

[*]
indent_style = space
indent_size = 2
end_of_line = lf
charset = utf-8
trim_trailing_whitespace = true
insert_final_newline = true

[*.md]
trim_trailing_whitespace = false

[*.bat]
end_of_line = crlf

[*.cmd]
end_of_line = crlf

[*.ps1]
end_of_line = crlf
```

### .gitignore

```
node_modules/
dist/
*.tsbuildinfo
.env
.env.local
coverage/
.next/
.vercel/
```

### .npmrc

```
engine-strict=true
```

### LICENSE

MIT (same as ctroenv)

---

## 1.10 Verification Checklist

- [ ] `npm install` at root installs all workspace packages
- [ ] `npm run build` builds all packages to `dist/`
- [ ] `npm test` passes with coverage thresholds
- [ ] `npm run lint` passes with no errors
- [ ] `npm run typecheck` passes with strict mode
- [ ] CI workflow passes on PR
- [ ] `npm pack` in each package produces correct output
- [ ] Each package's `exports` map resolves `.`, `./package.json`
- [ ] ESM and CJS imports both work
