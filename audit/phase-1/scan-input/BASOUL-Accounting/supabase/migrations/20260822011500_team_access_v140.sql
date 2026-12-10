create table if not exists public.organization_invitations (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null references public.organizations(id) on delete cascade,
 email text not null,
 role_id uuid not null references public.roles(id) on delete restrict,
 invited_by uuid not null references auth.users(id) on delete restrict,
 token text not null unique,
 status text not null default 'pending' check (status in ('pending','accepted','expired','revoked')),
 expires_at timestamptz not null,
 accepted_at timestamptz,
 created_at timestamptz not null default now(),
 constraint organization_invitations_email_lower check (email = lower(email))
);
create unique index if not exists organization_invitations_pending_unique on public.organization_invitations(organization_id,email) where status='pending';
create index if not exists organization_invitations_org_idx on public.organization_invitations(organization_id,created_at desc);
alter table public.organization_invitations enable row level security;

create policy "team admins can read invitations" on public.organization_invitations for select to authenticated using (
 exists(select 1 from public.user_roles ur join public.roles r on r.id=ur.role_id where ur.organization_id=organization_invitations.organization_id and ur.user_id=auth.uid() and r.code in ('owner','admin'))
);
create policy "team admins can create invitations" on public.organization_invitations for insert to authenticated with check (
 invited_by=auth.uid() and exists(select 1 from public.user_roles ur join public.roles r on r.id=ur.role_id where ur.organization_id=organization_invitations.organization_id and ur.user_id=auth.uid() and r.code in ('owner','admin'))
 and exists(select 1 from public.roles target where target.id=role_id and target.organization_id=organization_invitations.organization_id and target.code <> 'owner')
);
create policy "team admins can update invitations" on public.organization_invitations for update to authenticated using (
 exists(select 1 from public.user_roles ur join public.roles r on r.id=ur.role_id where ur.organization_id=organization_invitations.organization_id and ur.user_id=auth.uid() and r.code in ('owner','admin'))
) with check (
 exists(select 1 from public.user_roles ur join public.roles r on r.id=ur.role_id where ur.organization_id=organization_invitations.organization_id and ur.user_id=auth.uid() and r.code in ('owner','admin'))
);
