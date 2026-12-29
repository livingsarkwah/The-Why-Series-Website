# The Why Series website

This project uses Next.js 16 App Router, React 19, Tailwind CSS 4, and Supabase.
Vercel is the deployment target. Payload CMS and Figma Make are not part of the
application; do not reintroduce their packages, routes, or build scripts.

## Architecture

- `src/app/(frontend)/` contains the public site and the Supabase-backed editor.
- `src/lib/supabase/` contains the Supabase clients and database types.
- `src/lib/content.ts` loads public questions, categories, and publications.
- `src/app/(frontend)/actions.ts` handles public submissions and newsletter
  actions; validate user input on the server and preserve structured form
  results.
- `src/lib/launch.ts` decides launch mode and which publications are due (server
  time only). Every public publication query must use `publicationsDueBy()`.
- `/editor` requires an existing Supabase Auth account authorized by the
  project's `is_editor()` function. Do not add public editor signup.
- `/admin` redirects to `/editor`.

## Supabase data and secrets

- Use the existing Supabase project, schema, Auth, and private
  `publication-files` Storage bucket. Do not create another database or apply
  schema migrations unless explicitly requested.
- Keep the publishable key in `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Never use
  a service-role key in browser-visible code or commit `.env.local`.
- Do not read, print, or request secret values. Refer only to environment
  variable names when configuring local or Vercel environments.
- Preserve existing records, editor authorization, and stored files. Confirm
  explicitly before destructive data or schema changes.

## Next.js and images

- Read the relevant Next.js guide under `node_modules/next/dist/docs/` before
  changing routes, pages, components, images, caching, or metadata.
- Keep Supabase signed file URLs unoptimized with the existing
  `SignedPublicationImage` component; do not expose private storage objects.
- Use the built-in Next.js image loader for local assets.
- Approved website logos live in `public/brand/logos/`. Use them as supplied; do
  not redraw, recolour or crop them. Emails load
  `public/brand-assets/email-logo-horizontal-paper-on-green.png` from the
  public site URL, so keep that file and the `email-*.png` headline pictures.
- Brand colours, type, spacing and base styles live in
  `src/app/(frontend)/brand/` and are imported by `styles.css`. Use those
  variables; do not add new colours or fonts. The site follows the visitor's
  light or dark setting. Aesthetic, Onest and Amiri load through `next/font`
  in `layout.tsx`.
- Write headings in sentence case with no italic or coloured accent words, no
  small capital labels above headings, and no section numbers. Corners are
  square; group with space and rules instead of cards or shadows.
- The site is meant to read like an illustrated magazine: keep photographs,
  scroll reveals and page transitions. Layouts and motion live in
  `editorial.css`, `Editorial.tsx` and `Motion.tsx`. Content must stay visible
  without JavaScript and with reduced motion.
- Site pictures are registered in `src/lib/pictures.ts` with alt text, crop
  positions and credits. Page openings live in `public/images/pages/` and
  category pictures in `public/images/categories/`. Three older pictures are
  temporary placeholders, marked there.
- Keep route-specific behavior in the App Router and preserve the existing
  page UI unless the request calls for a change.

## Development and deployment

- Use the Node.js and pnpm versions pinned in `.mise.toml`.
- `pnpm dev` starts the local development server; `pnpm build` runs the
  production build; `pnpm start` serves that build locally.
- Vercel detects the Next.js app. Configure `NEXT_PUBLIC_SUPABASE_URL`,
  `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and, for a custom domain,
  `NEXT_PUBLIC_SITE_URL` in the project environment.
- Update this file and `README.md` when the architecture or operational setup
  changes.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
