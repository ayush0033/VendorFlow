-- VendorFlow Migration 003: Private Storage Bucket & Auth Profile Trigger

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'supplier-documents',
  'supplier-documents',
  false, -- STRICTLY PRIVATE; access only through server-side signed URLs
  10485760,
  array[
    'application/pdf',
    'image/png',
    'image/jpeg',
    'image/webp',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
on conflict (id) do nothing;

-- Storage objects scoped by first folder segment = organization_id
create policy "Org members can read own org supplier documents"
  on storage.objects for select
  using (
    bucket_id = 'supplier-documents'
    and public.is_org_member((storage.foldername(name))[1]::uuid)
  );

create policy "Org members can upload own org supplier documents"
  on storage.objects for insert
  with check (
    bucket_id = 'supplier-documents'
    and public.has_org_role(
      (storage.foldername(name))[1]::uuid,
      array['org_owner', 'org_admin', 'procurement_manager', 'employee']
    )
  );

-- Auto-create user_profiles row on Supabase Auth signup.
-- NOTE: is_master_admin is ALWAYS false on public signup.
-- Master admin bootstrap happens exclusively server-side via MASTER_ADMIN_EMAIL.
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.user_profiles (id, email, full_name, is_master_admin, email_verified)
  values (
    new.id,
    lower(new.email),
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    false,
    coalesce(new.email_confirmed_at is not null, false)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();
