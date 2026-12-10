import fs from 'node:fs';
import path from 'node:path';
import {spawn} from 'node:child_process';
const repo=process.argv[2];
const root=path.resolve(import.meta.dirname,repo==='BASOUL-AI'?'snapshots':'source',repo);
const out=path.resolve(import.meta.dirname,'evidence',repo);fs.mkdirSync(out,{recursive:true});
const pkg=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'));
const env={...process.env,NEXT_TELEMETRY_DISABLED:'1',CI:'1'};
for(const key of Object.keys(env)) if(/SUPABASE|OPENAI|API_KEY|SERVICE_ROLE|DATABASE_URL|CAD_GATEWAY|VERCEL_TOKEN|EXPO_TOKEN|RESEND|R1_/.test(key)) delete env[key];
const steps=process.argv.slice(3);
for(const step of steps){
 const start=new Date().toISOString();const label=step.replaceAll(':','-');const logPath=path.join(out,label+'.log');if(fs.existsSync(logPath))fs.renameSync(logPath,logPath+'.previous-'+Date.now());const log=fs.createWriteStream(logPath);
 let args=step==='install'||step==='mobile-install'?['ci','--ignore-scripts','--no-audit','--no-fund']:step==='audit'?['audit','--json','--ignore-scripts']:step==='mobile-audit'?['audit','--json','--ignore-scripts','--workspaces=false']:step==='mobile-typecheck'?['run','typecheck']:step==='unit'?null: ['run',step];
 let child;
 if(step==='unit')child=spawn(process.execPath,['--experimental-test-coverage','--test','tests/*.test.mjs'],{cwd:root,env});
 else if(step==='build-synthetic')child=spawn(process.execPath,['node_modules/next/dist/bin/next','build','--webpack'],{cwd:root,env:{...env,NODE_ENV:'production',NEXT_PUBLIC_SUPABASE_URL:'https://example.invalid',NEXT_PUBLIC_SUPABASE_ANON_KEY:'synthetic-audit-placeholder'}});
 else child=spawn('cmd.exe',['/d','/s','/c','npm.cmd '+args.join(' ')],{cwd:step.startsWith('mobile-')?path.join(root,'mobile'):root,env});
 child.stdout.pipe(log);child.stderr.pipe(log);
 const timeout=setTimeout(()=>{child.kill();},480000);
 const result=await new Promise(resolve=>{child.on('error',e=>resolve({error:e.message}));child.on('close',(code,signal)=>resolve({code,signal}));});
 clearTimeout(timeout);log.end();
 fs.writeFileSync(path.join(out,label+'-result.json'),JSON.stringify({repo,step,cwd:root,start,end:new Date().toISOString(),node:process.version,sanitizedEnvironment:true,...result},null,2));
 console.log(JSON.stringify({repo,step,...result}));
}
