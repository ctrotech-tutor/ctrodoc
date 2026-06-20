# Phase 8 — Polish, Documentation & Release

**Goal:** Production-ready CtroDocs. Documentation site for CtroDocs itself,
npm publishing, CI/CD, and launch.

---

## 8.1 Documentation for CtroDocs

The CtroDocs docs site should itself be built with CtroDocs (total dogfood).

### Content Structure

```
apps/www/
├── content/
│   ├── docs/
│   │   ├── meta.json
│   │   ├── index.mdx                    # Overview / landing
│   │   ├── getting-started/
│   │   │   ├── installation.mdx         # npm create ctrodoc
│   │   │   ├── quickstart.mdx           # First docs site in 5 min
│   │   │   └── configuration.mdx        # Source config, meta.json
│   │   ├── guides/
│   │   │   ├── content-creation.mdx     # Writing MDX, frontmatter
│   │   │   ├── navigation.mdx           # meta.json deep dive
│   │   │   ├── custom-components.mdx    # Adding custom MDX components
│   │   │   ├── theming.mdx              # CSS variables, dark mode
│   │   │   ├── search.mdx               # Search configuration
│   │   │   ├── api-reference.mdx        # Using @ctrodoc/tsdoc
│   │   │   ├── analytics.mdx            # Plausible + Umami setup
│   │   │   ├── deployment.mdx           # Vercel, static export
│   │   │   └── migration.mdx            # Migrating from Fumadocs/etc
│   │   ├── api/
│   │   │   ├── core.mdx                 # @ctrodoc/core API ref
│   │   │   ├── ui.mdx                   # @ctrodoc/ui components
│   │   │   ├── nextjs.mdx               # @ctrodoc/nextjs API
│   │   │   ├── tsdoc.mdx                # @ctrodoc/tsdoc API
│   │   │   └── cli.mdx                  # CLI commands
│   │   └── examples/
│   │       ├── blog.mdx                 # Blog setup example
│   │       └── multi-source.mdx         # Multiple content sources
│   └── blog/
│       ├── hello-world.mdx
│       └── releasing-ctrodocs.mdx       # Launch blog post
├── app/
│   ├── layout.tsx
│   ├── globals.css
│   ├── page.tsx                         # Marketing landing page
│   ├── docs/[[...slug]]/page.tsx
│   ├── blog/[[...slug]]/page.tsx
│   └── og/route.tsx
├── lib/
│   └── source.ts
├── package.json
└── next.config.ts
```

### Pages to Write

| Page | Audience | Priority |
|------|----------|----------|
| Home / Landing | New users | P0 |
| Installation + Quickstart | New users | P0 |
| Content creation guide | Content authors | P0 |
| Navigation | Content authors | P0 |
| Custom components | Developers | P1 |
| Theming | Designers | P1 |
| Search | All | P1 |
| API reference | Developers | P1 |
| Deployment | DevOps | P1 |
| Migration guide | Existing Fumadocs users | P2 |
| About / Changelog | All | P2 |

---

## 8.2 README.md

```md
# CtroDocs

**Write docs once, ship everywhere.**

A Fumadocs-style documentation framework for the modern TypeScript ecosystem.
Drop it into any library project and get beautiful docs, search, API reference,
and theming out of the box.

## Quick Start

```bash
npm create ctrodoc@latest
cd my-docs
npm run dev
```

## Packages

| Package | Description |
|---------|-------------|
| `@ctrodoc/core` | Content engine — source API, file reader, navigation, search |
| `@ctrodoc/ui` | UI kit — Tailwind preset, shadcn components, theme tokens |
| `@ctrodoc/nextjs` | Next.js integration — layouts, MDX pipeline, search |
| `@ctrodoc/tsdoc` | TypeScript API reference — auto-generate from source |
| `create-ctrodoc` | CLI scaffolding tool |

## Features

- **MDX + Markdown** — Write docs in MDX or plain markdown
- **Full-text search** — Fuse.js + cmdk command palette (Ctrl+K)
- **Auto navigation** — Generate sidebar from meta.json
- **Table of contents** — IntersectionObserver-based TOC sidebar
- **Code highlighting** — Shiki dual-theme (light/dark)
- **Dark mode** — Light/dark/system with next-themes
- **TypeScript API ref** — Auto-generate API docs from source code
- **Blog** — Blog collection alongside documentation
- **Responsive** — Mobile sidebar as sheet, adaptive layout
- **Customizable** — Everything is a CSS variable

## License

MIT
```

---

## 8.3 npm Package.json Fields

Every package gets proper package.json metadata:

