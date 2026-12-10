-- PREPARED ONLY: NOT EXECUTED IN PHASE 2R.
-- Use only after authorized current project identity and naturally-active/non-hibernated state are verified.
-- Metadata only: never execute application routines/views or read financial/customer/auth rows.
begin read only;
set local statement_timeout='15s';
select current_database(),current_setting('server_version'),current_setting('transaction_read_only');
select n.nspname,c.relname,c.relkind,c.relrowsecurity,c.relforcerowsecurity,
       pg_get_userbyid(c.relowner) as owner,c.relacl
from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace
where n.nspname in ('public','private') and c.relkind in ('r','p','v','m','S');
select table_schema,table_name,column_name,ordinal_position,data_type,udt_schema,udt_name,
       is_nullable,column_default,character_maximum_length,numeric_precision,numeric_scale
from information_schema.columns where table_schema in ('public','private') order by table_schema,table_name,ordinal_position;
select n.nspname,p.proname,pg_get_function_identity_arguments(p.oid) as signature,
       pg_get_functiondef(p.oid) as definition,p.prosecdef,p.proconfig,
       pg_get_userbyid(p.proowner) as owner,p.proacl
from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace
where n.nspname in ('public','private') and p.prokind='f';
select t.tgrelid::regclass as relation,t.tgname,pg_get_triggerdef(t.oid,true)
from pg_catalog.pg_trigger t join pg_catalog.pg_class c on c.oid=t.tgrelid
join pg_catalog.pg_namespace n on n.oid=c.relnamespace
where n.nspname in ('public','private') and not t.tgisinternal;
select schemaname,tablename,policyname,permissive,roles,cmd,qual,with_check
from pg_catalog.pg_policies where schemaname in ('public','private');
select n.nspname,c.relname,c.reloptions,pg_get_viewdef(c.oid,true)
from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace
where n.nspname in ('public','private') and c.relkind in ('v','m');
select conrelid::regclass,conname,contype,pg_get_constraintdef(oid,true)
from pg_catalog.pg_constraint where connamespace in (select oid from pg_catalog.pg_namespace where nspname in ('public','private'));
select schemaname,tablename,indexname,indexdef from pg_catalog.pg_indexes where schemaname in ('public','private');
select grantor,grantee,table_schema,table_name,privilege_type,is_grantable
from information_schema.table_privileges where table_schema in ('public','private');
select grantor,grantee,routine_schema,routine_name,specific_name,privilege_type,is_grantable
from information_schema.routine_privileges where routine_schema in ('public','private');
select rolname,rolsuper,rolinherit,rolcreaterole,rolcreatedb,rolcanlogin,rolbypassrls from pg_catalog.pg_roles;
select roleid::regrole,member::regrole,grantor::regrole,admin_option from pg_catalog.pg_auth_members;
-- Discover migration ledger column names only. Query version/name/checksum columns in a second reviewed read-only request.
-- Never retrieve stored migration statement payloads: they may contain data.
select table_schema,table_name,column_name,data_type from information_schema.columns
where table_schema='supabase_migrations' and table_name='schema_migrations';
rollback;
