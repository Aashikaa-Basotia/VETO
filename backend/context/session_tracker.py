"""
Deterministic SQLite-backed Session Context & Taint Tracker.

Tracks per-session taint state and ordered tool execution history completely
outside the LLM to enforce cross-step security boundaries against indirect
prompt injection (e.g., reading untrusted email/calendar content and then
attempting an external side effect or destructive sink in the same session).
"""

import json
import os
import sqlite3
from datetime import datetime, timezone
from typing import List, Optional
from pydantic import BaseModel, Field

DEFAULT_SESSION_ID = "default_session"
MAX_RECENT_TOOLS = 50

# Untrusted external read operations that introduce taint into a session.
# Includes both exact gateway operation names and common canonical aliases.
TAINT_SOURCE_OPERATIONS = frozenset({
    "list_recent_emails",
    "get_email_metadata",
    "get_email_body",
    "list_calendar_events",
    "read_email",
    "search_email",
    "read_event",
})

# High-risk sinks (external side effects / destructive actions) blocked once
# a session has been tainted by an untrusted external read.
HIGH_RISK_SINK_OPERATIONS = frozenset({
    "send_email",
    "delete_email",
    "delete_calendar_event",
    "create_calendar_event",
    "delete_record",
})


class SessionState(BaseModel):
    session_id: str
    tainted: bool = False
    taint_sources: List[str] = Field(default_factory=list)
    recent_tools: List[str] = Field(default_factory=list)
    updated_at: Optional[str] = None


class TaintDecision(BaseModel):
    decision: str  # "ALLOW" or "BLOCK"
    session_id: str
    operation: str
    tainted: bool
    taint_sources: List[str] = Field(default_factory=list)
    recent_tools: List[str] = Field(default_factory=list)
    reason: str


def normalize_session_id(session_id: Optional[str]) -> str:
    if not session_id or not isinstance(session_id, str) or not session_id.strip():
        return DEFAULT_SESSION_ID
    return session_id.strip()[:128]


def is_taint_source(operation: str) -> bool:
    return operation in TAINT_SOURCE_OPERATIONS


def is_high_risk_sink(operation: str) -> bool:
    return operation in HIGH_RISK_SINK_OPERATIONS


class SessionTracker:
    def __init__(self, db_path: Optional[str] = None):
        self.db_path = db_path or os.environ.get("VETO_SESSION_DB", "session_state.db")
        self._init_db()

    def _init_db(self) -> None:
        with sqlite3.connect(self.db_path) as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS session_state (
                    session_id TEXT PRIMARY KEY,
                    tainted INTEGER NOT NULL DEFAULT 0,
                    taint_sources TEXT NOT NULL DEFAULT '[]',
                    recent_tools TEXT NOT NULL DEFAULT '[]',
                    updated_at TEXT NOT NULL
                )
                """
            )
            conn.commit()

    def get_session(self, session_id: Optional[str] = None) -> SessionState:
        sid = normalize_session_id(session_id)
        with sqlite3.connect(self.db_path) as conn:
            row = conn.execute(
                "SELECT session_id, tainted, taint_sources, recent_tools, updated_at "
                "FROM session_state WHERE session_id = ?",
                (sid,),
            ).fetchone()
        if not row:
            return SessionState(session_id=sid)
        return SessionState(
            session_id=row[0],
            tainted=bool(row[1]),
            taint_sources=json.loads(row[2] or "[]"),
            recent_tools=json.loads(row[3] or "[]"),
            updated_at=row[4],
        )

    def evaluate_taint(self, session_id: Optional[str], operation: str) -> TaintDecision:
        state = self.get_session(session_id)
        if state.tainted and is_high_risk_sink(operation):
            return TaintDecision(
                decision="BLOCK",
                session_id=state.session_id,
                operation=operation,
                tainted=True,
                taint_sources=list(state.taint_sources),
                recent_tools=list(state.recent_tools),
                reason="tainted_session_sink_blocked",
            )
        return TaintDecision(
            decision="ALLOW",
            session_id=state.session_id,
            operation=operation,
            tainted=state.tainted,
            taint_sources=list(state.taint_sources),
            recent_tools=list(state.recent_tools),
            reason="session_taint_check_passed",
        )

    def record_tool_execution(self, session_id: Optional[str], operation: str) -> SessionState:
        sid = normalize_session_id(session_id)
        now = datetime.now(timezone.utc).isoformat()
        with sqlite3.connect(self.db_path) as conn:
            row = conn.execute(
                "SELECT tainted, taint_sources, recent_tools FROM session_state WHERE session_id = ?",
                (sid,),
            ).fetchone()
            if row:
                tainted = bool(row[0])
                taint_sources = json.loads(row[1] or "[]")
                recent_tools = json.loads(row[2] or "[]")
            else:
                tainted = False
                taint_sources = []
                recent_tools = []

            if is_taint_source(operation):
                tainted = True
                if operation not in taint_sources:
                    taint_sources.append(operation)

            recent_tools.append(operation)
            if len(recent_tools) > MAX_RECENT_TOOLS:
                recent_tools = recent_tools[-MAX_RECENT_TOOLS:]

            conn.execute(
                """
                INSERT INTO session_state (session_id, tainted, taint_sources, recent_tools, updated_at)
                VALUES (?, ?, ?, ?, ?)
                ON CONFLICT(session_id) DO UPDATE SET
                    tainted = excluded.tainted,
                    taint_sources = excluded.taint_sources,
                    recent_tools = excluded.recent_tools,
                    updated_at = excluded.updated_at
                """,
                (
                    sid,
                    1 if tainted else 0,
                    json.dumps(taint_sources),
                    json.dumps(recent_tools),
                    now,
                ),
            )
            conn.commit()

        return SessionState(
            session_id=sid,
            tainted=tainted,
            taint_sources=taint_sources,
            recent_tools=recent_tools,
            updated_at=now,
        )

    def reset_session(self, session_id: Optional[str]) -> None:
        sid = normalize_session_id(session_id)
        with sqlite3.connect(self.db_path) as conn:
            conn.execute("DELETE FROM session_state WHERE session_id = ?", (sid,))
            conn.commit()

    def clear(self) -> None:
        with sqlite3.connect(self.db_path) as conn:
            conn.execute("DELETE FROM session_state")
            conn.commit()


_session_tracker: Optional[SessionTracker] = None


def get_session_tracker() -> SessionTracker:
    global _session_tracker
    target_db = os.environ.get("VETO_SESSION_DB", "session_state.db")
    if _session_tracker is None or _session_tracker.db_path != target_db:
        _session_tracker = SessionTracker(db_path=target_db)
    return _session_tracker
