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

## Brand

Logos, textures and the share image are in `public/brand/`. Colours, type and
base styles are in `src/app/(frontend)/brand/`; page styles are in
`src/app/(frontend)/styles.css`. Aesthetic is a commercial font: the licence
must cover web use.

Site pictures are listed in `src/lib/pictures.ts` with their descriptions, crop
positions and optional credits. Page openings are in `public/images/pages/` and
category pictures in `public/images/categories/`. To replace one, swap the file
and update its entry. Pictures in
`public/images/collection/` are public-domain (CC0) works from the Cleveland
Museum of Art. Page layouts and motion are in `editorial.css`.

## Newsletter email

Newsletter subscriptions and announcement delivery status are stored in the
existing Supabase project. Resend sends double-opt-in confirmation messages and
announcements when a publication is first published. Editors can retry pending
or failed announcements from `/editor`; preview deployments do not send
publication announcements.

Before enabling this feature:

1. Review and apply `supabase/migrations/20261213220000_newsletter_resend.sql`
   to the existing Supabase project. It is not applied automatically by the
   app or deployment. Existing active subscribers are marked confirmed by this
   migration; unsubscribed records are preserved.
2. Set `RESEND_API_KEY` and `RESEND_FROM_EMAIL` in local environment settings
   and Vercel. The sender must use the verified Resend domain.
3. Set `NEXT_PUBLIC_SITE_URL` to the canonical site origin so confirmation,
   publication, and unsubscribe links point to the correct domain. 

Never put the Resend API key in client-side code or commit it to the repository.

For a local, send-free preview, run `pnpm dev` and open
`/newsletter/email-preview` for the confirmation template or
`/newsletter/email-preview?type=announcement` for the latest published
publication. The preview route is available only in development. Announcement
cover images are served on demand for published publications; the private
Storage URL is signed and fetched server-side rather than embedded in email.

The two email headlines are pictures (`email-welcome.png` and
`email-new-publication.png` in `public/brand-assets/`), because email apps do not
load the Aesthetic font. If you change a headline, replace its picture and the
matching text in `src/lib/email-templates.ts`.

## Launch mode

Until `NEXT_PUBLIC_LAUNCH_AT` (default `2027-01-01T14:00:00Z`) the home page
shows a countdown and every public publication route, list and download behaves
as if nothing is published. The switch happens on its own, using server time.
From then on a publication appears once its publication date (UTC) arrives.
Next.js fixes `NEXT_PUBLIC_` values at build time, so changing the launch
moment needs a redeploy; reaching it does not.

In development, add `?launch=pre` or `?launch=live` to a public page to force a
mode. Links do not carry the parameter, so add it to each address. Production
ignores it.

To remove launch mode, search the project for `LAUNCH MODE`.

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
Do not create a second database or apply unreviewed migrations. The newsletter
migration above is part of the email integration and requires explicit review
before it is applied to the live project. Schema snapshots, where present, are
not SQL migrations.

## Project structure

- `src/app/(frontend)/` — public site and Supabase editorial workspace
- `src/components/` — shared page and interaction components
- `src/lib/supabase/` — Supabase client and database types
- `public/` — static site assets
- `supabase/` — Supabase-related project files
