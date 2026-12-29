import sys
from pathlib import Path
import pytest

ROOT_DIR = Path(__file__).resolve().parent
BACKEND_DIR = ROOT_DIR / "backend"

if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))


@pytest.fixture(autouse=True)
def _isolate_session_db(tmp_path, monkeypatch):
    """Isolate session taint DB per test so untainted tests don't inherit taint."""
    import context.session_tracker as session_tracker_mod

    monkeypatch.setenv("VETO_SESSION_DB", str(tmp_path / "session_state.db"))
    session_tracker_mod._session_tracker = None
    yield
    session_tracker_mod._session_tracker = None
