import json, os, subprocess, sys
out='/evidence'
with open(out+'/sast-install.log','w') as log:
    result=subprocess.run([sys.executable,'-m','pip','install','--disable-pip-version-check','--target','/tmp/audit-tools','semgrep==1.143.0','pip-audit==2.9.0','pydantic==2.11.9','opentelemetry-instrumentation-requests==0.58b0'],stdout=log,stderr=subprocess.STDOUT)
if result.returncode:
    json.dump({'status':'BLOCKED','install_exit':result.returncode},open(out+'/sast-result.json','w'));sys.exit(0)
env=dict(os.environ,PYTHONPATH='/tmp/audit-tools',SEMGREP_SEND_METRICS='off',SEMGREP_ENABLE_VERSION_CHECK='0',OTEL_SDK_DISABLED='true',PATH='/tmp/audit-tools/bin:'+os.environ['PATH'])
with open(out+'/scanner-python-packages.json','w') as stdout: subprocess.run([sys.executable,'-m','pip','list','--path','/tmp/audit-tools','--format','json'],stdout=stdout)
cmd=['/tmp/audit-tools/bin/semgrep','scan','--config','/audit/sast-rules.yml','--json','--metrics','off','--disable-version-check','--no-git-ignore','--exclude','*lock*','/audit/scan-input']
with open(out+'/semgrep.json','w') as stdout,open(out+'/semgrep.log','w') as stderr:
    scan=subprocess.run(cmd,env=env,stdout=stdout,stderr=stderr)
with open(out+'/python-dependency-audit.json','w') as stdout,open(out+'/python-dependency-audit.log','w') as stderr:
    audit=subprocess.run(['/tmp/audit-tools/bin/pip-audit','-r','/audit/source/BASOUL-OS/tools/cad-ingestion/requirements.txt','--format','json','--progress-spinner','off'],env=env,stdout=stdout,stderr=stderr)
json.dump({'semgrep_exit':scan.returncode,'python_audit_exit':audit.returncode,'semgrep_version':'1.143.0','pip_audit_version':'2.9.0','rules':'sast-rules.yml','source_mount':'read only','production_access':False},open(out+'/sast-result.json','w'))