```jsonc
{
  "name": "@ctrodoc/core",
  "version": "0.1.0",
  "description": "Content engine for CtroDocs — source API, navigation, search index",
  "type": "module",
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "import": "./dist/index.js",
      "require": "./dist/index.cjs"
    },
    "./package.json": "./package.json"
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
  "repository": {
    "type": "git",
    "url": "git+https://github.com/ctrotech-tutor/ctrodoc.git",
    "directory": "packages/core"
  },
  "homepage": "https://ctrodoc.dev",
  "bugs": "https://github.com/ctrotech-tutor/ctrodoc/issues",
  "license": "MIT",
  "publishConfig": {
    "access": "public",
    "provenance": false
  },
  "keywords": [
    "documentation",
    "docs",
    "mdx",
    "nextjs",
    "fumadocs",
    "typescript"
  ]
}
```

### Package Versioning Strategy

| Package | Initial Version | Versioning | Notes |
|---------|----------------|------------|-------|
| `@ctrodoc/core` | 0.1.0 | Independent | Stable API is critical |
| `@ctrodoc/ui` | 0.1.0 | Independent | May change with shadcn updates |
| `@ctrodoc/nextjs` | 0.1.0 | Independent | Tied to Next.js versions |
| `@ctrodoc/tsdoc` | 0.1.0 | Independent | Experimental in v0.x |
| `create-ctrodoc` | 0.1.0 | Independent | Minor changes common |

**Pre-1.0 policy:**
- 0.1.0: Initial release after dogfooding
- 0.2.0+: Breaking changes allowed with migration notes
- All packages move to 1.0.0 simultaneously when API stabilizes

---

## 8.4 Release Checklist

### Pre-release

- [ ] All Phase 1-7 tasks complete
- [ ] All tests pass with coverage thresholds
- [ ] All dogfooding issues resolved
- [ ] Documentation site deployed at `ctrodoc.dev`
- [ ] README.md written for each package
- [ ] LICENSE, CODE_OF_CONDUCT, CONTRIBUTING, SECURITY files in place
- [ ] CI/CD workflows tested (including actual npm publish dry run)
- [ ] Changelog written (manually, from commit log)
- [ ] Version bumped in all package.json files
- [ ] Bundle size checked (each package < 50KB gzip)
- [ ] `npm pack` tested for each package

### Release

- [ ] Push to main → CI runs
- [ ] Manual `npm publish` in each package (or automated workflow)
- [ ] Verify packages are visible on npm
- [ ] Install from npm in a clean project → works
- [ ] `npm create ctrodoc@latest` works
- [ ] Post on Twitter/X, GitHub Releases
- [ ] Blog post on `ctrodoc.dev/blog`

### Post-release

- [ ] Monitor npm installs/downloads
- [ ] Watch for GitHub issues
- [ ] Plan v0.2.0 with community feedback

---

## 8.5 Version Compatibility Matrix

| @ctrodoc/pkg | Next.js | React | Node.js | TypeScript |
|--------------|---------|-------|---------|------------|
| core | N/A | N/A | >=20 | >=5.5 |
| ui | N/A | >=19 | >=20 | >=5.5 |
| nextjs | >=16 | >=19 | >=20 | >=5.5 |
| tsdoc | N/A | >=19 | >=20 | >=5.5 |
| cli | N/A | N/A | >=20 | N/A |

---

## 8.6 Bundle Size Targets

| Package | Target (gzip) | Current (est.) |
|---------|---------------|----------------|
| `@ctrodoc/core` | < 10 KB | (build-time only) |
| `@ctrodoc/ui` | < 30 KB | (depends on components) |
| `@ctrodoc/nextjs` | < 20 KB | (SSR-only) |
| `@ctrodoc/tsdoc` | < 15 KB | (build-time only) |
| `create-ctrodoc` | < 100 KB | (bundled for npx) |

---

## 8.7 GitHub Repository Setup

```
Repository: github.com/ctrotech-tutor/ctrodoc

Topics: documentation, docs, mdx, nextjs, fumadocs, typescript

Description: A Fumadocs-style documentation framework for TypeScript libraries.
  Drop it in, add content, get beautiful docs with search, API reference, and theming.

Website: https://ctrodoc.dev
```

### GitHub Configuration

- Branch protection on `main` (require PR, require CI)
- Issue templates: Bug report, Feature request, Question
- Pull request template
- Dependabot for dependency updates
- CODEOWNERS file
- Discussions enabled (for Q&A)

---

## 8.8 Acceptance Criteria

- [ ] All packages published to npm
- [ ] `npm create ctrodoc@latest` works end-to-end
- [ ] Documentation site live at `ctrodoc.dev`
- [ ] All dogfooding sites migrated and live
- [ ] CI/CD fully automated
- [ ] Bundle sizes within targets
- [ ] Changelog published
- [ ] GitHub repository configured with issues, PR templates, discussions
- [ ] Version 0.1.0 tagged and released
