-- NOT EXECUTED: project hibernation blocks this plan. Metadata only.
BEGIN READ ONLY;
SELECT version,name FROM supabase_migrations.schema_migrations WHERE version IN ('20261025043233','20261025043328');
SELECT schemaname,tablename,policyname,roles,cmd,qual,with_check FROM pg_policies WHERE schemaname IN ('public','storage');
SELECT n.nspname,c.relname,c.relrowsecurity,c.relforcerowsecurity,c.reloptions,c.relacl FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname IN ('public','private') AND c.relkind IN ('r','p','v','m');
SELECT n.nspname,p.proname,p.prosecdef,p.proconfig,p.proacl,pg_get_userbyid(p.proowner) owner FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname IN ('public','private');
ROLLBACK;
