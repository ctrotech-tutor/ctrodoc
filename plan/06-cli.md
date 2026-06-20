# Phase 6 — `create-ctrodoc` — CLI Scaffolding Tool

**Goal:** A `npm create ctrodoc` CLI that scaffolds a new documentation site in
seconds. Opinionated defaults, interactive prompts, zero-config output.

---

## 6.1 Why a CLI

| Benefit | Detail |
|---------|--------|
| **Zero-config start** | Run one command, get a working docs site |
| **Standardized structure** | Every project follows the same conventions |
| **Fast onboarding** | No reading setup docs — just `npm create ctrodoc` |
| **Template foundation** | Provides example MDX files, meta.json, layouts |

---

## 6.2 Package Structure

```
packages/cli/
├── src/
│   ├── cli.ts                # Entry point (bin)
│   ├── commands/
│   │   ├── init.ts           # Create new docs project
│   │   └── add.ts            # Add component/page to existing project
│   ├── utils/
│   │   ├── template.ts       # File generation from templates
│   │   ├── prompts.ts        # Interactive user prompts
│   │   ├── files.ts          # File system operations
│   │   └── logger.ts         # Terminal output styling
│   ├── templates/
│   │   ├── app/
│   │   │   ├── layout.tsx.hbs
│   │   │   ├── globals.css.hbs
│   │   │   ├── page.tsx.hbs
│   │   │   ├── docs/[[...slug]]/page.tsx.hbs
│   │   │   └── og/route.tsx.hbs
│   │   ├── content/
│   │   │   ├── docs/
│   │   │   │   ├── meta.json.hbs
│   │   │   │   ├── index.mdx.hbs
│   │   │   │   └── getting-started.mdx.hbs
│   │   │   └── blog/
│   │   │       └── hello-world.mdx.hbs
│   │   ├── lib/
│   │   │   └── source.ts.hbs
│   │   └── static/
│   │       ├── icon.svg
│   │       └── og-img.png
│   └── index.ts              # Programmatic API
├── package.json
├── tsconfig.json
└── tsup.config.ts
```

---

## 6.3 CLI Entry Point

```ts
// cli.ts
#!/usr/bin/env node

import { init } from './commands/init'

async function main() {
  const command = process.argv[2]

  switch (command) {
    case 'init':
    case undefined:    // Default to init
      await init()
      break
    case 'add':
      await add()
      break
    case '--help':
    case '-h':
      showHelp()
      break
    case '--version':
    case '-v':
      showVersion()
      break
    default:
      console.error(`Unknown command: ${command}`)
      showHelp()
      process.exit(1)
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
```

---

## 6.4 Interactive Prompts

```ts
// prompts.ts — uses @clack/prompts for beautiful terminal UI

import * as p from '@clack/prompts'

async function getProjectInfo() {
  return await p.group({
    projectName: () =>
      p.text({
        message: 'Project name (e.g., my-docs)',
        placeholder: 'my-docs',
        validate: (value) => {
          if (!value) return 'Project name is required'
          if (!/^[a-z0-9-]+$/.test(value)) return 'Use lowercase letters, numbers, and hyphens'
        },
      }),

    description: () =>
      p.text({
        message: 'Short description',
        placeholder: 'Documentation for my awesome library',
      }),

    packageManager: () =>
      p.select({
        message: 'Package manager',
        options: [
          { value: 'npm', label: 'npm' },
          { value: 'pnpm', label: 'pnpm' },
          { value: 'yarn', label: 'Yarn' },
          { value: 'bun', label: 'Bun' },
        ],
        initial: 'npm',
      }),

    includeBlog: () =>
      p.confirm({
        message: 'Include a blog?',
        initialValue: false,
      }),

    includeAPIRef: () =>
      p.confirm({
        message: 'Include TypeScript API reference?',
        initialValue: true,
      }),

    typescriptSource: (opts) =>
      opts.results.includeAPIRef
        ? p.text({
            message: 'Path to TypeScript source for API reference',
            placeholder: 'src/index.ts',
          })
        : undefined,

    features: () =>
      p.multiselect({
        message: 'Additional features',
        options: [
          { value: 'search', label: 'Full-text search', hint: 'Fuse.js + cmdk' },
          { value: 'analytics', label: 'Analytics', hint: 'Plausible + Umami' },
          { value: 'feedback', label: 'Feedback widget', hint: 'Thumbs up/down' },
        ],
        initial: ['search'],
      }),
  })
}
```

---

## 6.5 File Generation

```ts
// templates/lib/source.ts.hbs

import { createSource } from '@ctrodoc/core'
import { createNextSource } from '@ctrodoc/nextjs'

export const docs = createNextSource(
  createSource({
    directory: 'content/docs',
    schema: {
      title: { type: 'string', required: true },
      description: { type: 'string' },
    },
  }),
)

{{#if includeBlog}}
export const blog = createNextSource(
  createSource({
    directory: 'content/blog',
    schema: {
      title: { type: 'string', required: true },
      description: { type: 'string' },
      date: { type: 'date', required: true },
      author: { type: 'string', required: true },
      tags: { type: 'string[]' },
    },
  }),
)
{{/if}}
```

