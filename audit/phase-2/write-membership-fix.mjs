import fs from'node:fs';import path from'node:path';import crypto from'node:crypto';
const base=import.meta.dirname,{worktree}=JSON.parse(fs.readFileSync(path.join(base,'evidence/baseline.json'))),old=fs.readFileSync(path.join(worktree,'supabase/migrations/20260926131618_mobile_transactional_capability_hardening_v200.sql'),'utf8');
const original=old.match(/create or replace function private\.has_accounting_capability[\s\S]*?\$\$;/)[0],body=original.split('$$')[1].replace(/\r/g,''),expected=crypto.createHash('md5').update(body).digest('hex');
const replacement=original.replace('select exists(','select private.is_org_member(p_org) and exists(');
const target=fs.readdirSync(path.join(worktree,'supabase/migrations')).find(x=>x.endsWith('_require_active_canonical_accounting_membership.sql'));if(!target)throw Error('CLI migration file missing');
const sql=`-- Source-only P2 security correction. No posting, tax, payment or ledger semantics changed.
-- Requires the exact versioned v200 helper body; fail closed against unreviewed drift.
-- CREATE OR REPLACE preserves the existing signature, owner and ACL.
begin;
do $guard$
declare v_body text;
begin
  select replace(prosrc,chr(13),'') into v_body from pg_proc where oid=to_regprocedure('private.has_accounting_capability(uuid,text)');
  if v_body is null or md5(v_body)<>'${expected}' then
    raise exception 'Accounting capability body differs from reviewed v200 source; authoritative schema review required';
  end if;
end
$guard$;

${replacement.replace(/\r/g,'')}

commit;
`;
fs.writeFileSync(path.join(worktree,'supabase/migrations',target),sql);fs.writeFileSync(path.join(base,'evidence/membership-fix-provenance.json'),JSON.stringify({path:'supabase/migrations/'+target,source:'supabase/migrations/20260926131618_mobile_transactional_capability_hardening_v200.sql',expectedOriginalBodyMd5:expected,change:'Require private.is_org_member(p_org) before evaluating unchanged legacy capability role matrix',productionApplied:false},null,2));console.log(target,expected);
