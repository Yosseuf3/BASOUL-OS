-- Harden ZATCA sequence table direct access.
revoke all on table public.zatca_document_sequences from anon, authenticated;
drop policy if exists zatca_document_sequences_service_only on public.zatca_document_sequences;
create policy zatca_document_sequences_service_only
on public.zatca_document_sequences
for all
to service_role
using (true)
with check (true);

-- Consolidate legacy RLS policies that were scoped TO public and used
-- a SELECT policy plus a FOR ALL write policy. Preserve authorization
-- expressions while scoping evaluation to authenticated users only.
do $$
declare
  r record;
begin
  for r in
    with candidates as (
      select tablename
      from pg_policies
      where schemaname='public'
      group by tablename
      having count(*) filter (where cmd='SELECT' and roles='{public}'::name[]) = 1
         and count(*) filter (where cmd='ALL' and roles='{public}'::name[]) = 1
    )
    select s.tablename,
           s.policyname as select_name,
           s.qual as select_qual,
           w.policyname as write_name,
           w.qual as write_qual,
           w.with_check as write_check
    from candidates c
    join pg_policies s on s.schemaname='public' and s.tablename=c.tablename and s.cmd='SELECT' and s.roles='{public}'::name[]
    join pg_policies w on w.schemaname='public' and w.tablename=c.tablename and w.cmd='ALL' and w.roles='{public}'::name[]
  loop
    execute format('drop policy %I on public.%I', r.select_name, r.tablename);
    execute format('drop policy %I on public.%I', r.write_name, r.tablename);

    execute format('create policy %I on public.%I for select to authenticated using (%s)',
                   r.select_name, r.tablename, r.select_qual);
    execute format('create policy %I on public.%I for insert to authenticated with check (%s)',
                   r.write_name || '_insert', r.tablename, coalesce(r.write_check, r.write_qual));
    execute format('create policy %I on public.%I for update to authenticated using (%s) with check (%s)',
                   r.write_name || '_update', r.tablename, r.write_qual, coalesce(r.write_check, r.write_qual));
    execute format('create policy %I on public.%I for delete to authenticated using (%s)',
                   r.write_name || '_delete', r.tablename, r.write_qual);
  end loop;
end $$;

-- Add covering indexes for every currently-unindexed single-column FK in public.
do $$
declare
  r record;
  idx_name text;
begin
  for r in
    select c.oid as constraint_oid,
           t.relname as table_name,
           a.attname as column_name
    from pg_constraint c
    join pg_class t on t.oid=c.conrelid
    join pg_namespace n on n.oid=t.relnamespace
    join pg_attribute a on a.attrelid=c.conrelid and a.attnum=c.conkey[1]
    where c.contype='f'
      and n.nspname='public'
      and array_length(c.conkey,1)=1
      and not exists (
        select 1 from pg_index i
        where i.indrelid=c.conrelid
          and i.indisvalid
          and i.indpred is null
          and i.indkey[0]=c.conkey[1]
      )
  loop
    idx_name := left('idx_fk_' || r.table_name || '_' || r.column_name, 55) || '_' || substr(md5(r.constraint_oid::text),1,7);
    execute format('create index if not exists %I on public.%I (%I)', idx_name, r.table_name, r.column_name);
  end loop;
end $$;
