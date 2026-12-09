# Moving Payload content to Supabase

The Supabase schema is defined in
[`supabase/migrations/20261209000100_initial_schema.sql`](./supabase/migrations/20261209000100_initial_schema.sql).
Keep the existing Payload project and its uploads as a backup until the new
site has been checked against the migrated records.

## Set up the new project

1. Create a Supabase project and run the migration above in its SQL Editor.
2. Copy the project URL and publishable key into `.env.local`:

   ```text
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
   ```

3. Create the first editor in Supabase Authentication. Copy that user's UUID,
   then allowlist it in the SQL Editor:

   ```sql
   insert into public.admin_users (user_id)
   values ('AUTH_USER_UUID');
   ```

   Only add trusted editorial accounts to `admin_users`.

## Export and import records

Export JSON or CSV from the authenticated Payload project, retaining the
original document IDs. Map Payload relationship values to their document IDs;
the Supabase schema stores content IDs as text and does not assume Payload IDs
are numeric. Convert Payload's camelCase fields to the snake_case columns in
the migration. Preserve draft/published status and timestamps.

Import parent records before dependent records, in this order:

1. `media_folders`, `media_tags`, and `categories` (leave category image IDs
   empty until media has been imported).
2. `media` rows after uploading the corresponding files to the
   `content-media` Storage bucket.
3. `publications`, then `publication_contributors`, `publication_pages`, and
   `publication_references`.
4. `questions`, `question_submissions`, and `contact_submissions`.
5. `media_tag_assignments`, `question_editorial_metadata`, and
   `reference_editorial_notes`; then set category `image_media_id` values.

Flatten Payload publication arrays into the related contributor/page rows,
keeping their display order. Move private reference notes to
`reference_editorial_notes`; question-submission editorial notes remain in the
editor-only `question_submissions` table. Map
`originSubmission` to `question_editorial_metadata` and
`convertedQuestion` to `question_submissions.converted_question_id`.
Do not migrate Payload Admin users into `admin_users`; that table references
Supabase Auth users, so editors must be created in Supabase Authentication and
allowlisted separately.

For each Payload upload, copy the binary file to Supabase Storage, record its
new storage path in the matching `media` row, and keep the original media ID so
content relationships remain stable. Confirm that every publication cover,
PDF, reader page, and category image points to an imported media row.

Use the Supabase Dashboard CSV importer for small, flat tables. For a larger
or relational export, use a one-off trusted migration process that writes to
Supabase with privileged credentials kept outside the website and browser;
never put a service-role key in `.env.local` under a `NEXT_PUBLIC_` name or in
committed code. The running site itself uses only the publishable key and RLS.

## Verify before switching over

- Compare source and destination row counts for every collection.
- Check that all category, publication, question, contributor, page, reference,
  and media relationships resolve.
- Check both draft and published records, private notes, and submission statuses.
- Open the public archives, each migrated detail page, and each publication
  reader page; test uploads and the `/editor` workflow.
- Keep Payload read-only and available until the new site is confirmed. Do not
  delete the old Payload project or its files as part of this migration.
