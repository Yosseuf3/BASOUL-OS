import fs from'node:fs';import path from'node:path';import{spawnSync}from'node:child_process';
const base=import.meta.dirname,ev=path.join(base,'evidence'),{worktree}=JSON.parse(fs.readFileSync(path.join(ev,'baseline.json'))),container='basoul-p2-accounting-20261120',steps=[];
function command(args,input){const p=spawnSync('docker',args,{input,encoding:'utf8',timeout:120000,maxBuffer:30*1024*1024});if(p.error)throw p.error;return p;}
function sql(name,db,s){const p=command(['exec','-i',container,'psql','-X','-U','postgres','-d',db,'-v','ON_ERROR_STOP=1'],s);fs.writeFileSync(path.join(ev,name+'.log'),p.stdout+p.stderr);steps.push({step:name,database:db,exitCode:p.status});fs.writeFileSync(path.join(ev,'schema-replay-results.json'),JSON.stringify(steps,null,2));console.log(name,p.status);return p.status===0;}
sql('create-local-databases','postgres','create database canonical_replay; create database historical_replay;');
const migrationFiles=fs.readdirSync(path.join(worktree,'supabase/migrations')).filter(f=>f.endsWith('.sql')).sort();
for(const file of migrationFiles){if(!sql('canonical-'+file,'canonical_replay',fs.readFileSync(path.join(worktree,'supabase/migrations',file),'utf8')))break;}
const historical=path.join(base,'historical-source');
if(!sql('historical-platform-prelude','historical_replay',fs.readFileSync(path.join(historical,'supabase/rehearsal/000_production_baseline_prelude.sql'),'utf8')))process.exit(1);
if(!sql('historical-full-schema','historical_replay',fs.readFileSync(path.join(historical,'docs/baselines/production/accounting-production-schema-2026-08-24.sql'),'utf8')))process.exit(1);
for(const file of migrationFiles.filter(f=>f.slice(0,8)>'20260824')){if(!sql('historical-plus-'+file,'historical_replay',fs.readFileSync(path.join(worktree,'supabase/migrations',file),'utf8')))break;}
