import json,subprocess,sys,os
from pathlib import Path
out=Path('/out/evidence')
steps=[]
def run(name,args):
    with (out/(name+'.log')).open('w') as log:
        p=subprocess.run(args,stdout=log,stderr=subprocess.STDOUT,env={**os.environ,'PYTHONDONTWRITEBYTECODE':'1'})
    steps.append({'step':name,'command':args,'exitCode':p.returncode})
    (out/'python-final-results.json').write_text(json.dumps(steps,indent=2))
    print(name,p.returncode,flush=True)
    if p.returncode: raise SystemExit(p.returncode)
run('python-final-venv',[sys.executable,'-m','venv','/tmp/final'])
run('python-final-clean-install',['/tmp/final/bin/pip','install','--require-hashes','-r','/source/tools/cad-ingestion/requirements.lock'])
run('python-final-consistency',['/tmp/final/bin/pip','check'])
run('python-final-test-tools',['/tmp/final/bin/pip','install','httpx==0.28.1'])
run('python-final-regression',['/tmp/final/bin/python','-m','unittest','discover','-s','/source/tools/cad-ingestion','-p','test_security.py','-v'])
run('python-final-freeze',['/tmp/final/bin/pip','freeze'])
