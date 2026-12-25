-- VendorFlow Migration 002: Row Level Security (RLS) & Tenant Isolation
-- Strictly enforces organization-level isolation and blocks privilege escalation.

alter table public.organizations enable row level security;
alter table public.user_profiles enable row level security;
alter table public.organization_members enable row level security;
alter table public.supplier_categories enable row level security;
alter table public.suppliers enable row level security;
alter table public.supplier_invitations enable row level security;
alter table public.supplier_documents enable row level security;
alter table public.approval_requests enable row level security;
alter table public.approval_events enable row level security;
alter table public.notifications enable row level security;
alter table public.notification_preferences enable row level security;
alter table public.audit_logs enable row level security;
alter table public.analytics_sessions enable row level security;
alter table public.product_analytics_events enable row level security;
alter table public.feature_flags enable row level security;
alter table public.application_settings enable row level security;

-- Helper functions (SECURITY DEFINER with fixed search_path)
create or replace function public.is_org_member(target_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.organization_members m
    where m.organization_id = target_org_id
      and m.user_id = auth.uid()
      and m.status = 'active'
  );
$$;

create or replace function public.has_org_role(target_org_id uuid, allowed_roles text[])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.organization_members m
    where m.organization_id = target_org_id
      and m.user_id = auth.uid()
      and m.status = 'active'
      and m.role = any(allowed_roles)
  );
$$;

create or replace function public.is_master_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_profiles u
    where u.id = auth.uid()
      and u.is_master_admin = true
      and u.status = 'active'
  );
$$;

-- User profiles: users read/update own profile; NEVER allowed to self-promote is_master_admin
create policy "Users can view own profile"
  on public.user_profiles for select
  using (id = auth.uid() or public.is_master_admin());

create policy "Users can update own non-privileged profile fields"
  on public.user_profiles for update
  using (id = auth.uid())
  with check (
    id = auth.uid()
    and is_master_admin = (select is_master_admin from public.user_profiles where id = auth.uid())
    and status = (select status from public.user_profiles where id = auth.uid())
  );

-- Organizations: members only
create policy "Members can view their organizations"
  on public.organizations for select
  using (public.is_org_member(id));

create policy "Owners and admins can update their organization"
  on public.organizations for update
  using (public.has_org_role(id, array['org_owner', 'org_admin']));

create policy "Authenticated users can create organizations"
  on public.organizations for insert
  with check (auth.uid() is not null);

-- Organization members
create policy "Members can view organization roster"
  on public.organization_members for select
  using (public.is_org_member(organization_id));

create policy "Owners and admins can manage members"
  on public.organization_members for all
  using (public.has_org_role(organization_id, array['org_owner', 'org_admin']))
  with check (public.has_org_role(organization_id, array['org_owner', 'org_admin']));

-- Categories
create policy "Members can read categories"
  on public.supplier_categories for select
  using (public.is_org_member(organization_id));

create policy "Managers can manage categories"
  on public.supplier_categories for all
  using (public.has_org_role(organization_id, array['org_owner', 'org_admin', 'procurement_manager']))
  with check (public.has_org_role(organization_id, array['org_owner', 'org_admin', 'procurement_manager']));

-- Suppliers: STRICT tenant isolation (master_admin does NOT bypass!)
create policy "Org members can view suppliers"
  on public.suppliers for select
  using (public.is_org_member(organization_id));

create policy "Authorized members can create suppliers"
  on public.suppliers for insert
  with check (public.has_org_role(organization_id, array['org_owner', 'org_admin', 'procurement_manager', 'employee']));

create policy "Authorized members can update suppliers"
  on public.suppliers for update
  using (public.has_org_role(organization_id, array['org_owner', 'org_admin', 'procurement_manager']));

create policy "Owners and admins can delete suppliers"
  on public.suppliers for delete
  using (public.has_org_role(organization_id, array['org_owner', 'org_admin']));

-- Invitations
create policy "Org members can view invitations"
  on public.supplier_invitations for select
  using (public.is_org_member(organization_id));

create policy "Authorized members can create and manage invitations"
  on public.supplier_invitations for all
  using (public.has_org_role(organization_id, array['org_owner', 'org_admin', 'procurement_manager']))
  with check (public.has_org_role(organization_id, array['org_owner', 'org_admin', 'procurement_manager']));

-- Documents: STRICT tenant isolation (private storage paths only)
create policy "Org members can view documents"
  on public.supplier_documents for select
  using (public.is_org_member(organization_id));

create policy "Org members can upload documents"
  on public.supplier_documents for insert
  with check (public.has_org_role(organization_id, array['org_owner', 'org_admin', 'procurement_manager', 'employee']));

create policy "Managers can update documents"
  on public.supplier_documents for update
  using (public.has_org_role(organization_id, array['org_owner', 'org_admin', 'procurement_manager']));

-- Approvals
create policy "Org members can view approvals"
  on public.approval_requests for select
  using (public.is_org_member(organization_id));

create policy "Org members can create approval requests"
  on public.approval_requests for insert
  with check (public.has_org_role(organization_id, array['org_owner', 'org_admin', 'procurement_manager', 'employee']));

create policy "Reviewers can update approval requests"
  on public.approval_requests for update
  using (public.has_org_role(organization_id, array['org_owner', 'org_admin', 'procurement_manager']));

-- Approval events
create policy "Org members can view approval history"
  on public.approval_events for select
  using (exists (
    select 1 from public.approval_requests r
    where r.id = approval_id and public.is_org_member(r.organization_id)
  ));

create policy "Org members can append approval events"
  on public.approval_events for insert
  with check (exists (
    select 1 from public.approval_requests r
    where r.id = approval_id and public.is_org_member(r.organization_id)
  ));

-- Notifications & preferences
create policy "Org members can view notifications"
  on public.notifications for select
  using (public.is_org_member(organization_id) and (user_id is null or user_id = auth.uid()));

create policy "Users can update own notifications"
  on public.notifications for update
  using (public.is_org_member(organization_id) and (user_id is null or user_id = auth.uid()));

create policy "Users manage own notification preferences"
  on public.notification_preferences for all
  using (user_id = auth.uid() and public.is_org_member(organization_id))
  with check (user_id = auth.uid() and public.is_org_member(organization_id));

-- Audit logs: org admins see their org scope; master admin sees master_admin/security scope
create policy "Admins can view org audit logs"
  on public.audit_logs for select
  using (
    (organization_id is not null and public.has_org_role(organization_id, array['org_owner', 'org_admin']))
    or (public.is_master_admin() and scope in ('master_admin', 'security'))
  );

-- Analytics: master admin read-only aggregate view; server inserts via service role
create policy "Master admin can view analytics sessions"
  on public.analytics_sessions for select
  using (public.is_master_admin());

create policy "Master admin can view analytics events"
  on public.product_analytics_events for select
  using (public.is_master_admin());

-- Feature flags & settings: public read of flags; master admin write
create policy "Authenticated users read feature flags"
  on public.feature_flags for select
  using (true);

create policy "Master admin manages feature flags"
  on public.feature_flags for all
  using (public.is_master_admin())
  with check (public.is_master_admin());

create policy "Master admin manages application settings"
  on public.application_settings for all
  using (public.is_master_admin())
  with check (public.is_master_admin());
