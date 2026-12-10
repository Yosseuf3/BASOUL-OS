import fs from'node:fs';const p='E:/Codex/Worktrees/basoul-p1/BASOUL-OS/tools/cad-ingestion/test_security.py';let s=fs.readFileSync(p,'utf8').replace('    def test_process_timeout_and_output_budget(self):',`    def test_worker_resource_limits(self):
        import json
        with tempfile.TemporaryDirectory() as directory:
            output=Path(directory)/'output'
            code=f'import resource,json;from pathlib import Path;Path({str(output)!r}).write_text(json.dumps([resource.getrlimit(x)[0] for x in [resource.RLIMIT_AS,resource.RLIMIT_CPU,resource.RLIMIT_FSIZE,resource.RLIMIT_NOFILE,resource.RLIMIT_NPROC]]))'
            run_bounded([sys.executable,'-c',code],output,2)
            self.assertEqual(json.loads(output.read_text()),[1024*1024*1024,30,32*1024*1024,64,32])

    def test_process_timeout_and_output_budget(self):`);fs.writeFileSync(p,s);
