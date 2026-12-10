import json, urllib.request
from pathlib import Path
rows=[]
for v in ['0.140.0','0.145.0','0.150.0','0.155.0','0.160.0','0.162.0','0.163.0','0.164.0','0.165.0']:
    j=json.load(urllib.request.urlopen('https://pypi.org/pypi/fastapi/'+v+'/json'))
    rows.append({'version':v,'requires_dist':j['info']['requires_dist']})
Path('/out/evidence/fastapi-compatibility.json').write_text(json.dumps(rows,indent=2))
print([(r['version'],[x for x in r['requires_dist'] if x.startswith('starlette')]) for r in rows])
