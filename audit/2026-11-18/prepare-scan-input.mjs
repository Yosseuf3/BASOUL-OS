import fs from 'node:fs';import path from 'node:path';
const base=import.meta.dirname,inv=JSON.parse(fs.readFileSync(path.join(base,'REPOSITORY_INVENTORY.json'),'utf8'));
for(const r of inv.repositories){const repo=r.repository.split('/')[1],root=path.join(base,repo==='BASOUL-AI'?'snapshots':'source',repo);const ledger=JSON.parse(fs.readFileSync(path.join(base,'evidence',repo,'file-review-ledger.json'),'utf8'));for(const f of ledger.filter(x=>x.status==='AUTOMATED_TEXT_REVIEW')){const to=path.join(base,'scan-input',repo,f.path);fs.mkdirSync(path.dirname(to),{recursive:true});fs.copyFileSync(path.join(root,f.path),to);}}
console.log('Prepared canonical tracked text files only.');
