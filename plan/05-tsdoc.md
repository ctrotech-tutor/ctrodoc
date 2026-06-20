# Phase 5 — `@ctrodoc/tsdoc` — TypeScript API Reference Generator

**Goal:** Automatically generate beautiful API reference pages from TypeScript source
code. This is CtroDocs' killer differentiator — no more hand-writing API docs.

---

## 5.1 Why This Matters

| Problem | Solution |
|---------|----------|
| Every function/type change needs manual doc update | Auto-generated from source |
| API docs drift from implementation | Generated at build time — always in sync |
| Hand-writing type signatures is error-prone | Extracted directly from `.ts`/`.d.ts` files |
| JSDoc is already there | Parsed and rendered as rich documentation |
| Cross-references between types | Hyperlinked type names |

---

## 5.2 Architecture

```
Source TypeScript files
        │
        ▼
  ts-morph Project
  (parses source AST)
        │
        ▼
  Parser Layer
  (extracts: functions, types, interfaces, classes, enums, variables)
        │
        ▼
  JSON Data Model
  (structured API reference data)
        │
        ▼
  React Renderer
  (renders API pages in Next.js)
```

---

## 5.3 Package Structure

```
packages/tsdoc/
├── src/
│   ├── index.ts               # Public API
│   ├── types.ts               # API reference data types
│   ├── parser.ts              # ts-morph source parser
│   ├── config.ts              # Parser configuration
│   ├── react/
│   │   ├── api-page.tsx       # Full API reference page
│   │   ├── function-card.tsx  # Function signature + description
│   │   ├── type-card.tsx      # Type/interface definition
│   │   ├── class-card.tsx     # Class definition
│   │   ├── enum-card.tsx      # Enum definition
│   │   ├── signature.tsx      # Type signature renderer
│   │   ├── parameter-table.tsx # Parameters table
│   │   ├── properties-table.tsx # Properties table
│   │   ├── type-badge.tsx     # Type kind badge
│   │   └── index.ts
│   └── __tests__/
│       ├── parser.test.ts
│       └── fixtures/
│           ├── functions.ts
│           ├── types.ts
│           └── class.ts
├── package.json
├── tsconfig.json
└── tsup.config.ts
```

---

## 5.4 Public API

```ts
// Core parser — Node.js only (build time)
import { parseSource } from '@ctrodoc/tsdoc'

interface ParseOptions {
  /** Path to TypeScript source file */
  source: string
  /** Optional: only parse matching export names (glob patterns) */
  filter?: string[]
  /** Optional: include private/protected members (default: false) */
  includePrivate?: boolean
  /** Optional: include deprecated items (default: true) */
  includeDeprecated?: boolean
}

const api = parseSource({
  source: 'packages/core/src/index.ts',
})

// Returns structured API data:
api.exports   // Array of all exported declarations
api.functions // Filtered to functions
api.types     // Filtered to type/interface
api.classes   // Filtered to classes
api.enums     // Filtered to enums
```

**React component (renders in docs page):**

```tsx
import { APIPage } from '@ctrodoc/tsdoc/react'

// In an MDX file:
<APIPage source="../../packages/core/src/index.ts" />

// Or with filter:
<APIPage source="../../packages/core/src/index.ts" exports={["createSource", "Source"]} />
```

---

## 5.5 Data Types

