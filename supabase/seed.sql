-- VendorFlow Default Seed (Configuration Only — NO fake production users)
-- Application singleton settings and default feature flags.

insert into public.application_settings (
  id,
  maintenance_mode,
  analytics_enabled,
  require_analytics_consent,
  allow_public_signups,
  default_expiry_reminder_days,
  support_email
)
values (1, false, true, true, true, array[30, 14, 7, 0], 'gelotayush@gmail.com')
on conflict (id) do nothing;

insert into public.feature_flags (key, name, description, enabled)
values
  ('supplier_portal', 'Public Supplier Portal', 'Allow suppliers to self-register and save draft onboarding progress via secure invitation links.', true),
  ('expiry_reminders', 'Automated Expiry Reminders', 'Enable scheduled 30/14/7/0-day expiration checks and deduplicated alerts.', true),
  ('dual_approval_engine', 'Dual Approval Engine', 'Allow organizations to require independent reviewer approval on suppliers and documents.', true),
  ('first_party_analytics', 'First-Party Product Analytics', 'Collect privacy-conscious page views and feature usage metrics for product improvement.', true),
  ('google_sso', 'Google Authentication', 'Expose Google SSO button when Supabase OAuth provider credentials are configured.', false)
on conflict (key) do nothing;
