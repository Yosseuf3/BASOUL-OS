import asyncio, importlib.util, json, sys, types
from pathlib import Path
root=Path('/audit/source/BASOUL-OS/tools/cad-ingestion')
fake=types.ModuleType('cad_ingest')
fake.normalize=lambda source: {'schema':'basoul.cad.v1','layers':[],'blocks':[],'entities':[]}
sys.modules['cad_ingest']=fake
spec=importlib.util.spec_from_file_location('audited_gateway',root/'server.py');module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
boundary='auditboundary'
parts=[f'--{boundary}\r\nContent-Disposition: form-data; name="projectId"\r\n\r\n11111111-1111-4111-8111-111111111111\r\n',f'--{boundary}\r\nContent-Disposition: form-data; name="organizationId"\r\n\r\n22222222-2222-4222-8222-222222222222\r\n',f'--{boundary}\r\nContent-Disposition: form-data; name="file"; filename="synthetic.dxf"\r\nContent-Type: application/octet-stream\r\n\r\nsynthetic converter fixture\r\n--{boundary}--\r\n']
body=''.join(parts).encode()
async def request():
    messages=[];consumed=False
    async def receive():
        nonlocal consumed
        if consumed: return {'type':'http.disconnect'}
        consumed=True;return {'type':'http.request','body':body,'more_body':False}
    async def send(message): messages.append(message)
    scope={'type':'http','asgi':{'version':'3.0'},'http_version':'1.1','method':'POST','scheme':'http','path':'/','raw_path':b'/','query_string':b'','root_path':'','headers':[(b'content-type',f'multipart/form-data; boundary={boundary}'.encode()),(b'content-length',str(len(body)).encode())],'client':('127.0.0.1',10000),'server':('local',80)}
    await module.app(scope,receive,send)
    status=next(x['status'] for x in messages if x['type']=='http.response.start');payload=b''.join(x.get('body',b'') for x in messages if x['type']=='http.response.body')
    assert status==200,(status,payload)
    return {'id':'OS-GATEWAY-001','status':status,'authorizationHeader':False,'realASGIRequest':True,'normalizer':'synthetic stub; no CAD conversion claim','response':json.loads(payload),'productionExposure':'NOT TESTED'}
result=asyncio.run(request());Path('/evidence/gateway-reproduction.json').write_text(json.dumps(result,indent=2));print(json.dumps(result))