```ts
// types.ts

interface APIDocument {
  source: string           // Source file path
  exports: APIExport[]     // All exported declarations
  functions: APIFunction[]
  types: APIType[]
  interfaces: APIInterface[]
  classes: APIClass[]
  enums: APIEnum[]
  variables: APIVariable[]
}

interface APIExport {
  name: string
  kind: 'function' | 'type' | 'interface' | 'class' | 'enum' | 'variable'
  description: string       // JSDoc description, parsed
  deprecated?: boolean
  deprecatedMessage?: string
  sourcePosition: {
    file: string
    line: number
    column: number
  }
}

interface APIFunction extends APIExport {
  kind: 'function'
  signatures: FunctionSignature[]
  overloads?: APIFunction[]  // For overloaded functions
}

interface FunctionSignature {
  typeParameters?: TypeParameter[]
  parameters: Parameter[]
  returnType: string       // Rendered as code
  description?: string
}

interface Parameter {
  name: string
  type: string             // Rendered as code
  optional: boolean
  defaultValue?: string
  description?: string     // From JSDoc @param
  rest?: boolean           // ...args spread
}

interface APIType extends APIExport {
  kind: 'type'
  typeDefinition: string   // Full type definition
  typeParameters?: TypeParameter[]
}

interface APIInterface extends APIExport {
  kind: 'interface'
  typeParameters?: TypeParameter[]
  properties: Property[]
  methods: Method[]
  heritage?: string[]      // extends / implements
}

interface Property {
  name: string
  type: string
  optional: boolean
  readonly: boolean
  description?: string
  deprecated?: boolean
}

interface Method extends APIFunction {
  parent: string           // Parent class/interface name
  visibility: 'public' | 'protected' | 'private'
  static: boolean
  abstract: boolean
}

interface APIClass extends APIExport {
  kind: 'class'
  typeParameters?: TypeParameter[]
  constructor?: FunctionSignature
  properties: Property[]
  methods: Method[]
  heritage?: string[]
}

interface APIEnum extends APIExport {
  kind: 'enum'
  members: EnumMember[]
  const: boolean
}

interface EnumMember {
  name: string
  value?: string | number
  description?: string
}

interface APIVariable extends APIExport {
  kind: 'variable'
  type: string
  readonly: boolean
}

interface TypeParameter {
  name: string
  constraint?: string
  default?: string
}
```

---

## 5.6 Parser Implementation

```ts
// parser.ts — ts-morph based parser

import { Project, type SourceFile, SyntaxKind } from 'ts-morph'

interface ParserConfig {
  tsconfigPath?: string           // Path to tsconfig for project resolution
  includeDts?: boolean            // Include .d.ts files (default: false)
  followReferences?: boolean      // Follow import references (default: false)
}

function parseSource(
  sourcePath: string,
  config?: ParserConfig,
): APIDocument

// Internal flow:
// 1. Create ts-morph Project (with tsconfig if provided)
// 2. Add source file
// 3. Get all exported declarations
// 4. For each export:
//    a. Determine kind (function, type, interface, class, enum, variable)
//    b. Extract JSDoc description
//    c. Extract type-specific details (params, properties, etc.)
//    d. Extract type references for cross-linking
// 5. Build structured APIDocument
```

**JSDoc parsing:**

```ts
// Extracts:
// /** Description text */
// @param name - Description
// @returns Description
// @deprecated [Message]
// @example
// ```ts
// code example
// ```
// @since 2.0.0
```

**Type rendering:**

```ts
// Converts ts-morph Type nodes to string representations
// For simple types: string, number, boolean → inline
// For complex types: Record<string, unknown> → rendered with proper indentation
// For union types: string | number → joined with |
// For intersection types: A & B → joined with &
// For generic types: Array<string> → with type params
// For imported types: → cross-reference link

function renderType(type: Type): string {
  // ...
}
```

**Cross-linking:**

```ts
// When a type references another type in the same API document,
// generate a clickable link instead of plain text.
// e.g., `SourceConfig` in `createSource(config: SourceConfig)`
// becomes `<a href="#sourceconfig">SourceConfig</a>`

interface TypeLink {
  typeName: string
  href: string           // Anchor link to the type definition
  text: string           // Rendered type text with link markup
}
```

---

## 5.7 React Renderer Components

### APIPage

```tsx
// Full page component for API reference
// Renders all exports from a source file
// Groups by kind: Functions, Types, Interfaces, Classes, Enums

interface APIPageProps {
  source: string
  exports?: string[]
  kind?: ('function' | 'type' | 'interface' | 'class' | 'enum' | 'variable')[]
}

