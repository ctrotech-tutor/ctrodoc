# Phase 2 — `@ctrodoc/core` — Content Engine

**Goal:** The heart of CtroDocs. A build-time content source API that reads file-system
content, parses frontmatter, builds navigation trees, and generates search indexes.
Zero runtime dependencies. No React, no Next.js, no DOM.

---

## 2.1 Why a Separate Core Package

| Reason | Detail |
|--------|--------|
| **Separation of concerns** | Content logic is independent of rendering framework |
| **Framework-agnostic** | Core can be used with any framework (Astro, VitePress migration, etc.) |
| **Build-time only** | Core runs only during build/SSG. Never ships to browser. |
| **Testable** | Pure Node.js functions with file system fixtures |
| **Replaceable** | Swap rendering framework without rewriting content logic |

---

## 2.2 Public API

```ts
// Primary entry: content source factory
import { createSource } from '@ctrodoc/core'

// Types exported for user convenience
import type { Source, Page, NavTree, FrontmatterSchema } from '@ctrodoc/core'
```

### createSource(config)

```ts
function createSource(config: SourceConfig): Source

interface SourceConfig {
  /** Path to content directory relative to project root */
  directory: string

  /** Optional frontmatter schema for validation and type inference */
  schema?: Record<string, FrontmatterField>

  /** Optional custom meta.json filename (default: 'meta.json') */
  metaFile?: string

  /** Content file extensions to process (default: ['.md', '.mdx']) */
  extensions?: string[]

  /** Optional transform applied to every page after loading */
  transform?: (page: RawPage) => RawPage | Promise<RawPage>
}

interface FrontmatterField {
  type: 'string' | 'number' | 'boolean' | 'date' | 'string[]' | 'number[]'
  required?: boolean
  default?: unknown
}
```

### Source (returned object)

```ts
interface Source {
  /** Type of source — for multi-source routing */
  readonly type: string

  /** Get all pages in order defined by meta.json */
  getPages(): Page[]

  /** Get a single page by slug array */
  getPage(slug: string[]): Page | null

  /** Get navigation tree for sidebar rendering */
  getNavigation(): NavTree

  /** Get search index entries for this source */
  getSearchIndex(): SearchEntry[]

  /** Get all slugs for static generation */
  getSlugs(): string[][]

  /** Reload content from disk (useful in dev mode) */
  reload(): void
}
```

### Page

```ts
interface Page<TFrontmatter = Record<string, unknown>> {
  /** URL slug (e.g. ['getting-started', 'installation']) */
  slug: string[]

  /** Raw file path on disk */
  filePath: string

  /** Parsed frontmatter */
  frontmatter: TFrontmatter

  /** Raw markdown/mdx body (after frontmatter stripped) */
  body: string

  /** Full raw file content including frontmatter */
  raw: string

  /** Previous/next pages from meta.json order */
  prev: Link | null
  next: Link | null

  /** Git last-modified date */
  lastUpdated: string | null

  /** Table of contents extracted from headings */
  toc: TocEntry[]
}

interface Link {
  title: string
  slug: string[]
}

interface TocEntry {
  title: string
  slug: string
  depth: number
}
```

### NavTree

```ts
interface NavTree {
  items: NavItem[]
}

type NavItem = NavPage | NavGroup | NavDivider | NavExternal

interface NavPage {
  type: 'page'
  title: string
  slug: string[]
  icon?: string
}

interface NavGroup {
  type: 'group'
  title: string
  icon?: string
  items: NavItem[]
  collapsed?: boolean
}

interface NavDivider {
  type: 'divider'
}

interface NavExternal {
  type: 'external'
  title: string
  url: string
  icon?: string
}
```

### SearchEntry

```ts
interface SearchEntry {
  id: string          // Unique ID (slug joined by '/')
  source: string      // Source type (e.g., 'docs', 'blog')
  title: string       // Page title from frontmatter
  description: string // Description from frontmatter
  content: string     // Full-text body (stripped of MDX)
  slug: string[]      // URL slug
  section?: string    // Section label for grouping
}
```

---

## 2.3 meta.json Format

The canonical navigation definition file, placed at the root of each content directory.

```jsonc
// content/docs/meta.json
[
  // Simple page entry
  "getting-started",

  // Page with custom title (override frontmatter)
  { "title": "Quick Start", "slug": "getting-started/quickstart" },

  // Group with nested pages
  {
    "group": "Core Concepts",
    "icon": "Database",           // lucide-react icon name
    "collapsed": false,
    "pages": [
      "core-concepts/schema",
      "core-concepts/queries",
      "core-concepts/relations"
    ]
  },

  // External link in navigation
  { "title": "GitHub", "url": "https://github.com/ctrotech-tutor/ctrodb", "external": true },

  // Visual separator
  { "divider": true },

  // Another group
  {
    "group": "API Reference",
    "pages": [
      "api/core",
      { "title": "React Hooks", "slug": "api/react" }
    ]
  }
]
```

**Rules:**

1. String entries are slugs relative to the content directory (without extension).
2. Object entries with `"slug"` define a page with explicit title.
3. Object entries with `"group"` define a collapsible group.
4. Object entries with `"external"` define external links.
5. Object entries with `"divider"` define visual separators.
6. Order defines sidebar order AND prev/next navigation order.

