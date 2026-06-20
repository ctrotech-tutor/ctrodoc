# Phase 4 — `@ctrodoc/nextjs` — Next.js Integration

**Goal:** The rendering layer. Provides layouts, MDX compilation, page components,
and search UI — everything needed to turn a `@ctrodoc/core` source into a fully
functional Next.js docs site.

---

## 4.1 Why a Separate Next.js Package

| Reason | Detail |
|--------|--------|
| **Framework decoupling** | Core and UI work without Next.js. Future: Astro, VitePress adapters. |
| **Next.js peer dependency** | Users who don't use Next.js don't pay for it. |
| **ssr / rsc patterns** | All components support React Server Components where possible. |

---

## 4.2 Package Structure

```
packages/nextjs/
├── src/
│   ├── index.ts                    # Public API
│   ├── providers.tsx               # ThemeProvider + SearchProvider
│   ├── source.ts                   # Source → Next.js bridge helpers
│   ├── route.ts                    # Route handler utilities (generateStaticParams, etc.)
│   ├── og.tsx                      # OG image generation
│   ├── mdx/
│   │   ├── compile.ts              # MDX compilation pipeline
│   │   ├── components.tsx          # MDX custom component registry
│   │   ├── install-tabs.tsx        # npm/pnpm/yarn/bun tabs
│   │   ├── callout.tsx             # Info, warning, danger, tip blocks
│   │   ├── steps.tsx               # Numbered procedure steps
│   │   ├── file-tree.tsx           # File tree visualization
│   │   ├── image.tsx               # Optimized image with lightbox
│   │   ├── tabs.tsx                # Generic tab group
│   │   └── api-ref.tsx             # Inline TypeScript API reference (bridges tsdoc)
│   ├── components/
│   │   ├── docs-layout.tsx         # Three-column layout shell
│   │   ├── docs-page.tsx           # Full doc page composition
│   │   ├── blog-page.tsx           # Blog post page
│   │   ├── sidebar.tsx             # Sidebar navigation
│   │   ├── sidebar-item.tsx        # Single nav item
│   │   ├── sidebar-group.tsx       # Collapsible nav group
│   │   ├── toc.tsx                 # Table of contents (right sidebar)
│   │   ├── breadcrumbs.tsx         # Breadcrumb nav with JSON-LD
│   │   ├── prev-next.tsx           # Previous/next page navigation
│   │   ├── navbar.tsx              # Top navigation bar
│   │   ├── search-dialog.tsx       # Search modal with cmdk
│   │   ├── search-data.ts          # Build-time search data generation
│   │   ├── theme-toggle.tsx        # Light/dark toggle
│   │   ├── last-updated.tsx        # Git last-modified display
│   │   └── feedback.tsx            # Thumbs up/down feedback widget
├── package.json
├── tsconfig.json
└── tsup.config.ts
```

---

## 4.3 Source → Next.js Bridge

```ts
// nextjs/src/source.ts

import type { Source } from '@ctrodoc/core'

/**
 * Augment a core Source with Next.js-specific helpers.
 * Used in the user's lib/source.ts file.
 */
export function createNextSource<TFrontmatter = Record<string, unknown>>(
  source: Source<TFrontmatter>,
): NextSource<TFrontmatter>

interface NextSource<TFrontmatter> extends Source<TFrontmatter> {
  /** For generateStaticParams — returns array of { slug: string[] } */
  generateStaticParams(): { slug: string[] }[]

  /** Get page with compiled MDX content */
  getPage(slug: string[]): Promise<NextPage<TFrontmatter> | null>

  /** Get all pages with compiled content */
  getPages(): Promise<NextPage<TFrontmatter>[]>

  /** Get page metadata for generateMetadata */
  getMetadata(slug: string[]): Metadata | null
}

interface NextPage<TFrontmatter> {
  slug: string[]
  frontmatter: TFrontmatter
  content: React.ReactNode   // Compiled MDX
  toc: TocEntry[]
  prev: Link | null
  next: Link | null
  lastUpdated: string | null
}
```

---

## 4.4 Route Helper

