import asyncio
import os
import sys
import tempfile
import time
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient
from server import app, IntakeBoundary, MAX_REQUEST_BYTES
from process_budget import run_bounded

ID = '00000000-0000-0000-0000-000000000001'


class GatewaySecurity(unittest.TestCase):
    def setUp(self):
        self.env = patch.dict(os.environ, {'CAD_GATEWAY_TOKEN': 'synthetic-service-token'})
        self.env.start()
        self.client = TestClient(app)
        self.headers = {'Authorization': 'Bearer synthetic-service-token'}

    def tearDown(self):
        self.env.stop()

    def test_missing_and_invalid_auth_before_receive(self):
        for token in [None, b'Bearer invalid']:
            async def scenario():
                read = False
                converted = False
                async def downstream(*args):
                    nonlocal converted
                    converted = True
                async def receive():
                    nonlocal read
                    read = True
                    raise AssertionError('unauthorized body read')
                sent = []
                async def send(message): sent.append(message)
                headers = [(b'authorization', token)] if token else []
                await IntakeBoundary(downstream)({'type':'http','method':'POST','headers':headers}, receive, send)
                self.assertEqual(sent[0]['status'],401)
                self.assertFalse(read)
                self.assertFalse(converted)
            asyncio.run(scenario())

    def test_unconfigured_auth_fails_closed(self):
        with patch.dict(os.environ, {'CAD_GATEWAY_TOKEN':''}):
            self.assertEqual(self.client.post('/',headers=self.headers).status_code,401)

    def test_real_malformed_multipart(self):
        response = self.client.post('/',headers={**self.headers,'content-type':'multipart/form-data'},content=b'broken')
        self.assertEqual(response.status_code,400)

    def test_chunked_and_deceptive_length_are_bounded(self):
        for declared in [None, b'1']:
            async def scenario():
                count = 0
                called = False
                async def receive():
                    nonlocal count
                    count += 1
                    return {'type':'http.request','body':b'x'*1_000_000,'more_body':True}
                async def downstream(*args):
                    nonlocal called
                    called=True
                sent=[]
                async def send(message): sent.append(message)
                headers=[(b'authorization',b'Bearer synthetic-service-token')]
                if declared: headers.append((b'content-length',declared))
                await IntakeBoundary(downstream)({'type':'http','method':'POST','headers':headers},receive,send)
                self.assertEqual(sent[0]['status'],413)
                self.assertEqual(count,5)
                self.assertFalse(called)
            asyncio.run(scenario())

    def test_invalid_context_and_format(self):
        for fields,name,status in [({'projectId':'bad','organizationId':ID},'a.dxf',400),({'projectId':ID,'organizationId':ID},'a.exe',415)]:
            r=self.client.post('/',headers=self.headers,data=fields,files={'file':(name,b'CAD')})
            self.assertEqual(r.status_code,status)

    def test_conversion_failure_redacts_markers(self):
        with patch('server.run_bounded',side_effect=RuntimeError('SECRET_MARKER /private/customer.dwg')):
            r=self.client.post('/',headers=self.headers,data={'projectId':ID,'organizationId':ID},files={'file':('a.dxf',b'CAD')})
        self.assertEqual(r.status_code,422)
        self.assertNotIn('SECRET_MARKER',r.text)
        self.assertNotIn('/private',r.text)

    def test_valid_synthetic_dxf_conversion(self):
        import ezdxf
        with tempfile.TemporaryDirectory() as directory:
            file=Path(directory)/'synthetic.dxf'
            doc=ezdxf.new()
            doc.modelspace().add_line((0,0),(1,1))
            doc.saveas(file)
            r=self.client.post('/',headers=self.headers,data={'projectId':ID,'organizationId':ID},files={'file':('a.dxf',file.read_bytes())})
        self.assertEqual(r.status_code,200,r.text)
        self.assertEqual(r.json()['data']['schema'],'basoul.cad.v1')
        self.assertEqual(r.json()['data']['entities'][0]['type'],'LINE')

    def test_service_secret_not_in_worker_environment(self):
        with tempfile.TemporaryDirectory() as directory:
            output=Path(directory)/'output'
            run_bounded([sys.executable,'-c',f'import os;from pathlib import Path;Path({str(output)!r}).write_text(str("CAD_GATEWAY_TOKEN" in os.environ))'],output,2)
            self.assertEqual(output.read_text(),'False')

    def test_worker_resource_limits(self):
        import json
        with tempfile.TemporaryDirectory() as directory:
            output=Path(directory)/'output'
            code=f'import resource,json;from pathlib import Path;Path({str(output)!r}).write_text(json.dumps([resource.getrlimit(x)[0] for x in [resource.RLIMIT_AS,resource.RLIMIT_CPU,resource.RLIMIT_FSIZE,resource.RLIMIT_NOFILE,resource.RLIMIT_NPROC]]))'
            run_bounded([sys.executable,'-c',code],output,2)
            self.assertEqual(json.loads(output.read_text()),[1024*1024*1024,30,32*1024*1024,64,32])

    def test_process_timeout_and_output_budget(self):
        with tempfile.TemporaryDirectory() as directory:
            output=Path(directory)/'output'
            start=time.monotonic()
            with self.assertRaises(TimeoutError):
                run_bounded([sys.executable,'-c','import time;time.sleep(10)'],output,0.15)
            self.assertLess(time.monotonic()-start,2)
            with self.assertRaises(ValueError):
                run_bounded([sys.executable,'-c',f'from pathlib import Path;Path({str(output)!r}).write_bytes(b"x"*4096)'],output,2,1024)

if __name__ == '__main__': unittest.main()
