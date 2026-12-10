-- Explicit privilege correction for Supabase projects created with legacy default grants.
revoke all on public.r1_organizations,public.r1_organization_memberships,public.r1_memories,public.r1_memory_preferences,public.r1_personality_profiles,public.r1_memory_audit from anon,authenticated;
grant select on public.r1_organizations,public.r1_organization_memberships to authenticated;
grant select,insert,update,delete on public.r1_memories,public.r1_memory_preferences,public.r1_personality_profiles to authenticated;
grant select,insert on public.r1_memory_audit to authenticated;
