"""Where the browser tests find the app: the build from `npm run build:test`."""
from pathlib import Path

BUILD = Path(__file__).resolve().parents[2] / 'dist-test' / 'index.html'
APP = BUILD.as_uri()
