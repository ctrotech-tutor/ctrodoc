# Phase 7 — Dogfooding: Migrate Real Ctrotech Docs Sites

**Goal:** Validate CtroDocs by migrating existing documentation sites. This is the
most critical phase — real content, real edge cases, real user feedback.

---

## 7.1 Migration Order

| Order | Project | Reason | Risk |
|-------|---------|--------|------|
| **1** | **ctroenv** | Already designated by user. Medium-sized, well-structured. | Low |
| **2** | **ctrodb-docs** | UI inspiration. Has blog, feedback, OG images. | Medium |
| **3** | **ctrovalidate** | Has working Fuse.js search, breadcrumbs, analytics. | Medium |

---

## 7.2 ctroenv Migration Plan

### Current State
- **Location:** `C:\Projects\project\lib\ctroenv`
- **Content:** README-based docs + separate docs site at `ctroenv.vercel.app`
- **Content structure:** Not yet examined (needs audit)

### Migration Steps

1. **Audit existing content**
   - Catalog all existing doc pages
   - Identify MDX-specific features (custom components, etc.)
   - Map navigation structure

2. **Create source config**
   ```ts
   // ctroenv-docs/lib/source.ts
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
   ```

3. **Set up content directory**
   - Copy existing MDX/MD files into `content/docs/`
   - Create `meta.json` matching existing navigation
   - Normalize frontmatter to match schema

4. **Configure layout**
   - Create `app/layout.tsx` with Providers
   - Create `app/docs/[[...slug]]/page.tsx` with `createDocRoute`
   - Create `app/globals.css` importing CtroDocs tokens
   - Configure navbar items, logo, theme

5. **Set up search**
   - Ensure search index builds correctly with all content
   - Verify Fuse.js search works with real queries

6. **Set up API reference (if applicable)**
   - Point `<APIRef>` at ctroenv's TypeScript source
   - Verify auto-generated API pages

7. **Build and verify**
   - `npm run build` succeeds
   - All pages render correctly
   - Navigation is complete
   - Search works
   - Dark/light mode functions
   - Mobile responsive

8. **Deploy**
   - Add Vercel config
   - Set up deployment (likely same `ctroenv.vercel.app` URL)
   - Verify production build

---

## 7.3 ctrodb-docs Migration Plan

### Current State
- **Location:** `C:\Projects\project\lib\ctrodb-docs`
- **Content:** 33 MDX docs files + 5 blog posts
- **Features:** Shiki dual-theme, InstallTabs, feedback widget, AskAI, OG images, meta.json navigation
- **Content loading:** Custom `lib/content.ts` + `lib/mdx.ts` + `lib/sidebar.ts`

### Migration Steps

1. **Audit existing content**
   - Catalog all 33+5 MDX files
   - Note custom frontmatter fields
   - Map meta.json navigation
   - Identify AskAI requirement (maybe skip in v1)

2. **Install CtroDocs packages**
   ```bash
   npm install @ctrodoc/core @ctrodoc/nextjs @ctrodoc/ui @ctrodoc/tsdoc
   ```

3. **Create source config with both docs + blog**
   ```ts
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
   ```

4. **Replace custom files**
   - `lib/content.ts` → delete (now handled by `@ctrodoc/core`)
   - `lib/mdx.ts` → delete (now handled by `@ctrodoc/nextjs`)
   - `lib/sidebar.ts` → delete (now handled by `@ctrodoc/core`)
   - `lib/utils.ts` → delete (now handled by `@ctrodoc/ui`)
   - `components/providers.tsx` → replace with `@ctrodoc/nextjs Providers`
   - Custom MDX components → replace with `@ctrodoc/nextjs` equivalents

5. **Update globals.css**
   - Replace custom CSS with `@import "@ctrodoc/ui/tokens.css"`
   - Keep any project-specific overrides

6. **Verify all features**
   - Shiki dual-theme code highlighting
   - InstallTabs component
   - Search (was broken before — now working!)
   - Blog pages
   - Feedback widget (need to check if built into CtroDocs)
   - OG images
   - Sidebar navigation with groups
   - TOC scroll tracking

---

## 7.4 ctrovalidate Migration Plan

### Current State
- **Location:** `C:\Projects\project\lib\ctrovalidate`
- **Content:** 4 sections (guide, api, platform, advanced)
- **Features:** Working Fuse.js search, cmdk UI, breadcrumbs, analytics (Plausible + Umami), JSON-LD
- **Content loading:** Custom `lib/mdx.ts` + `lib/navigation.ts` + `lib/search-data.ts`

### Migration Steps

Similar to ctrodb-docs, with additional focus on:

1. **Search parity guarantee**
   - Current: Fuse.js with weighted fields (title:2, description:1.5, content:1)
   - CtroDocs: Same weighting — verify search quality is at least as good
   - A/B test both search implementations with 10 real queries

2. **Analytics integration**
   - Current: Plausible + Umami script tags in layout
   - CtroDocs: Provide `analytics` prop on Providers for easy setup
   ```tsx
   <Providers analytics={{ plausible: 'ctrovalidate.example.com', umami: 'xxx' }}>
   ```

3. **Breadcrumb accuracy**
   - Current: Client-side computed with JSON-LD schema
   - CtroDocs: Same approach — verify exact match

4. **Content reorganization**
   - Current: 4 separate directories with hardcoded navigation
   - CtroDocs: meta.json replaces hardcoded nav — translate carefully

---

## 7.5 Dogfooding Checklist

### For each migration:

- [ ] All existing pages render identically (visual diff)
- [ ] Navigation order matches original
- [ ] All frontmatter fields preserved
- [ ] Custom MDX components work (InstallTabs, etc.)
- [ ] Search returns relevant results for common queries
- [ ] Dark/light mode matches original
- [ ] Mobile layout is functional
- [ ] Build time is acceptable (< 30s for < 50 pages)
- [ ] No hydration errors in console
- [ ] Analytics events fire correctly
- [ ] OG images generate correctly
- [ ] Lighthouse performance ≥ 90

### Issues to track during dogfooding:

- What configuration was missing or unclear?
- What error messages were unhelpful?
- What feature required a workaround?
- What was harder to set up than expected?
- What was surprisingly easy or pleasant?

Each issue gets filed and addressed before Phase 8 release.

---

## 7.6 Migration of mdox Validation Docs

As a bonus, the `.mdox` files at `C:\Projects\project\lib\ctrodoc\plan\07-dogfood.md`
(this file) demonstrate that CtroDocs can handle documentation about documentation.

---

## 7.7 Acceptance Criteria

- [ ] ctroenv docs fully migrated and verified
- [ ] ctrodb-docs fully migrated and verified
- [ ] ctrovalidate fully migrated and verified (or scoped back)
- [ ] All migration issues documented and addressed
- [ ] Migration guide written for future adopters
- [ ] Each migration is a PR with before/after comparison
