select jsonb_build_object(
 'database_version',version(),
 'authority','Historical 2026-08-24 committed capture plus 12 subsequent canonical migrations and two P2 authorization guards; current production NOT VERIFIED',
 'tables',(select jsonb_agg(jsonb_build_object('schema',n.nspname,'name',c.relname,'rls',c.relrowsecurity,'force_rls',c.relforcerowsecurity,'owner',pg_get_userbyid(c.relowner),'acl',c.relacl)) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname in ('public','private') and c.relkind in ('r','p')),
 'columns',(select jsonb_agg(to_jsonb(x)) from information_schema.columns x where table_schema in ('public','private')),
 'functions',(select jsonb_agg(jsonb_build_object('schema',n.nspname,'name',p.proname,'identity_arguments',pg_get_function_identity_arguments(p.oid),'definition',pg_get_functiondef(p.oid),'security_definer',p.prosecdef,'config',p.proconfig,'owner',pg_get_userbyid(p.proowner),'acl',p.proacl)) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in ('public','private') and p.prokind='f'),
 'views',(select jsonb_agg(jsonb_build_object('schema',n.nspname,'name',c.relname,'definition',pg_get_viewdef(c.oid,true),'options',c.reloptions,'acl',c.relacl)) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname in ('public','private') and c.relkind in ('v','m')),
 'policies',(select jsonb_agg(to_jsonb(x)) from pg_policies x where schemaname in ('public','private')),
 'triggers',(select jsonb_agg(jsonb_build_object('table',t.tgrelid::regclass::text,'name',t.tgname,'definition',pg_get_triggerdef(t.oid,true))) from pg_trigger t join pg_class c on c.oid=t.tgrelid join pg_namespace n on n.oid=c.relnamespace where n.nspname in ('public','private') and not t.tgisinternal),
 'constraints',(select jsonb_agg(jsonb_build_object('table',c.conrelid::regclass::text,'name',c.conname,'type',c.contype,'definition',pg_get_constraintdef(c.oid,true))) from pg_constraint c join pg_namespace n on n.oid=c.connamespace where n.nspname in ('public','private')),
 'grants',(select jsonb_agg(to_jsonb(x)) from information_schema.table_privileges x where table_schema in ('public','private')),
 'roles',(select jsonb_agg(jsonb_build_object('role',rolname,'bypassrls',rolbypassrls,'superuser',rolsuper)) from pg_roles where rolname in ('authenticated','anon','service_role'))
);