```ts
// nextjs/src/route.ts

/**
 * Helper to create the docs route handler pattern.
 * Reduces boilerplate in app/docs/[[...slug]]/page.tsx
 */
export function createDocRoute(source: NextSource, options?: {
  notFound?: React.ReactNode
  loading?: React.ReactNode
}): {
  generateStaticParams: () => { slug: string[] }[]
  Page: (props: { params: Promise<{ slug?: string[] }> }) => Promise<React.ReactNode>
}
```

**Usage in user app:**

```tsx
// app/docs/[[...slug]]/page.tsx
import { docs } from '@/lib/source'
import { createDocRoute } from '@ctrodoc/nextjs'

export const { generateStaticParams, Page } = createDocRoute(docs)
export default Page
```

**Alternative (manual, for more control):**

```tsx
// app/docs/[[...slug]]/page.tsx
import { docs } from '@/lib/source'
import { DocPage } from '@ctrodoc/nextjs'

export async function generateStaticParams() {
  return docs.getSlugs().map(slug => ({ slug }))
}

export async function generateMetadata({ params }: Props) {
  const slug = (await params).slug ?? []
  const page = await docs.getPage(slug)
  if (!page) return {}
  return { title: page.frontmatter.title, description: page.frontmatter.description }
}

export default async function Page({ params }: Props) {
  const slug = (await params).slug ?? []
  const page = await docs.getPage(slug)
  if (!page) return <NotFound />

  return (
    <DocPage
      page={page}
      sidebar={<Sidebar tree={docs.getNavigation()} />}
      navbar={<Navbar items={navItems} />}
    />
  )
}
```

---

## 4.5 MDX Compilation Pipeline

```ts
// nextjs/src/mdx/compile.ts

import { compileMDX } from 'next-mdx-remote/rsc'
import remarkGfm from 'remark-gfm'
import rehypeSlug from 'rehype-slug'
import rehypeAutolinkHeadings from 'rehype-autolink-headings'
import rehypeShiki from '@shikijs/rehype'
import { createDefaultComponents } from './components'

interface CompileOptions {
  /** Additional MDX component overrides */
  components?: Record<string, React.ComponentType>

  /** Additional rehype plugins */
  rehypePlugins?: Pluggable[]

  /** Additional remark plugins */
  remarkPlugins?: Pluggable[]
}

interface CompileResult {
  content: React.ReactNode
  toc: TocEntry[]
}

async function compileMDXContent(
  body: string,
  options?: CompileOptions,
): Promise<CompileResult>
```

**Default pipeline:**

```ts
const defaultRehypePlugins = [
  rehypeSlug,
  [rehypeAutolinkHeadings, { behavior: 'wrap' }],
  [rehypeShiki, {
    themes: {
      light: 'github-light',
      dark: 'github-dark',
    },
    defaultColor: false,     // Don't set default color — we use CSS variables
    cssVariablePrefix: '--shiki-',
  }],
]

const defaultRemarkPlugins = [
  remarkGfm,
]
```

**TOC extraction:**

```tsx
// Extract headings from compiled content for TOC sidebar
// Headings with depth 2 and 3 are included (skipping h1 which is the page title)

function extractToc(headings: Heading[]): TocEntry[] {
  return headings
    .filter(h => h.depth >= 2 && h.depth <= 3)
    .map(h => ({
      title: h.text,
      slug: h.id,
      depth: h.depth,
    }))
}
```

---

## 4.6 Custom MDX Components

### InstallTabs

```tsx
// Shows package manager tabs for installation commands
// Copies the pattern from ctrodb-docs

interface InstallTabsProps {
  /** Package name */
  pkg: string
  /** Additional install commands per package manager */
  commands?: Partial<Record<'npm' | 'pnpm' | 'yarn' | 'bun', string>>
}

<InstallTabs pkg="@ctrodoc/core" />
// Renders tabs: npm / pnpm / yarn / bun
// npm: npx install @ctrodoc/core
// pnpm: pnpm add @ctrodoc/core
// ...
```

### Callout

```tsx
interface CalloutProps {
  type: 'info' | 'warning' | 'danger' | 'tip'
  title?: string
  children: React.ReactNode
}

<Callout type="info" title="Note">
  This API is available in v2.0+.
</Callout>
```

### Steps

```tsx
// Ordered list with numbered circles
<Steps>
  ### Install the package
  Run `npm install @ctrodoc/core`

  ### Create a source
  Define your content directory.

  ### Render docs
  Use `<DocPage>` component.
</Steps>
```