```ts
// templates/app/layout.tsx.hbs

import type { ReactNode } from 'react'
import { Providers } from '@ctrodoc/nextjs'
import { fontSans, fontMono } from '@ctrodoc/ui/fonts'
import './globals.css'

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${fontSans.variable} ${fontMono.variable}`} suppressHydrationWarning>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
```

```ts
// templates/content/docs/meta.json

[
  "index",
  "getting-started"
]
```

---

## 6.6 Generated File Tree

```
my-docs/
├── app/
│   ├── layout.tsx
│   ├── globals.css
│   ├── page.tsx                    # Landing page
│   ├── docs/[[...slug]]/page.tsx  # Docs catch-all
│   └── og/route.tsx               # OG image generation
├── content/
│   ├── docs/
│   │   ├── meta.json              # Navigation structure
│   │   ├── index.mdx              # Docs home page
│   │   └── getting-started.mdx    # First doc page
│   └── blog/                      # (if --blog)
│       └── hello-world.mdx
├── lib/
│   └── source.ts                  # Source configuration
├── public/
│   ├── icon.svg                   # Favicon
│   └── og-img.png                 # Default OG image
├── package.json
├── tsconfig.json
├── next.config.ts
├── postcss.config.mjs
├── .gitignore
└── README.md
```

---

## 6.7 init Command Flow

```
$ npm create ctrodoc
✔ Project name … my-docs
✔ Description … Documentation for my awesome library
✔ Package manager … npm
✔ Include a blog? … yes
✔ Include TypeScript API reference? … yes
✔ Path to TypeScript source … src/index.ts
✔ Additional features … search, feedback

Creating project at ./my-docs...

  ◇  Created app/layout.tsx
  ◇  Created app/globals.css
  ◇  Created app/page.tsx
  ◇  Created app/docs/[[...slug]]/page.tsx
  ◇  Created app/og/route.tsx
  ◇  Created content/docs/meta.json
  ◇  Created content/docs/index.mdx
  ◇  Created content/docs/getting-started.mdx
  ◇  Created content/blog/hello-world.mdx
  ◇  Created lib/source.ts
  ◇  Created package.json
  ◇  Created tsconfig.json
  ◇  Created next.config.ts
  ◇  Created postcss.config.mjs
  ◇  Created .gitignore
  ◇  Created README.md

Installing dependencies...

Done! Run:
  cd my-docs
  npm run dev
```

---

## 6.8 add Command

```tsx
// Later: add pages, components, or features to existing project

$ npx ctrodoc add search
✔ Adds search dialog with Fuse.js integration

$ npx ctrodoc add page examples/api-examples
✔ Creates content/docs/examples/api-examples.mdx
✔ Updates content/docs/meta.json

$ npx ctrodoc add component callout
✔ Adds callout MDX component (inline, no install needed)
```

---

## 6.9 Template Engine

**No heavy template engine.** Use simple string interpolation in JavaScript:

```ts
// utils/template.ts

function renderTemplate(template: string, variables: Record<string, unknown>): string {
  return template.replace(/\{\{(#if (\w+))\}\}([\s\S]*?)\{\{\/if\}\}/g, (match, _, key, content) => {
    return variables[key] ? content : ''
  })
  .replace(/\{\{(\w+)\}\}/g, (match, key) => {
    return String(variables[key] ?? match)
  })
}
```

Handlebars-style `{{variable}}` and `{{#if condition}}...{{/if}}` only.
No expression evaluation — keeps it safe and simple.

---

## 6.10 tsup.config.ts (CLI-specific)

```ts
import { defineConfig } from "tsup"

export default defineConfig([
  {
    // CLI binary — bundled for npx compatibility
    entry: ["src/cli.ts"],
    format: ["esm"],
    dts: false,
    clean: true,
    minify: true,
    sourcemap: true,
    splitting: false,
    // Bundle everything so npx works without install
    noExternal: ["@clack/prompts", "picocolors"],
  },
  {
    // Library API — standard ESM + CJS
    entry: ["src/index.ts"],
    format: ["esm", "cjs"],
    dts: true,
    clean: false,
    minify: false,
    sourcemap: true,
    splitting: false,
  },
])
```

---

## 6.11 Dependencies

| Package | Version | Why |
|---------|---------|-----|
| `@clack/prompts` | ^0.10 | Interactive terminal prompts |
| `picocolors` | ^1.1 | Terminal colors |

---

## 6.12 Acceptance Criteria

- [ ] `npm create ctrodoc` creates a working docs site
- [ ] All prompts validate input correctly
- [ ] Generated site runs with `npm run dev`
- [ ] Generated site builds with `npm run build`
- [ ] Blog optionality works (prompt → included or skipped)
- [ ] API reference optionality works
- [ ] Generated meta.json is valid
- [ ] All template variables are correctly interpolated
- [ ] Error states: invalid dir, existing dir, network failure handled
- [ ] CLI `--help` and `--version` work
- [ ] `add` command extends existing project correctly
- [ ] Terminal output is clean with appropriate colors
