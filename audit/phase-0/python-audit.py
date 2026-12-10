import json, os, subprocess, sys, time
from pathlib import Path
out=Path('/out');start=time.time()
def run(name,args,env=None):
    with (out/(name+'.stdout')).open('w') as a,(out/(name+'.stderr')).open('w') as b:
        p=subprocess.run(args,stdout=a,stderr=b,env=env)
    return {'command':args,'exitCode':p.returncode}
steps=[]
steps.append(run('python-venv',[sys.executable,'-m','venv','/tmp/auditor']))
steps.append(run('python-auditor-install',['/tmp/auditor/bin/pip','install','--disable-pip-version-check','pip-audit==2.9.0']))
if steps[-1]['exitCode']:
    (out/'python-audit-result.json').write_text(json.dumps({'status':'BLOCKED','steps':steps}));sys.exit(0)
steps.append(run('python-auditor-version',['/tmp/auditor/bin/pip-audit','--version']))
steps.append(run('python-auditor-tool-lock',['/tmp/auditor/bin/pip','freeze','--all']))
steps.append(run('python-resolve',['/tmp/auditor/bin/pip','install','--dry-run','--ignore-installed','--report','/out/python-resolution.json','-r','/source/tools/cad-ingestion/requirements.txt']))
if steps[-1]['exitCode']==0:
    resolution=json.loads((out/'python-resolution.json').read_text());pins=sorted(x['metadata']['name']+'=='+x['metadata']['version'] for x in resolution['install']);(out/'python-resolved-lock.txt').write_text('\n'.join(pins)+'\n')
    steps.append(run('python-audit',['/tmp/auditor/bin/pip-audit','--requirement','/out/python-resolved-lock.txt','--no-deps','--disable-pip','--format','json','--progress-spinner','off']))
else:steps.append({'exitCode':None,'status':'RESOLUTION_BLOCKED'})
(out/'python-audit-result.json').write_text(json.dumps({'status':'COMPLETED' if steps[-1].get('exitCode') in [0,1] else 'BLOCKED','steps':steps,'durationSeconds':round(time.time()-start,2),'scope':'All resolved direct/transitive requirements for pinned source requirements; resolved lock and download hashes retained','productionAccess':False},indent=2))
