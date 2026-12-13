# THE WHY SERIES

THE WHY SERIES is a publication and question archive about Islam. Its public
site, forms, and editorial workspace use the existing Supabase project.

## Stack

- Next.js 16 and React 19
- Tailwind CSS 4
- Supabase Auth, Postgres, and private Storage
- Vercel for hosting
- pnpm for dependency installation

## Local development

Use the Node.js and pnpm versions pinned in `.mise.toml` (Node.js 24.22.3 and
pnpm 10.34.3).

```sh
pnpm install
pnpm dev
```

The app reads `NEXT_PUBLIC_SUPABASE_URL` and
`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from `.env.local`. Set the same variable
names in Vercel project settings for Preview and Production. Do not commit
`.env.local`, use a service-role key in browser-visible configuration, or share
secret values in chat.

## Build and deploy

```sh
pnpm build
pnpm start
```

Vercel detects the Next.js app and runs its production build. Set
`NEXT_PUBLIC_SITE_URL` to the canonical public URL if you use a custom domain;
otherwise Vercel's deployment URL is used for metadata.

## Main routes

- `/` — home page
- `/about` — about the series
- `/explore` and `/explore/[slug]` — question archive and details
- `/publications` and `/publications/[slug]` — publication archive and reader
- `/contact` — contact form
- `/editor` — Supabase-backed editorial workspace
- `/admin` — redirects to `/editor`

The editor requires an existing Supabase Auth account authorized by the
project's `is_editor()` function. There is no public editor signup.

## Supabase data

The app connects to the existing Supabase schema and private
`publication-files` Storage bucket. Publication covers and PDFs upload directly
from the editor to Supabase Storage using short-lived, editor-authorized signed
upload URLs; they do not pass through Vercel Functions. Public readers use
signed download URLs.
Do not apply a new schema migration or create a second database for this app.
The root `migration-file.txt`, `question-submissions.txt`, and
`storage-object.txt` files are supplied schema snapshots, not SQL migrations.

## Project structure

- `src/app/(frontend)/` — public site and Supabase editorial workspace
- `src/components/` — shared page and interaction components
- `src/lib/supabase/` — Supabase client and database types
- `public/` — static site assets
- `supabase/` — Supabase-related project files
