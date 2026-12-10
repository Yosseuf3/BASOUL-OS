-- Remove SELECT overlap caused by authenticated FOR ALL policies while
-- preserving the exact authorization predicates for write operations.
do $$
declare
  r record;
begin
  for r in
    select s.tablename,
           s.policyname as select_name,
           s.qual as select_qual,
           w.policyname as write_name,
           w.qual as write_qual,
           w.with_check as write_check
    from pg_policies s
    join pg_policies w
      on w.schemaname=s.schemaname
     and w.tablename=s.tablename
    where s.schemaname='public'
      and s.cmd='SELECT'
      and s.roles='{authenticated}'::name[]
      and w.cmd='ALL'
      and w.roles='{authenticated}'::name[]
      and not exists (
        select 1 from pg_policies x
        where x.schemaname=s.schemaname and x.tablename=s.tablename
          and x.policyname not in (s.policyname,w.policyname)
          and x.cmd in ('SELECT','ALL')
      )
  loop
    execute format('drop policy %I on public.%I', r.write_name, r.tablename);
    execute format('create policy %I on public.%I for insert to authenticated with check (%s)',
                   r.write_name || '_insert', r.tablename, coalesce(r.write_check,r.write_qual));
    execute format('create policy %I on public.%I for update to authenticated using (%s) with check (%s)',
                   r.write_name || '_update', r.tablename, r.write_qual, coalesce(r.write_check,r.write_qual));
    execute format('create policy %I on public.%I for delete to authenticated using (%s)',
                   r.write_name || '_delete', r.tablename, r.write_qual);
  end loop;
end $$;
