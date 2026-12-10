import json, os, subprocess, sys, time
from pathlib import Path
out=Path('/out/evidence');env=dict(os.environ,SEMGREP_SEND_METRICS='off',SEMGREP_ENABLE_VERSION_CHECK='0',OTEL_SDK_DISABLED='true')
cmd=['semgrep','scan','--config','/rules/javascript','--config','/rules/typescript','--config','/rules/python','--metrics','off','--disable-version-check','--no-git-ignore','--json','--exclude','.git','--exclude','node_modules','--exclude','*lock*','--exclude','.next','--exclude','dist','--jobs','2','/source']
start=time.time()
with open('/tmp/raw.json','w') as stdout,(out/'semgrep-final.stderr').open('w') as stderr:p=subprocess.run(cmd,env=env,stdout=stdout,stderr=stderr)
try:
 raw=json.loads(Path('/tmp/raw.json').read_text());safe={'version':raw.get('version'),'paths':raw.get('paths'),'results':[{'rule':x.get('check_id'),'path':x.get('path'),'start':x.get('start'),'end':x.get('end'),'severity':x.get('extra',{}).get('severity'),'message':x.get('extra',{}).get('message'),'metadata':{k:v for k,v in x.get('extra',{}).get('metadata',{}).items() if k in ['cwe','owasp','category','technology','confidence','likelihood','impact','references']}} for x in raw.get('results',[])],'errors':[{'type':x.get('type'),'level':x.get('level'),'message':x.get('message'),'path':x.get('path')} for x in raw.get('errors',[])]};(out/'semgrep-final.json').write_text(json.dumps(safe,indent=2));status='COMPLETED_WITH_ERRORS' if safe['errors'] else 'COMPLETED'
except Exception as e:status='BLOCKED';safe={'parseError':str(e)}
(out/'semgrep-final-result.json').write_text(json.dumps({'command':cmd,'exitCode':p.returncode,'status':status,'durationSeconds':round(time.time()-start,2),'resultCount':len(safe.get('results',[])),'errorCount':len(safe.get('errors',[])),'sourceReadOnly':True,'network':'none','codeSnippetsOrSecretsInReport':False},indent=2))

