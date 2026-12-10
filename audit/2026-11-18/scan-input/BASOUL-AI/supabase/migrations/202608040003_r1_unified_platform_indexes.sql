-- Cover R1 auth.user foreign keys reported by the target performance advisor.
create index r1_memories_user_id_idx on public.r1_memories(user_id);
create index r1_memory_audit_user_id_idx on public.r1_memory_audit(user_id);
create index r1_memory_preferences_user_id_idx on public.r1_memory_preferences(user_id);
create index r1_personality_profiles_user_id_idx on public.r1_personality_profiles(user_id);
