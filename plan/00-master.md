# CtroDocs — Master Build Plan

> **Write docs once, ship everywhere.**
>
> A Fumadocs-style documentation framework purpose-built for the Ctrotech ecosystem.
> Drop it into any library project and get beautiful docs, search, API reference,
> and theming out of the box — no scaffolding from scratch ever again.

---

## The Problem

Every Ctrotech library (ctrodb, ctroenv, ctrovalidate) has its own hand-built docs
site. They share ~80% of the same architecture — Next.js App Router, MDX processing,
sidebar navigation, TOC, search, theme toggle — but each is an independent copy.
Starting a new library means duplicating and re-configuring everything.

## The Solution

**CtroDocs** — a set of npm packages extracted from the common patterns across
existing docs sites. Install, configure, add content, done.

---

## Package Architecture

```
@ctrodoc/core        # Content engine — source API, file reader, nav tree, search index
@ctrodoc/ui          # UI kit — shadcn-based components, Tailwind preset, theme tokens
@ctrodoc/nextjs      # Next.js integration — layouts, MDX pipeline, route handlers
@ctrodoc/tsdoc       # TypeScript API reference — auto-generate from source code
create-ctrodoc       # CLI scaffolding tool
```

---

## Guiding Principles

| Principle | Rationale |
|-----------|-----------|
| **Content-first API** | Simple source-based content loading. No magic. |
| **Separation of concerns** | `core` has zero React/Next deps. `nextjs` has zero content logic. `ui` has zero business logic. |
| **Zero-runtime core** | `@ctrodoc/core` is build-time only (Node.js file system). Not shipped to browser. |
| **Fumadocs-compatible patterns** | Follow established mental models so users feel at home. |
| **All content is Markdown** | MDX when you need components, MD when you don't. Transparent. |
| **Search works out of the box** | Build-time index + Fuse.js. No external services. |
| **Themeable by design** | CSS variables for everything. Drop-in light/dark. shadcn-style tokens. |
| **Dogfood first** | Every package is validated by migrating real Ctrotech docs sites. |
| **Public npm from day one** | Build with external consumers in mind. No internal shortcuts. |

---

## Technology Stack

| Layer | Choice | Why |
|-------|--------|-----|
| **Runtime** | Node.js >=20, ESM only | Matches ctroenv. Modern, fast. |
| **Language** | TypeScript 5.8+, strict mode | Industry standard. |
| **Build** | tsup (tsup ^8.5) | Same as ctroenv. Fast, simple, dts generation. |
| **Lint/Format** | Biome ^2.4 | Same as ctroenv. Fast, unified. |
| **Test** | Vitest ^4.1 | Same as ctroenv. Vite-native, fast. |
| **Package Manager** | npm workspaces | Same as ctroenv. No extra tooling. |
| **Versioning** | independent (manual) | Packages evolve at different rates. |
| **Content** | MDX v3 + gray-matter | Frontmatter parsing. |
| **MDX Compiler** | next-mdx-remote ^6.0 | Proven in both existing docs sites. |
| **Code Highlighting** | shiki ^4.2 (dual-theme) | ctrodb-docs pattern. Best-in-class. |
| **Theme** | next-themes ^0.4 | Light/dark with system detection. |
| **CSS** | Tailwind CSS v4 + tw-animate-css | Modern, utility-first. |
| **UI** | shadcn/ui ^4.11 (radix-ui ^1.6) | Accessible, composable primitives. |
| **Search** | Fuse.js ^7.4 + cmdk ^1.0 | Client-side fuzzy search. |
| **Icons** | lucide-react ^1.20 | Consistent iconography. |
| **Typography** | @tailwindcss/typography ^0.5 | Prose styling. |
| **Fonts** | Geist (sans) + JetBrains Mono (mono) | next/font/google. |
| **Type Parser** | ts-morph ^26 | Parse TypeScript source for API reference. |

---

## Phases at a Glance

| Phase | Name | Key Deliverable |
|-------|------|-----------------|
| **1** | Foundation | Monorepo setup, tooling, CI configs |
| **2** | Core Engine | `@ctrodoc/core` — source API, navigation, search index |
| **3** | UI Kit | `@ctrodoc/ui` — Tailwind preset, shadcn kit, theme tokens |
| **4** | Next.js Integration | `@ctrodoc/nextjs` — layouts, MDX pipeline, components |
| **5** | TypeScript API Ref | `@ctrodoc/tsdoc` — auto-generate API docs from source |
| **6** | CLI Scaffold | `create-ctrodoc` — project generation |
| **7** | Dogfooding | Migrate ctroenv → CtroDocs |
| **8** | Polish & Release | Docs for CtroDocs, npm publish, CI/CD |