---

## 2.4 File Reader (`reader.ts`)

```ts
// core/src/reader.ts

interface ReadOptions {
  directory: string
  extensions: string[]
}

interface ReadResult {
  pages: RawPage[]
  meta: MetaJson | null
}

interface RawPage {
  slug: string[]
  filePath: string
  raw: string
}

function readContent(options: ReadOptions): ReadResult
```

**Behavior:**

- Walks the `directory` recursively
- Reads `meta.json` if present
- Finds all files matching `extensions`
- For each file, computes slug from relative path (e.g., `getting-started/installation.mdx` → `['getting-started', 'installation']`)
- Returns raw file contents (no parsing yet)

**Error handling:**

- Directory doesn't exist → throw descriptive error with `ENOENT` info
- meta.json is invalid JSON → throw with file path and parse error
- meta.json references a page that doesn't exist → warn but continue
- File read fails → throw with file path

---

## 2.5 Frontmatter Parser (`frontmatter.ts`)

```ts
// core/src/frontmatter.ts

interface FrontmatterOptions {
  schema?: Record<string, FrontmatterField>
}

function parseFrontmatter<T = Record<string, unknown>>(
  raw: string,
  options?: FrontmatterOptions
): { data: T; content: string; isEmpty: boolean }
```

**Behavior:**

- Uses `gray-matter` to parse frontmatter from raw file content
- Returns structured data + body (frontmatter stripped)
- If `schema` is provided, validates and coerces types
- Missing required fields → throw with field names
- Wrong types → throw with expected vs actual
- Unknown fields → silently pass through (extensibility)
- No frontmatter → return empty object, body is full content

---

## 2.6 Navigation Builder (`navigation.ts`)

```ts
// core/src/navigation.ts

interface BuildNavOptions {
  pages: Page[]
  meta: MetaJson | null
  directory: string
  source: string
}

function buildNavigation(options: BuildNavOptions): NavTree
```

**Behavior:**

- If `meta.json` exists → build tree from meta entries, looking up page titles
- If no `meta.json` → auto-generate flat tree from sorted page slugs
- Each group resolves page titles from frontmatter `title` field
- Fallback title: slug last segment, kebab-to-title-case

**Auto-generation (no meta.json):**

```ts
// Fallback behavior
function autoGenerateTree(pages: Page[]): NavTree {
  // Group pages by directory prefix
  // Sort alphabetically within groups
  // Use directory name as group title (kebab → Title Case)
}
```

---

## 2.7 Search Index Builder (`search.ts`)

```ts
// core/src/search.ts

interface SearchOptions {
  pages: Page[]
  source: string
  stopWords?: string[]
  maxContentLength?: number  // Truncate body to this many chars (default: 5000)
}

function buildSearchIndex(options: SearchOptions): SearchEntry[]
```

**Behavior:**

- For each page: extract title, description, body text
- Strip MDX/HTML from body (remove JSX, code blocks, etc.)
- Truncate body to `maxContentLength`
- Filter out stop words (configurable list)
- Weight fields: title × 2, description × 1.5, content × 1
- Return flat array of `SearchEntry` objects

**MDX stripping strategy:**

```ts
function stripMdx(body: string): string {
  return body
    .replace(/```[\s\S]*?```/g, '')                 // Remove code blocks
    .replace(/import\s+.*?from\s+['"].*?['"];?\n?/g, '') // Remove imports
    .replace(/<[^>]+>/g, '')                          // Remove JSX tags
    .replace(/[#*`\[\]()>|~]/g, '')                   // Remove markdown syntax
    .replace(/\n{3,}/g, '\n\n')                       // Normalize whitespace
    .trim()
}
```

---

## 2.8 Source Factory (`source.ts`)

```ts
// core/src/source.ts

function createSource(config: SourceConfig): Source {
  // 1. Resolve directory path (relative to process.cwd())
  const absDir = path.resolve(process.cwd(), config.directory)

  // 2. Read content on first access
  let cache: ReadResult | null = null

  function load(): ReadResult {
    if (!fs.existsSync(absDir)) {
      throw new Error(
        `[ctrodoc] Content directory not found: ${absDir}\n` +
        `  Create a '${config.directory}' directory or configure your source.`
      )
    }
    const result = readContent({ directory: absDir, extensions: config.extensions ?? ['.md', '.mdx'] })
    cache = result
    return result
  }

  // 3. Parse all pages
  function getPages(): Page[] {
    const { pages: rawPages, meta } = load()
    return rawPages.map(raw => parsePage(raw, config.schema)).sort(byMetaOrder(meta))
  }

  // 4. Build navigation
  function getNavigation(): NavTree {
    const pages = getPages()
    const { meta } = load()
    return buildNavigation({ pages, meta, directory: absDir, source: config.type ?? 'default' })
  }

  // 5. Build search index
  function getSearchIndex(): SearchEntry[] {
    const pages = getPages()
    return buildSearchIndex({ pages, source: config.type ?? 'default' })
  }

  return { type: config.type ?? 'default', getPages, getPage, getNavigation, getSearchIndex, getSlugs, reload }
}
```

---

## 2.9 TypeScript Type Generation

When a `schema` is provided, the source returns typed pages:

```ts
// User config with schema
export const docs = createSource({
  directory: 'content/docs',
  schema: {
    title: { type: 'string', required: true },
    description: { type: 'string' },
    weight: { type: 'number' },
  },
})

