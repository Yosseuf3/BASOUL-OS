-- Cover AI-domain foreign keys that are not leading columns of existing scope indexes.
create index ai_sessions_user_id_idx on public.ai_sessions(user_id);
create index ai_messages_organization_id_idx on public.ai_messages(organization_id);
create index ai_messages_user_id_idx on public.ai_messages(user_id);
create index ai_memories_user_id_idx on public.ai_memories(user_id);
create index ai_personality_profiles_user_id_idx on public.ai_personality_profiles(user_id);
