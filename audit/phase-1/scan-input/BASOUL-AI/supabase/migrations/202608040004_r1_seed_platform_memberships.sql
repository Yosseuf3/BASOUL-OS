-- Provision existing Platform identities without hardcoded generated IDs.
do $$
declare platform_organization_id uuid;
begin
  select id into platform_organization_id from public.r1_organizations order by created_at,id limit 1;
  if platform_organization_id is null then
    insert into public.r1_organizations(name) values('YOSSEUF Platform') returning id into platform_organization_id;
  end if;
  insert into public.r1_organization_memberships(organization_id,user_id,role,status,is_default)
  select platform_organization_id,u.id,'member','active',true from auth.users u
  on conflict(organization_id,user_id) do nothing;
end $$;
