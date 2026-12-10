import fs from 'node:fs';import path from 'node:path';import {spawn} from 'node:child_process';
const root=path.join(import.meta.dirname,'source/BASOUL-OS');
const original=fs.readFileSync(path.join(root,'scripts/test-project-files-rls.mjs'),'utf8');
const extra=String.raw`
  sql(read('supabase/migrations/20260824004500_architecture_scenes.sql'));
  sql("begin;set local role authenticated;select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000101',true);insert into public.architecture_scenes(organization_id,project_id,user_id,scene) values('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000201',auth.uid(),'{\"nodes\":{\"x\":{\"parentId\":\"x\"}},\"rootNodeIds\":[\"missing\"]}');commit;");
  console.log('CONFIRMED OS-SCENE-001: malformed graph persisted under authenticated role and actual RLS');
  const {spawn}=await import('node:child_process');
  const authSql="begin;set local role authenticated;select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000101',true);";
  function concurrent(query){return new Promise((resolve,reject)=>{const p=spawn('docker',['exec','-i',name,'psql','-X','-h','127.0.0.1','-U','postgres','-d','basoul_rls_security','-v','ON_ERROR_STOP=1'],{stdio:['pipe','pipe','pipe']});let out='',err='';p.stdout.on('data',x=>out+=x);p.stderr.on('data',x=>err+=x);p.on('close',code=>code===0?resolve(out):reject(Error(err)));p.stdin.end(query);});}
  const a=concurrent(authSql+"update public.architecture_scenes set scene='{\"nodes\":{},\"rootNodeIds\":[],\"editor\":\"A\"}' where project_id='00000000-0000-0000-0000-000000000201';select pg_sleep(1);commit;");
  await new Promise(r=>setTimeout(r,200));
  const b=concurrent(authSql+"update public.architecture_scenes set scene='{\"nodes\":{},\"rootNodeIds\":[],\"editor\":\"B\"}' where project_id='00000000-0000-0000-0000-000000000201';commit;");
  const outcomes=await Promise.all([a,b]);assert.ok(outcomes.every(x=>x.includes('UPDATE 1')));console.log(outcomes);
  console.log(sql("select scene from public.architecture_scenes;"));
  console.log('CONFIRMED OS-SCENE-002: two concurrent authenticated edits both commit without version conflict');
`;
const filename=path.join(root,'.audit-scene-postgres.mjs');fs.writeFileSync(filename,original.replace("console.log('PASS: actual PostgreSQL RLS and invitation owner regression; migrations reapplied safely');",extra));
const log=fs.createWriteStream(path.join(import.meta.dirname,'evidence/scene-postgres.log'));const p=spawn(process.execPath,[filename],{cwd:root});p.stdout.pipe(log);p.stderr.pipe(log);const code=await new Promise(r=>p.on('close',r));log.end();console.log({code});process.exitCode=code;
