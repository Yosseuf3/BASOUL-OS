-- BASOUL OS: real organization logo (owner decision 2027-01-01).
-- Private bucket, path <organization_id>/logo.(png|jpg|webp).
-- Read: active members of that organization only (has_permission 'read').
-- Write/replace/delete: organization owner only (manage_organization, rank 40),
-- matching the Owner-only web settings page. No SVG (script-injection surface).
begin;

alter table public.organizations
  add column if not exists logo_path text;

alter table public.organizations
  drop constraint if exists organizations_logo_path_shape;
alter table public.organizations
  add constraint organizations_logo_path_shape check (
    logo_path is null
    or logo_path ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/logo\.(png|jpg|webp)$'
  );

-- logo_path may only change by an owner of that same organization, and only
-- to a path inside that organization's own folder (or null).
create or replace function private.guard_organization_logo()
returns trigger language plpgsql security definer
set search_path = ''
as $$
begin
  if new.logo_path is distinct from old.logo_path then
    if not private.has_permission(old.id, 'manage_organization') then
      raise exception 'Organization owner required to change the logo' using errcode = '42501';
    end if;
    if new.logo_path is not null
       and split_part(new.logo_path, '/', 1) <> old.id::text then
      raise exception 'Logo path must belong to the organization' using errcode = '23514';
    end if;
  end if;
  return new;
end
$$;

drop trigger if exists organizations_guard_logo on public.organizations;
create trigger organizations_guard_logo
before update of logo_path on public.organizations
for each row execute function private.guard_organization_logo();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('organization-logos', 'organization-logos', false, 2097152,
        array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update
set name = excluded.name,
    public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists organization_logo_select on storage.objects;
drop policy if exists organization_logo_insert on storage.objects;
drop policy if exists organization_logo_update on storage.objects;
drop policy if exists organization_logo_delete on storage.objects;

create policy organization_logo_select on storage.objects
for select to authenticated
using (
  bucket_id = 'organization-logos'
  and name ~ '^[0-9a-f-]{36}/logo\.(png|jpg|webp)$'
  and private.has_permission(((storage.foldername(name))[1])::uuid, 'read')
);

create policy organization_logo_insert on storage.objects
for insert to authenticated
with check (
  bucket_id = 'organization-logos'
  and name ~ '^[0-9a-f-]{36}/logo\.(png|jpg|webp)$'
  and private.has_permission(((storage.foldername(name))[1])::uuid, 'manage_organization')
);

create policy organization_logo_update on storage.objects
for update to authenticated
using (
  bucket_id = 'organization-logos'
  and name ~ '^[0-9a-f-]{36}/logo\.(png|jpg|webp)$'
  and private.has_permission(((storage.foldername(name))[1])::uuid, 'manage_organization')
)
with check (
  bucket_id = 'organization-logos'
  and name ~ '^[0-9a-f-]{36}/logo\.(png|jpg|webp)$'
  and private.has_permission(((storage.foldername(name))[1])::uuid, 'manage_organization')
);

create policy organization_logo_delete on storage.objects
for delete to authenticated
using (
  bucket_id = 'organization-logos'
  and name ~ '^[0-9a-f-]{36}/logo\.(png|jpg|webp)$'
  and private.has_permission(((storage.foldername(name))[1])::uuid, 'manage_organization')
);

commit;
