"""Run all browser tests, or only the named ones: python tests/browser/run.py tools layout"""
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

from config import BUILD

HERE = Path(__file__).resolve().parent
OUT = HERE / 'out'  # screenshots and downloads land here, emptied at every run
TESTS = ['basics', 'gradient', 'gradient_edges', 'area', 'tools', 'breeding', 'layout', 'phone_ui', 'persist', 'limits', 'ground', 'fill', 'sorting', 'groups', 'tour', 'themes', 'language']
# The scripts report failures in their output, not only through the exit code.
PROBLEM = re.compile(r'^FAIL|fails:? \[[^\]]|fails: [1-9]|errors:? \[[^\]]', re.M)

if not BUILD.exists():
    sys.exit('No test build found. Run `npm run build:test` first.')
shutil.rmtree(OUT, ignore_errors=True)
OUT.mkdir(exist_ok=True)
failed = []
for name in sys.argv[1:] or TESTS:
    run = subprocess.run([sys.executable, str(HERE / f'{name}.py')], cwd=OUT, capture_output=True, text=True,
                         env={**os.environ, 'PYTHONUTF8': '1'}, encoding='utf-8', timeout=600)
    output = run.stdout + run.stderr
    ok = run.returncode == 0 and not PROBLEM.search(output)
    print(f"{'ok  ' if ok else 'FAIL'} {name}", flush=True)
    if not ok:
        failed.append(name)
        print('\n'.join(output.splitlines()[-25:]))
print(f'{len(failed)} failed' if failed else 'all browser tests passed')
sys.exit(1 if failed else 0)