// docs.getPage() returns Page<{ title: string; description?: string; weight?: number }>
// Fully typed frontmatter — no manual assertions
```

**Implementation:** Use TypeScript generics with mapped types:

```ts
type InferFrontmatter<T extends Record<string, FrontmatterField>> = {
  [K in keyof T as T[K]['required'] extends true ? K : never]: InferType<T[K]['type']>
} & {
  [K in keyof T as T[K]['required'] extends true ? never : K]?: InferType<T[K]['type']>
}

interface Source<TFrontmatter = Record<string, unknown>> {
  getPage(slug: string[]): Page<TFrontmatter> | null
  getPages(): Page<TFrontmatter>[]
}
```

---

## 2.10 File Dependencies

```
packages/core/
├── src/
│   ├── index.ts              # Public API exports
│   ├── types.ts              # All TypeScript interfaces
│   ├── source.ts             # createSource factory
│   ├── reader.ts             # File system reader
│   ├── frontmatter.ts        # Frontmatter parser (gray-matter wrapper)
│   ├── navigation.ts         # Navigation tree builder
│   ├── search.ts             # Search index builder
│   └── utils.ts              # Slug formatting, path helpers
├── src/__tests__/
│   ├── source.test.ts
│   ├── reader.test.ts
│   ├── frontmatter.test.ts
│   ├── navigation.test.ts
│   ├── search.test.ts
│   ├── utils.test.ts
│   └── fixtures/
│       ├── sample-docs/
│       │   ├── meta.json
│       │   ├── getting-started.mdx
│       │   ├── installation.mdx
│       │   └── core-concepts/
│       │       ├── schema.mdx
│       │       └── queries.mdx
│       └── no-meta-docs/
│           ├── introduction.mdx
│           └── advanced/
│               └── patterns.mdx
├── package.json
├── tsconfig.json
└── tsup.config.ts
```

---

## 2.11 Edge Cases & Error Handling

| Scenario | Response |
|----------|----------|
| Content directory does not exist | Throw descriptive error with path and `mkdir -p` hint |
| meta.json references non-existent page | Skip page, warn with meta path + slug |
| meta.json has duplicate slugs | Error with duplicate paths |
| File has no frontmatter | Treat as empty frontmatter, body is full content |
| File ends without newline | Handle gracefully (normalize with `stripFinalNewline`) |
| Binary file in content dir | Skip binary files (check extension and magic bytes) |
| Symlinks in content dir | Follow symlinks, detect cycles |
| Schema validation fails | Throw with field name, expected type, actual value |
| Extremely large content | Stream read, enforce size limit (50MB warning) |
| MDX body with unmatched tags | Pass through unchanged (next-mdx-remote handles errors) |
| Empty content directory | Return empty arrays (no crash) |
| Git log unavailable | Fall back to filesystem mtime with null indicator |

---

## 2.12 Test Strategy

| Test | Coverage |
|------|----------|
| source.test.ts | Happy path: create source, get pages, navigation, search. Error: missing dir, invalid meta.json, schema validation |
| reader.test.ts | File discovery, extension filtering, binary skip, symlink handling |
| frontmatter.test.ts | Parsing, validation, schema coercion, required/missing, unknown fields |
| navigation.test.ts | Full meta.json tree, auto-generation (no meta), error cases, external links, dividers |
| search.test.ts | Content stripping, weighted fields, stop words, truncation, edge cases (empty, very long) |
| utils.test.ts | Slug formatting, path normalization, kebab-to-title-case |

---

## 2.13 Dependencies

| Package | Version | Why |
|---------|---------|-----|
| `gray-matter` | ^4.0.3 | Frontmatter parsing |
| `@types/node` | ^25 | TypeScript Node types |
| `typescript` | ^6.0 | Peer dependency |

**Zero runtime dependencies.** `gray-matter` is the only dependency, and it's tiny.

---

## 2.14 Acceptance Criteria

- [ ] `createSource()` returns an object with all expected methods
- [ ] `getPages()` returns pages in meta.json order
- [ ] `getPage(['getting-started'])` returns parsed page with frontmatter, body, TOC, prev/next
- [ ] `getPage(['nonexistent'])` returns `null`
- [ ] `getNavigation()` returns correctly nested tree from meta.json
- [ ] Without meta.json, auto-generates navigation from file structure
- [ ] `getSearchIndex()` returns weighted entries with stripped content
- [ ] Schema validation catches missing required fields
- [ ] Schema validation coerces types (string, number, boolean, date, arrays)
- [ ] Error for missing content directory is descriptive
- [ ] Error for invalid meta.json includes file path and parse error
- [ ] 100% of tests pass with coverage thresholds
- [ ] Tree-shaking eliminates unused exports from consumer bundles
