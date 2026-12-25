-- VendorFlow Migration 004: Contact submissions & organization bootstrap helper
-- Supports full live Supabase persistence across every form and onboarding flow.

create table if not exists public.contact_submissions (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('contact', 'feature_request', 'bug_report', 'customization', 'business_inquiry')),
  name text not null,
  email text not null,
  company text not null default '',
  subject text not null,
  message text not null,
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.contact_submissions enable row level security;

-- Only master admin can read submitted contact inquiries; inserts happen server-side via service role
create policy "Master admin can view contact submissions"
  on public.contact_submissions for select
  using (public.is_master_admin());

-- Allow newly authenticated users to view/insert their initial org membership safely
drop policy if exists "Authenticated user can bootstrap owner membership" on public.organization_members;
create policy "Authenticated user can bootstrap owner membership"
  on public.organization_members for insert
  with check (
    user_id = auth.uid()
    and role = 'org_owner'
    and not exists (
      select 1 from public.organization_members existing
      where existing.organization_id = organization_members.organization_id
    )
  );
