import fs from 'node:fs';import path from 'node:path';import {spawn} from 'node:child_process';
const repo=process.argv[2],platform=process.argv[3]??'all';const root=path.join(import.meta.dirname,'source',repo,'mobile');
const args=['--yes','eas-cli@latest','build:list','--platform',platform,'--limit','10','--json','--non-interactive'];
const child=spawn('cmd.exe',['/d','/s','/c','npx.cmd '+args.join(' ')],{cwd:root,env:{...process.env,EAS_NO_VCS:'1'}});let stdout='',stderr='';child.stdout.on('data',x=>stdout+=x);child.stderr.on('data',x=>stderr+=x);
const code=await new Promise(resolve=>child.on('close',resolve));let data;
try{data=JSON.parse(stdout.slice(stdout.indexOf('['))).map(b=>({id:b.id,status:b.status,platform:b.platform,distribution:b.distribution,gitCommitHash:b.gitCommitHash,appVersion:b.appVersion,appBuildVersion:b.appBuildVersion,buildProfile:b.buildProfile,createdAt:b.createdAt,completedAt:b.completedAt,artifactAvailable:Boolean(b.artifacts?.buildUrl),projectId:b.project?.id}));}catch{data={blocked:true,error:stderr.slice(-1200).replace(/(?:sk-|ghp_)[A-Za-z0-9_-]+/g,'REDACTED')};}
const result={repo,platform,command:'eas build:list (read only)',code,data};fs.writeFileSync(path.join(import.meta.dirname,'evidence',repo,'eas-'+platform+'.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
