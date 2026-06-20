# CtroDocs — AI Agent Guide

## Project Structure

```
ctrodoc/
├── packages/        # npm workspace packages
│   ├── core/        # @ctrodoc/core — content engine
│   ├── ui/          # @ctrodoc/ui — design system
│   ├── nextjs/      # @ctrodoc/nextjs — Next.js integration
│   ├── tsdoc/       # @ctrodoc/tsdoc — TypeScript API ref
│   └── cli/         # create-ctrodoc — CLI scaffold
├── plan/            # Phase build plans
├── apps/            # Demo + docs sites
├── .github/         # CI/CD workflows
├── package.json     # Root workspace (npm workspaces)
├── tsconfig.json    # Base TypeScript config
├── biome.json       # Lint + format
└── vitest.config.ts # Tests
```

## Commands

- `npm run build` — Build all packages
- `npm test` — Run tests
- `npm run lint` — Lint code
- `npm run format` — Format code
- `npm run typecheck` — TypeScript check

## Conventions

- TypeScript strict mode
- Biome for linting/formatting (semicolons: asNeeded, trailing commas: all, double quotes)
- ESM + CJS dual output via tsup
- Vitest for testing
- Conventional commits (feat:, fix:, docs:, chore:, refactor:, test:, ci:)
- All packages publish to npm with `access: public`
