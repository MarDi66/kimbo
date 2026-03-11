# Phase 9 QA Checklist (Video Discovery)

## Preconditions
- `NEXT_PUBLIC_APP_URL` set in `.env.local`
- Supabase migration applied:
  - `supabase/migrations/20260128_phase-2_add-video-chapters-and-hybrid-blocks.sql`
- At least one published video with a transcript

---

## Public Page Verification (manual)

### 1) Video page content blocks
Open a published video page:

- `/username/slug`

Confirm visible HTML includes:
- H1 title
- At a glance block (summary, who it’s for, outcomes, time required)
- Chapters list (if timestamps exist)
- Steps
- Troubleshooting
- Final checklist
- FAQ
- Transcript (in DOM)
- Related videos

---

### 2) Canonical + indexability
View page source on a published video page:
- Canonical link is present
- No `noindex` meta tag

---

### 3) JSON‑LD presence and alignment
Check JSON‑LD in page source:
- `VideoObject` uses correct title/description/thumbnail/duration
- `FAQPage` exists only if FAQ is visible
- `HowTo` exists only if steps are visible
- `Clip`/`SeekToAction` appear when chapters exist

---

## Sitemaps & robots

### 4) Robots
Visit:
- `/robots.txt`

Expected:
- `sitemap.xml` and `video-sitemap.xml` are listed

---

### 5) General sitemap
Visit:
- `/sitemap.xml`

Expected:
- `/`
- `/videos`
- `/{username}` pages
- `/{username}/{slug}` pages

---

### 6) Video sitemap
Visit:
- `/video-sitemap.xml`

Expected:
- `<video:thumbnail_loc>`
- `<video:title>`
- `<video:description>`
- `<video:player_loc>` (YouTube embed or api.video player)
- `<video:duration>` (if available)

---

## Dashboards

### 7) Video editor workspace
Open `/dashboard/videos/{id}`:
- Core metadata card (title, description, target question, SEO metadata)
- Ordered section workspace with add, duplicate, move, delete, and manual editing
- AI assistant panel with target selection and preview-before-save behavior
- Sticky save bar with dirty-state messaging
- Transcript panel still available below the editor

---

## Tools (optional)

### 8) Rich Results
Use Google Rich Results Test:
- Validate `VideoObject`
- Validate `FAQ`
- Validate `HowTo`

---

## Common failure points
- `NEXT_PUBLIC_APP_URL` missing or incorrect
- `SUPABASE_SERVICE_ROLE_KEY` missing (sitemaps)
- No published videos (sitemaps empty)
