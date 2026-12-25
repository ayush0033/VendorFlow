-- VendorFlow Initial Database Schema
-- Migration 001: Core tables, UUIDs, foreign keys, indexes, and timestamps

create extension if not exists "pgcrypto";

-- Helper to keep updated_at synchronized
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- 1. Organizations
create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  industry text not null default 'General',
  country text not null default 'United States',
  website text,
  description text,
  require_dual_approval boolean not null default false,
  block_self_approval boolean not null default true,
  expiry_reminder_days integer[] not null default array[30, 14, 7, 0],
  deleted_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 2. User profiles (linked to auth.users)
create table if not exists public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  avatar_url text,
  is_master_admin boolean not null default false,
  status text not null default 'active' check (status in ('active', 'suspended')),
  email_verified boolean not null default false,
  last_active_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 3. Organization memberships
create table if not exists public.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid references public.user_profiles(id) on delete cascade,
  email text not null,
  full_name text not null,
  role text not null check (role in ('org_owner', 'org_admin', 'procurement_manager', 'employee', 'supplier')),
  status text not null default 'invited' check (status in ('active', 'invited', 'suspended')),
  invited_by uuid references public.user_profiles(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (organization_id, email)
);

-- 4. Supplier categories
create table if not exists public.supplier_categories (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  description text not null default '',
  color text not null default '#625BFF',
  created_at timestamptz not null default timezone('utc', now()),
  unique (organization_id, name)
);

-- 5. Suppliers
create table if not exists public.suppliers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  category_id uuid references public.supplier_categories(id) on delete set null,
  name text not null,
  company_name text not null,
  legal_business_name text not null default '',
  registration_number text,
  tax_reference text,
  email text not null,
  phone text not null default '',
  website text,
  country text not null,
  address text not null default '',
  status text not null default 'draft'
    check (status in ('draft', 'invited', 'submitted', 'under_review', 'approved', 'rejected', 'suspended', 'archived')),
  description text not null default '',
  contacts jsonb not null default '[]'::jsonb,
  notes jsonb not null default '[]'::jsonb,
  is_archived boolean not null default false,
  deleted_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 6. Supplier invitations (store SHA-256 hash only — never plaintext token)
create table if not exists public.supplier_invitations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  supplier_id uuid references public.suppliers(id) on delete set null,
  email text not null,
  company_name text not null,
  token_hash text not null unique,
  required_documents text[] not null default array['business_registration', 'tax_documentation'],
  status text not null default 'pending'
    check (status in ('pending', 'in_progress', 'submitted', 'approved', 'rejected', 'expired', 'revoked')),
  draft_payload jsonb,
  expires_at timestamptz not null,
  sent_at timestamptz not null default timezone('utc', now()),
  submitted_at timestamptz,
  created_by uuid references public.user_profiles(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 7. Supplier documents
create table if not exists public.supplier_documents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  supplier_id uuid not null references public.suppliers(id) on delete cascade,
  name text not null,
  category text not null check (category in (
    'business_registration', 'tax_documentation', 'insurance_certificate',
    'contract', 'license', 'certification', 'other'
  )),
  file_name text not null,
  storage_path text not null,
  mime_type text not null,
  file_size bigint not null default 0,
  version integer not null default 1,
  status text not null default 'pending_review'
    check (status in ('valid', 'expiring_soon', 'expired', 'pending_review', 'rejected', 'missing')),
  uploaded_by uuid references public.user_profiles(id) on delete set null,
  expiration_date date,
  last_reminder_days_sent integer[] not null default array[]::integer[],
  notes text,
  deleted_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 8. Approval requests
create table if not exists public.approval_requests (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  supplier_id uuid not null references public.suppliers(id) on delete cascade,
  document_id uuid references public.supplier_documents(id) on delete set null,
  type text not null check (type in ('new_supplier', 'document_approval', 'profile_change', 'supplier_reactivation')),
  title text not null,
  description text not null default '',
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'changes_requested')),
  requested_by uuid references public.user_profiles(id) on delete set null,
  assigned_reviewer_id uuid references public.user_profiles(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 9. Approval events
create table if not exists public.approval_events (
  id uuid primary key default gen_random_uuid(),
  approval_id uuid not null references public.approval_requests(id) on delete cascade,
  actor_id uuid references public.user_profiles(id) on delete set null,
  actor_name text not null,
  action text not null check (action in ('created', 'assigned', 'approved', 'rejected', 'changes_requested', 'commented')),
  comment text not null,
  created_at timestamptz not null default timezone('utc', now())
);

-- 10. Notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid references public.user_profiles(id) on delete cascade,
  type text not null check (type in (
    'new_supplier_registration', 'supplier_approval_pending', 'supplier_approved',
    'supplier_rejected', 'document_expiring', 'document_expired',
    'new_document_uploaded', 'team_invitation', 'approval_requested'
  )),
  title text not null,
  message text not null,
  link text not null default '/app',
  is_read boolean not null default false,
  dedupe_key text,
  created_at timestamptz not null default timezone('utc', now()),
  unique (organization_id, dedupe_key)
);