---

## File Tree (Target)

```
ctrodoc/
├── .github/
│   └── workflows/
│       ├── ci.yml            # Test + lint + typecheck + build
│       └── release.yml       # npm publish
├── packages/
│   ├── core/
│   │   ├── src/
│   │   │   ├── source.ts         # Source API (createSource)
│   │   │   ├── reader.ts         # File-system reader
│   │   │   ├── navigation.ts     # Navigation tree builder
│   │   │   ├── frontmatter.ts    # Frontmatter parsing (gray-matter wrapper)
│   │   │   ├── search.ts         # Search index builder
│   │   │   ├── types.ts          # Shared types
│   │   │   ├── utils.ts          # Helpers
│   │   │   └── index.ts          # Public exports
│   │   ├── src/__tests__/
│   │   │   ├── source.test.ts
│   │   │   ├── reader.test.ts
│   │   │   ├── navigation.test.ts
│   │   │   └── search.test.ts
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── tsup.config.ts
│   ├── ui/
│   │   ├── src/
│   │   │   ├── components/
│   │   │   │   ├── button.tsx
│   │   │   │   ├── badge.tsx
│   │   │   │   ├── card.tsx
│   │   │   │   ├── separator.tsx
│   │   │   │   ├── sheet.tsx
│   │   │   │   ├── dialog.tsx
│   │   │   │   ├── dropdown-menu.tsx
│   │   │   │   ├── command.tsx
│   │   │   │   └── ...
│   │   │   ├── theme/
│   │   │   │   ├── preset.ts       # Tailwind v4 CSS preset
│   │   │   │   ├── tokens.css      # CSS variable definitions
│   │   │   │   └── fonts.ts        # Geist font config
│   │   │   ├── utils.ts            # cn() + helpers
│   │   │   └── index.ts
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── tsup.config.ts
│   ├── nextjs/
│   │   ├── src/
│   │   │   ├── components/
│   │   │   │   ├── docs-layout.tsx
│   │   │   │   ├── sidebar.tsx
│   │   │   │   ├── sidebar-item.tsx
│   │   │   │   ├── sidebar-group.tsx
│   │   │   │   ├── toc.tsx
│   │   │   │   ├── breadcrumbs.tsx
│   │   │   │   ├── prev-next.tsx
│   │   │   │   ├── navbar.tsx
│   │   │   │   ├── search-dialog.tsx
│   │   │   │   ├── theme-toggle.tsx
│   │   │   │   ├── last-updated.tsx
│   │   │   │   └── providers.tsx
│   │   │   ├── mdx/
│   │   │   │   ├── compile.ts       # MDX compilation pipeline
│   │   │   │   ├── components.tsx   # Custom MDX components
│   │   │   │   ├── install-tabs.tsx
│   │   │   │   ├── callout.tsx
│   │   │   │   ├── steps.tsx
│   │   │   │   ├── file-tree.tsx
│   │   │   │   ├── image.tsx
│   │   │   │   ├── tabs.tsx
│   │   │   │   └── api-ref.tsx
│   │   │   ├── source.ts           # Source → Next.js integration helpers
│   │   │   ├── route.ts            # Route handler helpers (generateStaticParams, etc.)
│   │   │   ├── og.ts               # OG image generation
│   │   │   └── index.ts
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── tsup.config.ts
│   ├── tsdoc/
│   │   ├── src/
│   │   │   ├── parser.ts          # ts-morph source parser
│   │   │   ├── generator.ts       # JSON → page data transformer
│   │   │   ├── types.ts           # API reference types
│   │   │   ├── renderer.tsx       # React component renderer
│   │   │   └── index.ts
│   │   ├── src/__tests__/
│   │   │   ├── parser.test.ts
│   │   │   └── fixtures/
│   │   │       └── sample.ts
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── tsup.config.ts
│   └── cli/
│       ├── src/
│       │   ├── commands/
│       │   │   ├── init.ts        # Create new docs project
│       │   │   ├── build.ts       # Build search index
│       │   │   └── dev.ts         # Dev server (delegate to next)
│       │   ├── utils/
│       │   │   ├── template.ts    # File generation templates
│       │   │   └── prompts.ts     # Interactive prompts
│       │   ├── cli.ts             # CLI entry point (bin)
│       │   └── index.ts           # Programmatic API
│       ├── package.json
│       ├── tsconfig.json
│       └── tsup.config.ts
├── apps/
│   └── demo/
│       ├── content/
│       │   ├── docs/
│       │   │   ├── meta.json
│       │   │   ├── getting-started.mdx
│       │   │   ├── installation.mdx
│       │   │   └── ...
│       │   └── blog/
│       │       └── hello-world.mdx
│       ├── app/
│       │   ├── layout.tsx
│       │   ├── globals.css
│       │   ├── page.tsx
│       │   ├── docs/[[...slug]]/page.tsx
│       │   ├── blog/[[...slug]]/page.tsx
│       │   └── og/route.tsx
│       ├── public/
│       ├── lib/
│       │   └── source.ts          # Source configuration
│       ├── package.json
│       └── next.config.ts
├── plan/
│   ├── 00-master.md               # ← You are here
│   ├── 01-foundation.md
│   ├── 02-core.md
│   ├── 03-ui.md
│   ├── 04-nextjs.md
│   ├── 05-tsdoc.md
│   ├── 06-cli.md
│   ├── 07-dogfood.md
│   └── 08-publish.md
├── package.json                    # Root workspace config
├── tsconfig.json                   # Base TypeScript config
├── tsconfig.build.json             # Build typecheck config
├── biome.json                      # Linting + formatting
├── vitest.config.ts                # Test configuration
├── .editorconfig
├── .gitignore
├── .npmrc
├── AGENTS.md
├── LICENSE
└── README.md
```