### FileTree

```tsx
interface FileTreeProps {
  tree: FileNode[]
}

interface FileNode {
  type: 'file' | 'folder'
  name: string
  children?: FileNode[]
  icon?: string
  open?: boolean
}

<FileTree tree={[
  { type: 'folder', name: 'content', open: true, children: [
    { type: 'folder', name: 'docs', children: [
      { type: 'file', name: 'getting-started.mdx' },
      { type: 'file', name: 'meta.json' },
    ]},
  ]},
]} />
```

### Image

```tsx
interface ImageProps {
  src: string
  alt: string
  caption?: string
  zoom?: boolean  // Enable click-to-zoom lightbox (default: true)
  width?: number
  height?: number
}

<Image src="/screenshot.png" alt="Docs screenshot" caption="The CtroDocs layout" />
```

### Tabs

```tsx
// Generic tab group — can be used for any tabbed content
<Tabs items={[
  { id: 'npm', label: 'npm', content: 'npm install ...' },
  { id: 'pnpm', label: 'pnpm', content: 'pnpm add ...' },
  { id: 'yarn', label: 'Yarn', content: 'yarn add ...' },
]} />
```

### APIRef (bridges to @ctrodoc/tsdoc in Phase 5)

```tsx
interface APIRefProps {
  /** Path to TypeScript source file (relative to project root) */
  source: string
  /** Optional: only show specific exports */
  exports?: string[]
  /** Optional: show only functions, types, classes, etc. */
  kind?: ('function' | 'type' | 'interface' | 'class' | 'variable')[]
}

<APIRef source="packages/core/src/index.ts" />
```

---

## 4.7 Layout Components

### DocsLayout

```tsx
interface DocsLayoutProps {
  children: React.ReactNode
  sidebar: React.ReactNode
  navbar?: React.ReactNode
  toc?: React.ReactNode
  breadcrumbs?: React.ReactNode
  prevNext?: React.ReactNode
  footer?: React.ReactNode
  /** Layout width override (default: --ctrodoc-layout-width, 97rem) */
  layoutWidth?: string
}

// Structure:
// ┌──────────────────────────────────────────────┐
// │ Navbar (sticky top)                          │
// ├──────────┬───────────────────────┬───────────┤
// │ Sidebar  │   Main Content        │  TOC      │
// │ (scroll) │   ├─ Breadcrumbs      │ (scroll)  │
// │          │   ├─ Article          │           │
// │          │   ├─ Prev/Next        │           │
// │          │   └─ Footer           │           │
// ├──────────┴───────────────────────┴───────────┤
// │                                               │
// └──────────────────────────────────────────────┘
```

### Sidebar

```tsx
interface SidebarProps {
  tree: NavTree
  /** Current active slug */
  currentSlug?: string[]
  /** Collapsed by default for nested groups */
  defaultCollapsed?: boolean
  /** Mobile drawer trigger */
  mobileTrigger?: React.ReactNode
}

// Desktop: persistent left panel with scroll
// Mobile: sheet/drawer triggered by hamburger button
// Collapsible groups with accordion pattern
// Active page highlighted
// Icons per section (from lucide-react)
```

### TOC

```tsx
// Client component (uses IntersectionObserver)
interface TOCProps {
  headings: TocEntry[]
  /** Offsets top of page for scroll tracking (default: 80 for navbar) */
  offset?: number
}
```

### Navbar

```tsx
interface NavItem {
  label: string
  href: string
  /** Optional dropdown items */
  items?: { label: string; href: string; description?: string }[]
  /** External link icon */
  external?: boolean
  /** Active state matching */
  match?: 'exact' | 'prefix'
}

interface NavbarProps {
  items: NavItem[]
  /** Logo/icon slot */
  logo?: React.ReactNode
  /** Right-side actions (search button, theme toggle, GitHub link) */
  actions?: React.ReactNode
}
```

### SearchDialog

```tsx
// Client component — cmdk-based command palette
interface SearchDialogProps {
  sources: NextSource[]
  placeholder?: string
  shortcut?: string  // Keyboard shortcut label (default: "Ctrl+K")
}

// Fetches /search-data.json at build time
// Initializes Fuse.js with weighted search
// Shows grouped results by source type
// Keyboard navigation via cmdk
```

