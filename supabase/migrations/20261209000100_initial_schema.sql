create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

create table public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_editor()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = (select auth.uid())
  );
$$;

grant execute on function public.is_editor() to anon, authenticated;

create table public.categories (
  id text primary key default gen_random_uuid()::text,
  name text not null,
  slug text not null unique,
  description text not null default '',
  display_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.media_folders (
  id text primary key default gen_random_uuid()::text,
  name text not null,
  parent_id text references public.media_folders (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.media_tags (
  id text primary key default gen_random_uuid()::text,
  name text not null unique,
  created_at timestamptz not null default now()
);

create table public.media (
  id text primary key default gen_random_uuid()::text,
  storage_path text not null unique,
  file_name text not null,
  content_type text not null,
  alt text not null default '',
  folder_id text references public.media_folders (id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.categories
  add column image_media_id text references public.media (id) on delete set null;

create table public.media_tag_assignments (
  media_id text not null references public.media (id) on delete cascade,
  tag_id text not null references public.media_tags (id) on delete cascade,
  primary key (media_id, tag_id)
);

create table public.publications (
  id text primary key default gen_random_uuid()::text,
  title text not null,
  slug text not null unique,
  subtitle text,
  description text not null default '',
  category_id text not null references public.categories (id),
  issue_number text not null,
  publication_date date not null,
  reading_time integer not null check (reading_time > 0),
  featured boolean not null default false,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  cover_media_id text references public.media (id) on delete set null,
  pdf_media_id text references public.media (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.publication_contributors (
  id text primary key default gen_random_uuid()::text,
  publication_id text not null references public.publications (id) on delete cascade,
  name text not null,
  role text not null default '',
  display_order integer not null default 0
);

create table public.publication_pages (
  id text primary key default gen_random_uuid()::text,
  publication_id text not null references public.publications (id) on delete cascade,
  media_id text not null references public.media (id),
  alt text not null,
  caption text,
  contents_label text,
  display_order integer not null default 0
);

create table public.questions (
  id text primary key default gen_random_uuid()::text,
  title text not null,
  slug text not null unique,
  introduction text not null default '',
  category_id text not null references public.categories (id),
  public_visibility boolean not null default false,
  featured boolean not null default false,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  related_publication_id text references public.publications (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.question_submissions (
  id text primary key default gen_random_uuid()::text,
  question text not null check (length(question) between 10 and 500),
  context text check (context is null or length(context) <= 2000),
  name text check (name is null or length(name) <= 120),
  email text check (email is null or length(email) <= 200),
  status text not null default 'pending'
    check (status in ('pending', 'under-review', 'accepted', 'rejected', 'converted', 'archived')),
  editorial_notes text,
  created_at timestamptz not null default now()
);

alter table public.question_submissions
  add column converted_question_id text references public.questions (id) on delete set null;

create table public.question_editorial_metadata (
  question_id text primary key references public.questions (id) on delete cascade,
  origin_submission_id text references public.question_submissions (id) on delete set null
);

create table public.contact_submissions (
  id text primary key default gen_random_uuid()::text,
  name text not null check (length(name) between 2 and 120),
  email text not null check (length(email) <= 200),
  subject text not null check (length(subject) between 3 and 180),
  message text not null check (length(message) between 10 and 4000),
  status text not null default 'new'
    check (status in ('new', 'read', 'replied', 'archived')),
  created_at timestamptz not null default now()
);

create table public.publication_references (
  id text primary key default gen_random_uuid()::text,
  title text not null,
  author_or_institution text,
  source_type text not null check (source_type in ('book', 'journal', 'website', 'manuscript', 'other')),
  book_or_publication_title text,
  chapter text,
  page text,
  volume text,
  url text,
  publication_id text not null references public.publications (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.reference_editorial_notes (
  reference_id text primary key references public.publication_references (id) on delete cascade,
  editorial_notes text not null
);

create index publications_status_date_idx
  on public.publications (status, publication_date desc);
create index questions_status_featured_idx
  on public.questions (status, featured desc, created_at desc);
create index questions_category_idx on public.questions (category_id);
create index publication_pages_order_idx
  on public.publication_pages (publication_id, display_order);
create index publication_contributors_order_idx
  on public.publication_contributors (publication_id, display_order);
create index references_publication_idx on public.publication_references (publication_id);
create index questions_title_trgm_idx on public.questions using gin (title gin_trgm_ops);
create index publications_title_trgm_idx on public.publications using gin (title gin_trgm_ops);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger categories_set_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();
create trigger publications_set_updated_at
  before update on public.publications
  for each row execute function public.set_updated_at();
create trigger questions_set_updated_at
  before update on public.questions
  for each row execute function public.set_updated_at();

alter table public.admin_users enable row level security;
alter table public.categories enable row level security;
alter table public.media_folders enable row level security;
alter table public.media_tags enable row level security;
alter table public.media enable row level security;
alter table public.media_tag_assignments enable row level security;
alter table public.publications enable row level security;
alter table public.publication_contributors enable row level security;
alter table public.publication_pages enable row level security;
alter table public.questions enable row level security;
alter table public.question_editorial_metadata enable row level security;
alter table public.question_submissions enable row level security;
alter table public.contact_submissions enable row level security;
alter table public.publication_references enable row level security;
alter table public.reference_editorial_notes enable row level security;

create policy "Editors can read admin users"
  on public.admin_users for select to authenticated
  using ((select public.is_editor()));
create policy "Editors can manage admin users"
  on public.admin_users for all to authenticated
  using ((select public.is_editor()))
  with check ((select public.is_editor()));

create policy "Public can read active categories"
  on public.categories for select to anon, authenticated
  using (active or (select public.is_editor()));
create policy "Editors can manage categories"
  on public.categories for all to authenticated
  using ((select public.is_editor()))
  with check ((select public.is_editor()));

create policy "Editors can read and manage media folders"
  on public.media_folders for all to authenticated
  using ((select public.is_editor()))
  with check ((select public.is_editor()));
create policy "Editors can read and manage media tags"
  on public.media_tags for all to authenticated
  using ((select public.is_editor()))
  with check ((select public.is_editor()));

create policy "Public can read content media"
  on public.media for select to anon, authenticated
  using (true);
create policy "Editors can manage media"
  on public.media for all to authenticated
  using ((select public.is_editor()))
  with check ((select public.is_editor()));
create policy "Editors can manage media tag assignments"
  on public.media_tag_assignments for all to authenticated
  using ((select public.is_editor()))
  with check ((select public.is_editor()));

create policy "Public can read published publications"
  on public.publications for select to anon, authenticated
  using (status = 'published' or (select public.is_editor()));
create policy "Editors can manage publications"
  on public.publications for all to authenticated
  using ((select public.is_editor()))
  with check ((select public.is_editor()));

create policy "Public can read pages of published publications"
  on public.publication_pages for select to anon, authenticated
  using (
    exists (
      select 1 from public.publications
      where publications.id = publication_pages.publication_id
        and publications.status = 'published'
    )
    or (select public.is_editor())
  );
create policy "Editors can manage publication pages"
  on public.publication_pages for all to authenticated
  using ((select public.is_editor()))
  with check ((select public.is_editor()));

create policy "Public can read contributors of published publications"
  on public.publication_contributors for select to anon, authenticated
  using (
    exists (
      select 1 from public.publications
      where publications.id = publication_contributors.publication_id
        and publications.status = 'published'
    )
    or (select public.is_editor())
  );
create policy "Editors can manage publication contributors"
  on public.publication_contributors for all to authenticated
  using ((select public.is_editor()))
  with check ((select public.is_editor()));

create policy "Public can read published visible questions"
  on public.questions for select to anon, authenticated
  using (
    (status = 'published' and public_visibility)
    or (select public.is_editor())
  );
create policy "Editors can manage questions"
  on public.questions for all to authenticated
  using ((select public.is_editor()))
  with check ((select public.is_editor()));

create policy "Editors can manage question editorial metadata"
  on public.question_editorial_metadata for all to authenticated
  using ((select public.is_editor()))
  with check ((select public.is_editor()));

create policy "Visitors can submit questions"
  on public.question_submissions for insert to anon, authenticated
  with check (true);
create policy "Editors can read question submissions"
  on public.question_submissions for select to authenticated
  using ((select public.is_editor()));
create policy "Editors can manage question submissions"
  on public.question_submissions for update to authenticated
  using ((select public.is_editor()))
  with check ((select public.is_editor()));
create policy "Editors can delete question submissions"
  on public.question_submissions for delete to authenticated
  using ((select public.is_editor()));

create policy "Visitors can submit contact messages"
  on public.contact_submissions for insert to anon, authenticated
  with check (true);
create policy "Editors can read contact submissions"
  on public.contact_submissions for select to authenticated
  using ((select public.is_editor()));
create policy "Editors can update contact submissions"
  on public.contact_submissions for update to authenticated
  using ((select public.is_editor()))
  with check ((select public.is_editor()));
create policy "Editors can delete contact submissions"
  on public.contact_submissions for delete to authenticated
  using ((select public.is_editor()));

create policy "Public can read references for published publications"
  on public.publication_references for select to anon, authenticated
  using (
    exists (
      select 1 from public.publications
      where publications.id = publication_references.publication_id
        and publications.status = 'published'
    )
    or (select public.is_editor())
  );
create policy "Editors can manage references"
  on public.publication_references for all to authenticated
  using ((select public.is_editor()))
  with check ((select public.is_editor()));
create policy "Editors can manage reference editorial notes"
  on public.reference_editorial_notes for all to authenticated
  using ((select public.is_editor()))
  with check ((select public.is_editor()));

insert into storage.buckets (id, name, public)
values ('content-media', 'content-media', true)
on conflict (id) do update set public = excluded.public;

grant insert, update, delete on storage.objects to authenticated;

create policy "Editors can upload content media"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'content-media'
    and (select public.is_editor())
  );
create policy "Editors can update content media"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'content-media'
    and (select public.is_editor())
  )
  with check (
    bucket_id = 'content-media'
    and (select public.is_editor())
  );
create policy "Editors can delete content media"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'content-media'
    and (select public.is_editor())
  );

grant select on
  public.categories,
  public.media,
  public.publications,
  public.publication_contributors,
  public.publication_pages,
  public.questions,
  public.publication_references
to anon, authenticated;

revoke all privileges on
  public.question_submissions,
  public.contact_submissions
from anon, authenticated;

grant insert (question, context, name, email)
  on public.question_submissions to anon, authenticated;
grant insert (name, email, subject, message)
  on public.contact_submissions to anon, authenticated;

grant select, insert, update, delete on
  public.admin_users,
  public.categories,
  public.media_folders,
  public.media_tags,
  public.media,
  public.media_tag_assignments,
  public.publications,
  public.publication_contributors,
  public.publication_pages,
  public.questions,
  public.question_editorial_metadata,
  public.publication_references,
  public.reference_editorial_notes
to authenticated;

grant select, update, delete on
  public.question_submissions,
  public.contact_submissions
to authenticated;