<APIPage source="../../packages/core/src/index.ts" />
```

### FunctionCard

```tsx
// Single function/render
// Shows:
// - Function name (heading)
// - JSDoc description
// - Type parameters (if generic)
// - Parameters table
// - Return type
// - Examples from JSDoc
// - Deprecation badge
// - Source location
```

### TypeCard / InterfaceCard

```tsx
// Single type/interface definition
// Shows:
// - Type name and type parameters
// - JSDoc description
// - Heritage (extends/implements)
// - Properties table with types
// - Methods (rendered as FunctionCards within)
```

---

## 5.8 MDX Integration

```tsx
// Used via <APIRef> component in @ctrodoc/nextjs

// app/docs/[[...slug]]/page.tsx
// At build time, parse all <APIRef> occurrences
// Generate API pages alongside docs pages
// API pages appear in the navigation tree automatically

// content/docs/api/core.mdx
---
title: Core API
description: API reference for @ctrodoc/core
---

<APIRef source="packages/core/src/index.ts" />
```

---

## 5.9 Build-Time vs Runtime

| Operation | When | Where |
|-----------|------|-------|
| Parse TypeScript source | Build time | `@ctrodoc/core`'s `getPages()` or Next.js `generateStaticParams` |
| Generate JSON data model | Build time | Written to `.ctrodoc/` cache or in-memory |
| Render React components | Runtime (SSG) | `next-mdx-remote` compiles the MDX with `<APIRef>` |

**Caching strategy:**

```ts
// To avoid re-parsing TypeScript on every dev server restart:
// 1. Parse source once
// 2. Cache JSON data in .ctrodoc/cache/<hash>.json
// 3. Watch source files for changes in dev mode
// 4. Re-parse only changed files
```

---

## 5.10 Edge Cases & Error Handling

| Scenario | Response |
|----------|----------|
| Source file doesn't exist | Error with file path and CWD hint |
| Source file has syntax errors | Try-catch ts-morph, report errors gracefully |
| No exported declarations | Empty array, no crash |
| Circular type references | Detect cycles, break at 10 levels deep |
| Missing JSDoc on all exports | Empty descriptions, no crash |
| Imported types from node_modules | Render as plain text (no cross-link) |
| Very large source file | Timeout after 30s, warn |
| Deprecated API | Show deprecation badge + message |
| Private/protected members | Skip by default (configurable) |
| Generic constraints | Render constraint in type parameter display |
| Spread parameters | Show as `...args: Type[]` |

---

## 5.11 Dependencies

| Package | Version | Why |
|---------|---------|-----|
| `ts-morph` | ^26.0 | TypeScript AST parser |
| `@ctrodoc/ui` | workspace:* | Shared UI components |
| `lucide-react` | ^1.20 | Icons for type badges |

**Peer dependencies:**
- `typescript` >=5.5 (for ts-morph)
- `react` >=19
- `react-dom` >=19

---

## 5.12 Acceptance Criteria

- [ ] `parseSource()` correctly extracts function signatures with params, return types, JSDoc
- [ ] `parseSource()` correctly extracts interfaces with properties and methods
- [ ] `parseSource()` correctly extracts type aliases with full type definition
- [ ] `parseSource()` correctly extracts classes with constructor, properties, methods
- [ ] `parseSource()` correctly extracts enums with members and values
- [ ] JSDoc `@param`, `@returns`, `@deprecated`, `@example`, `@since` are parsed
- [ ] Type parameters with constraints and defaults are extracted
- [ ] Cross-linking works for same-file type references
- [ ] `<APIPage>` renders all exports grouped by kind
- [ ] `<FunctionCard>` renders signature, params table, return type
- [ ] `<TypeCard>` renders type definition and properties table
- [ ] Deprecated items show appropriate badge and message
- [ ] Error for missing source file is descriptive
- [ ] Empty exports renders "No exports found" message
- [ ] Bundle size is reasonable (ts-morph is not shipped to browser)