---

## Migration Strategy

| Project | Docs Engine | Target | When |
|---------|------------|--------|------|
| ctroenv | Custom Next.js + MDX | @ctrodoc/* | Phase 7 (dogfood) |
| ctrodb-docs | Custom Next.js + MDX | @ctrodoc/* | Phase 7 |
| ctrovalidate | Custom Next.js + MDX | @ctrodoc/* | Post-release |
| ctrovalidate-old | VitePress | Archive | Post-release |

---

## Key Interfaces (Design Targets)

```ts
// === User-facing API (what users write) ===

// lib/source.ts — define your content sources
import { createSource } from '@ctrodoc/core'

export const docs = createSource({
  directory: 'content/docs',
})

export const blog = createSource({
  directory: 'content/blog',
  schema: {
    date: { type: 'date', required: true },
    author: { type: 'string', required: true },
    tags: { type: 'string[]' },
  },
})

// app/docs/[[...slug]]/page.tsx — catch-all route
import { docs } from '@/lib/source'
import { DocPage } from '@ctrodoc/nextjs'

export const { generateStaticParams } = docs
export default async function Page({ params }) {
  const page = await docs.getPage(params.slug)
  return <DocPage page={page} />
}

// app/layout.tsx — root layout with components
import { DocsLayout, Navbar, Sidebar, SearchDialog } from '@ctrodoc/nextjs'
import { docs } from '@/lib/source'

export default function Layout({ children }) {
  return (
    <DocsLayout
      sidebar={<Sidebar tree={docs.getNavigation()} />}
      navbar={<Navbar items={navItems} />}
      search={<SearchDialog sources={[docs]} />}
    >
      {children}
    </DocsLayout>
  )
}
```

---

## Error Handling Philosophy

Every failure mode must be handled explicitly:

| Scenario | Handling |
|----------|----------|
| Missing page file | Return null from `getPage()`, 404 in route handler |
| Malformed frontmatter | Error with file path + parse details |
| Invalid meta.json | Schema validation with clear error messages |
| MDX compilation error | In dev: error overlay with source map. In prod: build failure |
| Missing search index | Graceful no-results state with rebuild suggestion |
| ts-morph parse failure | Skip file, warn with file path |
| Circular nav references | Detect and error with cycle path |
| Missing peer deps | Clear peer dependency error on install |
| Wrong Node version | engines check in package.json |
| Content directory missing | Clear "create content/ or configure source" error |
