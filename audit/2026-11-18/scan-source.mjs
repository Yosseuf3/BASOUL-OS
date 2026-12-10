import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';
import ts from '../../node_modules/typescript/lib/typescript.js';
const base=import.meta.dirname;const evidence=path.join(base,'evidence');
const repos=['BASOUL-OS','BASOUL-Accounting','BASOUL-AI','BASOUL-Design-System','yosseuf-hq','YOSSEUF-R2-Research-Lab'];
const inventory=[];const candidates=[];const functions=[];const sqlObjects=[];
const rules=[['private-key',/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g],['github-token',/gh[pousr]_[A-Za-z0-9]{30,}/g],['openai-key',/sk-(?:proj-)?[A-Za-z0-9_-]{32,}/g],['aws-access-id',/AKIA[A-Z0-9]{16}/g],['jwt-literal',/eyJ[A-Za-z0-9_-]{12,}\.eyJ[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{16,}/g]];
for(const repo of repos){
 const tree=JSON.parse(fs.readFileSync(path.join(evidence,repo,'canonical-tree.json'),'utf8'));
 const branch=JSON.parse(fs.readFileSync(path.join(evidence,repo,'canonical-branch.json'),'utf8'));
 const root=path.join(base,repo==='BASOUL-AI'?'snapshots':'source',repo);let read=0,source=0,missing=0,binary=0;
 const ledger=[];
 for(const entry of tree.tree.filter(x=>x.type==='blob')){
  const filename=path.join(root,entry.path);const record={path:entry.path,canonicalBlob:entry.sha,size:entry.size,manualReview:false};
  if(!fs.existsSync(filename)){record.status='MISSING';missing++;ledger.push(record);continue;}
  const bytes=fs.readFileSync(filename);record.sha256=crypto.createHash('sha256').update(bytes).digest('hex');
  const text=bytes.toString('utf8');const normalized=text.replace(/\r\n/g,'\n');
  const normalizedBytes=Buffer.from(bytes.toString('latin1').replace(/\r\n/g,'\n'),'latin1');const gitHash=crypto.createHash('sha1').update('blob '+normalizedBytes.length+'\0').update(normalizedBytes).digest('hex');const rawHash=crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');record.matchesCanonicalLf=gitHash===entry.sha||rawHash===entry.sha;
  if(bytes.includes(0)||/\.(png|jpe?g|webp|gif|ico|woff2?|ttf|pdf|zip|aab|apk|mp4)$/i.test(entry.path)){record.status='BINARY_INVENTORIED';binary++;ledger.push(record);continue;}
  read++;record.status='AUTOMATED_TEXT_REVIEW';record.lines=text.split('\n').length;
  if(/\.(tsx?|jsx?|mjs|cjs|sql|py|ya?ml|json|toml|css)$/i.test(entry.path))source++;
  for(const [rule,regex] of rules){regex.lastIndex=0;for(const match of text.matchAll(regex)){candidates.push({repo,path:entry.path,line:text.slice(0,match.index).split('\n').length,rule,value:'REDACTED',status:'POTENTIAL'});}}
  if(/\.(tsx?|jsx?|mjs|cjs)$/.test(entry.path)&&!entry.path.includes('lock')){
   const ast=ts.createSourceFile(entry.path,text,ts.ScriptTarget.Latest,true,entry.path.endsWith('tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS);
   function visit(node){if(ts.isFunctionLike(node)&&node.body){let complexity=1;function count(n){if(n!==node&&ts.isFunctionLike(n))return;if([ts.SyntaxKind.IfStatement,ts.SyntaxKind.ForStatement,ts.SyntaxKind.ForInStatement,ts.SyntaxKind.ForOfStatement,ts.SyntaxKind.WhileStatement,ts.SyntaxKind.DoStatement,ts.SyntaxKind.CaseClause,ts.SyntaxKind.CatchClause,ts.SyntaxKind.ConditionalExpression].includes(n.kind))complexity++;if(ts.isBinaryExpression(n)&&[ts.SyntaxKind.AmpersandAmpersandToken,ts.SyntaxKind.BarBarToken,ts.SyntaxKind.QuestionQuestionToken].includes(n.operatorToken.kind))complexity++;ts.forEachChild(n,count);}count(node);functions.push({repo,path:entry.path,line:ast.getLineAndCharacterOfPosition(node.getStart(ast)).line+1,end:ast.getLineAndCharacterOfPosition(node.end).line+1,name:node.name?.getText(ast)??'(anonymous)',complexity});}ts.forEachChild(node,visit);}visit(ast);
  }
  if(entry.path.endsWith('.sql'))for(const match of text.matchAll(/(?:create\s+(?:or\s+replace\s+)?(?:function|view|policy)|alter\s+policy|grant\s+|revoke\s+|(?:enable|force)\s+row\s+level\s+security)[^;]*/gi))sqlObjects.push({repo,path:entry.path,line:text.slice(0,match.index).split('\n').length,kind:match[0].slice(0,140),securityDefiner:/security\s+definer/i.test(match[0]),searchPath:/search_path/i.test(match[0])});
  ledger.push(record);
 }
 fs.writeFileSync(path.join(evidence,repo,'file-review-ledger.json'),JSON.stringify(ledger,null,2));
 inventory.push({repository:'Yosseuf3/'+repo,commit:branch.commit.sha,branch:'main',treeTruncated:tree.truncated,trackedFiles:ledger.length,textFilesAutomatedReviewed:read,codeConfigTextFiles:source,binaryFilesInventoried:binary,missing,manualReview:'targeted files only; see SOURCE_CODE_AUDIT.md',canonicalContentMismatches:ledger.filter(x=>x.matchesCanonicalLf===false).map(x=>x.path)});
}
functions.sort((a,b)=>b.complexity-a.complexity);
fs.writeFileSync(path.join(base,'REPOSITORY_INVENTORY.json'),JSON.stringify({status:'PARTIAL',scope:'canonical main snapshots',repositories:inventory},null,2));
fs.writeFileSync(path.join(evidence,'complexity.json'),JSON.stringify({method:'TypeScript AST function decisions + boolean/nullish operators; nested functions counted independently',functions},null,2));
fs.writeFileSync(path.join(evidence,'secret-candidates.json'),JSON.stringify(candidates,null,2));
fs.writeFileSync(path.join(evidence,'sql-object-index.json'),JSON.stringify(sqlObjects,null,2));
console.log(JSON.stringify({inventory,secretCandidates:candidates,complexityTop:functions.slice(0,12),sqlObjects:sqlObjects.length},null,2));
