import fs from'node:fs';let p='E:/Codex/Worktrees/basoul-p1/BASOUL-OS/tools/cad-ingestion/process_budget.py',s=fs.readFileSync(p,'utf8').replace('                               start_new_session=True)','                               start_new_session=True,\n                               env={**{key: os.environ[key] for key in ("PATH", "HOME", "LANG", "LC_ALL") if key in os.environ},\n                                    "PYTHONDONTWRITEBYTECODE": "1"})');fs.writeFileSync(p,s);p='E:/Codex/Worktrees/basoul-p1/BASOUL-OS/tools/cad-ingestion/test_security.py';s=fs.readFileSync(p,'utf8').replace("    def test_process_timeout_and_output_budget(self):",`    def test_service_secret_not_in_worker_environment(self):
        with tempfile.TemporaryDirectory() as directory:
            output=Path(directory)/'output'
            run_bounded([sys.executable,'-c',f'import os;from pathlib import Path;Path({str(output)!r}).write_text(str("CAD_GATEWAY_TOKEN" in os.environ))'],output,2)
            self.assertEqual(output.read_text(),'False')

    def test_process_timeout_and_output_budget(self):`);fs.writeFileSync(p,s);