-- 11. Notification preferences
create table if not exists public.notification_preferences (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references public.user_profiles(id) on delete cascade,
  email_enabled boolean not null default true,
  in_app_enabled boolean not null default true,
  expiry_alerts boolean not null default true,
  approval_alerts boolean not null default true,
  onboarding_alerts boolean not null default true,
  team_alerts boolean not null default true,
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (organization_id, user_id)
);

-- 12. Audit logs
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete set null,
  actor_id uuid references public.user_profiles(id) on delete set null,
  actor_email text not null,
  scope text not null check (scope in ('organization', 'master_admin', 'security')),
  action text not null,
  target_type text not null,
  target_id text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

-- 13. Analytics sessions (first-party privacy-conscious)
create table if not exists public.analytics_sessions (
  id text primary key,
  user_id uuid references public.user_profiles(id) on delete set null,
  started_at timestamptz not null default timezone('utc', now()),
  last_seen_at timestamptz not null default timezone('utc', now()),
  device_category text not null default 'desktop',
  browser_category text not null default 'Unknown',
  referrer text,
  region text
);

-- 14. Product analytics events
create table if not exists public.product_analytics_events (
  id uuid primary key default gen_random_uuid(),
  session_id text not null references public.analytics_sessions(id) on delete cascade,
  user_id uuid references public.user_profiles(id) on delete set null,
  event_type text not null check (event_type in (
    'page_view', 'feature_used', 'button_click',
    'signup_completed', 'onboarding_started', 'onboarding_completed'
  )),
  path text not null,
  label text,
  device_category text not null default 'desktop',
  browser_category text not null default 'Unknown',
  referrer text,
  region text,
  duration_seconds integer,
  created_at timestamptz not null default timezone('utc', now())
);

-- 15. Feature flags
create table if not exists public.feature_flags (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  name text not null,
  description text not null default '',
  enabled boolean not null default true,
  updated_at timestamptz not null default timezone('utc', now())
);

-- 16. Application settings (singleton row id = 1)
create table if not exists public.application_settings (
  id integer primary key default 1 check (id = 1),
  maintenance_mode boolean not null default false,
  analytics_enabled boolean not null default true,
  require_analytics_consent boolean not null default true,
  allow_public_signups boolean not null default true,
  default_expiry_reminder_days integer[] not null default array[30, 14, 7, 0],
  support_email text not null default 'gelotayush@gmail.com',
  updated_at timestamptz not null default timezone('utc', now())
);

-- Performance indexes
create index if not exists idx_org_members_user on public.organization_members(user_id);
create index if not exists idx_org_members_org on public.organization_members(organization_id);
create index if not exists idx_suppliers_org_status on public.suppliers(organization_id, status) where deleted_at is null;
create index if not exists idx_suppliers_org_created on public.suppliers(organization_id, created_at desc);
create index if not exists idx_invitations_org on public.supplier_invitations(organization_id, status);
create index if not exists idx_documents_org_expiry on public.supplier_documents(organization_id, expiration_date) where deleted_at is null;
create index if not exists idx_documents_supplier on public.supplier_documents(supplier_id);
create index if not exists idx_approvals_org_status on public.approval_requests(organization_id, status);
create index if not exists idx_notifications_org_read on public.notifications(organization_id, is_read, created_at desc);
create index if not exists idx_audit_logs_created on public.audit_logs(created_at desc);
create index if not exists idx_analytics_events_created on public.product_analytics_events(created_at desc);
create index if not exists idx_analytics_events_path on public.product_analytics_events(path);

-- Updated-at triggers
create trigger trg_organizations_updated before update on public.organizations for each row execute function public.set_updated_at();
create trigger trg_user_profiles_updated before update on public.user_profiles for each row execute function public.set_updated_at();
create trigger trg_org_members_updated before update on public.organization_members for each row execute function public.set_updated_at();
create trigger trg_suppliers_updated before update on public.suppliers for each row execute function public.set_updated_at();
create trigger trg_invitations_updated before update on public.supplier_invitations for each row execute function public.set_updated_at();
create trigger trg_documents_updated before update on public.supplier_documents for each row execute function public.set_updated_at();
create trigger trg_approvals_updated before update on public.approval_requests for each row execute function public.set_updated_at();
