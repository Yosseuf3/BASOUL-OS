import fs from'node:fs';import path from'node:path';import crypto from'node:crypto';import{spawn}from'node:child_process';
const base=import.meta.dirname,ev=path.join(base,'evidence'),{worktree}=JSON.parse(fs.readFileSync(path.join(ev,'baseline.json'))),bin='E:/Codex/Temp/basoul-p1-tools/node-v22.23.5-win-x64',node=bin+'/node.exe',npm=bin+'/node_modules/npm/bin/npm-cli.js',results=[];
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex'),lock=path.join(worktree,'package-lock.json'),before=hash(lock);
async function run(step,args,cwd=worktree){const f=fs.openSync(path.join(ev,step+'.log'),'w');const p=spawn(node,args,{cwd,env:{...process.env,PATH:bin+';'+process.env.PATH,NEXT_TELEMETRY_DISABLED:'1',NEXT_PUBLIC_SUPABASE_URL:'https://synthetic.invalid',NEXT_PUBLIC_SUPABASE_ANON_KEY:'synthetic-public-test-key',NODE_OPTIONS:'--max-old-space-size=3072'},stdio:['ignore',f,f]});const exitCode=await new Promise(r=>p.on('close',r));fs.closeSync(f);results.push({step,command:[node,...args],exitCode});fs.writeFileSync(path.join(ev,'quality-results.json'),JSON.stringify(results,null,2));console.log(step,exitCode);return exitCode;}
await run('root-second-clean-install',[npm,'ci','--ignore-scripts','--no-audit','--no-fund']);
await run('root-unit-tests',[npm,'run','test']);
await run('root-typecheck',[npm,'run','typecheck']);
await run('root-build',[npm,'run','build']);
await run('root-audit',[npm,'audit','--json']);await run('root-production-audit',[npm,'audit','--json','--omit=dev']);
fs.writeFileSync(path.join(ev,'lock-reproducibility.json'),JSON.stringify({before,after:hash(lock),unchanged:before===hash(lock),cleanInstallRuns:2,firstInstallExit:Number(fs.readFileSync(path.join(ev,'root-clean-install-exit.txt'),'utf8').trim()),secondInstallExit:results[0].exitCode,engine:'Node 22.23.5 / npm 10.9.9'},null,2));