### Breadcrumbs

```tsx
interface BreadcrumbsProps {
  items: { label: string; href: string }[]
  /** Include JSON-LD schema markup (default: true) */
  jsonld?: boolean
}
```

---

## 4.8 Theme Provider

```tsx
// nextjs/src/providers.tsx

interface ProvidersProps {
  children: React.ReactNode
  /** @ctrodoc/ui CSS import path (default: '@ctrodoc/ui/tokens.css') */
  cssPath?: string
  /** Theme default (default: 'system') */
  defaultTheme?: 'light' | 'dark' | 'system'
}

// Combines:
// 1. next-themes ThemeProvider (attribute: 'class', enableSystem)
// 2. SearchProvider (context for search dialog open/close)
// 3. CSS variable initialization

export function Providers({ children }: ProvidersProps) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <SearchProvider>
        {children}
      </SearchProvider>
    </ThemeProvider>
  )
}
```

---

## 4.9 OG Image Generation

```tsx
// nextjs/src/og.tsx

// Satori-based OG image generation
// Creates beautiful social cards for each doc page

interface OGOptions {
  title: string
  description?: string
  siteName?: string
  logo?: string
}

// Usage:
// app/og/route.tsx
import { generateOGImage } from '@ctrodoc/nextjs/og'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const title = searchParams.get('title') ?? 'CtroDocs'
  const description = searchParams.get('description')

  return generateOGImage({ title, description, siteName: 'CtroDocs' })
}
```

---

## 4.10 Global CSS (base styles for consumer app)

```css
/* Import in user's app/globals.css */

/* Minimum required for CtroDocs to work */
@import "tailwindcss";
@import "tw-animate-css";
@import "shadcn/tailwind.css";
@import "@ctrodoc/ui/tokens.css";

@plugin "@tailwindcss/typography";

@custom-variant dark (&:is(.dark *));

@theme inline {
  --font-sans: var(--font-geist-sans);
  --font-mono: var(--font-geist-mono);
}

@layer base {
  * { @apply border-border outline-ring/50; }
  body { @apply bg-background text-foreground; }
  html { @apply font-sans; }
}
```

---

## 4.11 Dependencies

| Package | Version | Type |
|---------|---------|------|
| `@ctrodoc/core` | workspace:* | Internal |
| `@ctrodoc/ui` | workspace:* | Internal |
| `next-mdx-remote` | ^6.0.0 | MDX compilation |
| `@shikijs/rehype` | ^4.2.0 | Code highlighting |
| `shiki` | ^4.2.0 | Shiki themes |
| `remark-gfm` | ^4.0.1 | GitHub-flavored markdown |
| `rehype-slug` | ^6.0.0 | Heading IDs |
| `rehype-autolink-headings` | ^7.1.0 | Heading anchor links |
| `next-themes` | ^0.4.6 | Theme provider |
| `fuse.js` | ^7.4.2 | Search engine |
| `@tailwindcss/typography` | ^0.5.20 | Prose styling |

**Peer dependencies:**
- `next` >=16
- `react` >=19
- `react-dom` >=19
- `tailwindcss` ^4

---

## 4.12 Acceptance Criteria

- [ ] `createDocRoute()` generates correct static params and page handler
- [ ] MDX compilation with shiki dual-theme highlighting works
- [ ] All custom MDX components render correctly (InstallTabs, Callout, Steps, etc.)
- [ ] `DocPage` renders full page with sidebar, TOC, breadcrumbs, prev/next
- [ ] `SearchDialog` opens with Ctrl+K, searches with Fuse.js
- [ ] Theme toggle switches between light, dark, and system
- [ ] TOC scroll tracking works with IntersectionObserver
- [ ] Sidebar groups are collapsible
- [ ] Mobile sidebar opens as sheet/drawer
- [ ] Breadcrumbs render JSON-LD schema
- [ ] OG image generation produces valid PNG
- [ ] Providers wrap correctly with ThemeProvider + SearchProvider
- [ ] SSR works (no hydration errors)
- [ ] Static generation produces all pages at build time
- [ ] Dev mode shows MDX compilation errors with file paths
