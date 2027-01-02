"""Run all browser tests, or only the named ones: python tests/browser/run.py tools layout"""
import os
import re
import shutil
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

from config import BUILD

HERE = Path(__file__).resolve().parent
OUT = HERE / 'out'  # screenshots and downloads land here, emptied at every run
# Slowest first, so that no long test is left to run on its own at the end.
TESTS = ['persist', 'area', 'tools', 'phone_ui', 'gradient', 'basics', 'tour', 'breeding', 'ground', 'limits', 'layout', 'fill', 'themes', 'groups', 'sorting', 'language', 'brush', 'gradient_edges']
# Each test has its own browser and its own output file names, so they can run side by side. Only half
# the cores: on a busy machine taps get lost and sizes are read while a sheet still slides in.
JOBS = max(1, (os.cpu_count() or 1) // 2)
# The scripts report failures in their output, not only through the exit code.
PROBLEM = re.compile(r'^FAIL|fails:? \[[^\]]|fails: [1-9]|errors:? \[[^\]]', re.M)

if not BUILD.exists():
    sys.exit('No test build found. Run `npm run build:test` first.')
shutil.rmtree(OUT, ignore_errors=True)
OUT.mkdir(exist_ok=True)
failed = []


def start(name):
    return subprocess.run([sys.executable, str(HERE / f'{name}.py')], cwd=OUT, capture_output=True, text=True,
                          env={**os.environ, 'PYTHONUTF8': '1'}, encoding='utf-8', timeout=600)


with ThreadPoolExecutor(JOBS) as pool:
    runs = {pool.submit(start, name): name for name in sys.argv[1:] or TESTS}
    for done in as_completed(runs):
        name, run = runs[done], done.result()
        output = run.stdout + run.stderr
        ok = run.returncode == 0 and not PROBLEM.search(output)
        print(f"{'ok  ' if ok else 'FAIL'} {name}", flush=True)
        if not ok:
            failed.append(name)
            print('\n'.join(output.splitlines()[-25:]))
print(f'{len(failed)} failed' if failed else 'all browser tests passed')
sys.exit(1 if failed else 0)
