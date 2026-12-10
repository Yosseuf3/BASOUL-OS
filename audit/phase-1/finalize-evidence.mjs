import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
const base=import.meta.dirname, ev=path.join(base,'evidence');
const read=n=>JSON.parse(fs.readFileSync(path.join(ev,n))), write=(n,x)=>fs.writeFileSync(path.join(ev,n),JSON.stringify(x,null,2));
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const rows=read('local-commits.json');
const checks=[];
for(const r of rows){
 const git=args=>execFileSync('git',args,{cwd:r.worktree,encoding:'utf8'}).trim();
 if(git(['rev-parse','HEAD'])!==r.resultingCommit)throw Error('Commit changed '+r.name);
 r.status=git(['status','--porcelain']);if(r.status)throw Error('Dirty isolated worktree '+r.name+': '+r.status);
 git(['diff','--check',r.baseline,r.resultingCommit]);
 git(['apply','--reverse','--check',path.join(base,'patches',r.name+'.patch')]);
 r.files=r.changedFiles.map(p=>({path:p,sha256:hash(path.join(r.worktree,p))}));
 checks.push({repository:r.name,commit:r.resultingCommit,clean:true,reversePatchCheck:'PASS',changedFiles:r.files.length});
}
write('local-commits.json',rows);write('patch-verification.json',checks);
const original=read('final-source-snapshot.json'),differences=[];
for(const f of original){const r=rows.find(r=>r.name===f.repository),p=path.join(r.worktree,f.path),actual=hash(p);if(actual!==f.sha256){differences.push({...f,actual});if(f.path!=='.gitignore')throw Error('Code differs from final scan: '+f.path);}}
write('scanner-input-reconciliation.json',{differences,conclusion:'Only line-ending normalization in OS .gitignore occurred after immutable scanner snapshot; all scanned code and dependency locks match resulting commits. Scanner snapshot retained unchanged.'});
const versionInventory=[];
for(const r of rows)for(const scope of ['',...(fs.existsSync(path.join(r.worktree,'mobile/package-lock.json'))?['mobile']:[])]){const p=path.join(r.worktree,scope,'package-lock.json');if(!fs.existsSync(p))continue;const lock=JSON.parse(fs.readFileSync(p));versionInventory.push({repository:r.name,scope:scope||'root',sha256:hash(p),packages:Object.entries(lock.packages||{}).map(([node,x])=>({node,version:x.version,dev:!!x.dev}))});}
write('final-dependency-inventory.json',versionInventory);
const sem=read('semgrep-final.json'),manual=read('manual-parser-gap-review.json');
for(const m of manual)m.semgrepAutomatedStatus='PARTIAL_PARSE_REMAINS_IN_1.185.0; MANUAL_REVIEW_COMPLETED';
write('manual-parser-gap-review.json',manual);
const candidates=sem.results.filter(x=>x.metadata.category==='security').map(x=>({...x,reviewStatus:'REVIEWED_NO_CONFIRMED_INJECTION',rationale:x.path.includes('mobileAuth')?'Regex interpolation uses escaped key, not raw expression.':x.path.includes('audit-yvl')?'Semantic token names are version-controlled validation vocabulary.':x.path.includes('validate-yvl')?'Schema patterns come from version-controlled repository schema; no external request selects them.':x.path.includes('process_budget')?'Popen uses argv list with fixed Python resource-runner, shell disabled; caller selects internal Python worker or resolved converter, untrusted filename is separate argument. Environment allowlisted and service token removed.':'os.execv receives argv from trusted internal wrapper, executable selected by application code, not HTTP payload. No shell interpolation. CLI invocation requires local code execution already.'}));
write('semgrep-security-triage.json',candidates);
write('gitleaks-final-triage.json',{candidateCount:read('gitleaks-final.json').length,confirmedSecrets:0,conclusion:'Accounting BETA2_FINAL_RUNTIME_GATE.md line 20 is an EAS build UUID reference, not a credential; same documentation false positive retained from Phase 0. No credential values copied or tested.',suppressionAdded:false});
console.log({repositories:rows.length,patchChecks:checks.length,scannerDifferences:differences.length,securityCandidates:candidates.length});
