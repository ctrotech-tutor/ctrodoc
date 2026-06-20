# CtroDocs

**Write docs once, ship everywhere.**

A Fumadocs-style documentation framework for the modern TypeScript ecosystem.
Drop it into any library project and get beautiful docs, search, API reference,
and theming out of the box — no more rebuilding docs from scratch every time.

## Packages

| Package | Description |
|---------|-------------|
| `@ctrodoc/core` | Content engine — source API, file reader, navigation, search index |
| `@ctrodoc/ui` | UI kit — Tailwind v4 preset, shadcn components, theme tokens |
| `@ctrodoc/nextjs` | Next.js integration — layouts, MDX pipeline, search dialog, page components |
| `@ctrodoc/tsdoc` | TypeScript API reference — auto-generate API docs from source code |
| `create-ctrodoc` | CLI scaffolding tool — `npm create ctrodoc` |

## Quick Start

```bash
npm create ctrodoc@latest
cd my-docs
npm run dev
```

## Features

- **MDX + Markdown** — Write docs in MDX or plain markdown
- **Full-text search** — Fuse.js + cmdk command palette (Ctrl+K)
- **Auto navigation** — Generate sidebar from `meta.json`
- **Table of contents** — IntersectionObserver-based TOC sidebar
- **Code highlighting** — Shiki dual-theme (light/dark)
- **Dark mode** — Light/dark/system with next-themes
- **TypeScript API ref** — Auto-generate API docs from source code
- **Blog** — Blog collection alongside documentation
- **Responsive** — Mobile sidebar as sheet, adaptive layout
- **Customizable** — Everything is a CSS variable

## License

MIT
