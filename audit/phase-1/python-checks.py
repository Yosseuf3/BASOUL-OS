import json, subprocess, sys
from pathlib import Path
out=Path('/out/evidence'); source=Path('/source/tools/cad-ingestion')
def run(name,args):
    with (out/(name+'.log')).open('w') as log:
        p=subprocess.run(args,stdout=log,stderr=subprocess.STDOUT)
    print(name,p.returncode,flush=True)
    if p.returncode: raise SystemExit(p.returncode)
run('python-create-venv',[sys.executable,'-m','venv','/tmp/auditor'])
pip='/tmp/auditor/bin/pip'
run('python-tools-install',[pip,'install','pip-tools==7.5.2','pip-audit==2.9.0','httpx==0.28.1'])
run('python-compile',[ '/tmp/auditor/bin/pip-compile','--generate-hashes','--output-file',str(source/'requirements.lock'),str(source/'requirements.txt')])
run('python-clean-venv',[sys.executable,'-m','venv','/tmp/clean'])
run('python-clean-install',['/tmp/clean/bin/pip','install','--require-hashes','-r',str(source/'requirements.lock')])
run('python-consistency',['/tmp/clean/bin/pip','check'])
with (out/'python-after-audit.json').open('w') as log:
    p=subprocess.run(['/tmp/auditor/bin/pip-audit','-r',str(source/'requirements.lock'),'--no-deps','--disable-pip','-f','json'],stdout=log,stderr=subprocess.PIPE,text=True)
(out/'python-after-audit.stderr').write_text(p.stderr)
(out/'python-after-audit-result.json').write_text(json.dumps({'exitCode':p.returncode}))
run('python-test-tools',['/tmp/clean/bin/pip','install','httpx==0.28.1'])
run('python-regression',['/tmp/clean/bin/python','-m','unittest','discover','-s',str(source),'-p','test_security.py','-v'])
