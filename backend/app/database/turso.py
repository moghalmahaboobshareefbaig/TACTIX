"""Turso DB (libSQL / SQLite) persistence layer with local SQLite fallback."""

from __future__ import annotations

import json
import logging
import threading
from pathlib import Path
from typing import Any, Dict, List, Optional

import libsql

from app.config import get_settings

logger = logging.getLogger(__name__)

SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS formations (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    name TEXT NOT NULL,
    formation_type TEXT NOT NULL,
    description TEXT NOT NULL,
    players_json TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS simulations (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    scenario_id TEXT NOT NULL,
    scenario_title TEXT NOT NULL,
    formation TEXT NOT NULL,
    tactical_mode TEXT NOT NULL,
    tactical_score INTEGER NOT NULL,
    metrics_json TEXT NOT NULL,
    strengths_json TEXT NOT NULL,
    weaknesses_json TEXT NOT NULL,
    recommendations_json TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS coach_conversations (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    scenario_id TEXT NOT NULL,
    formation TEXT NOT NULL,
    question TEXT NOT NULL,
    source TEXT NOT NULL,
    answer TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS learning_progress (
    user_id TEXT PRIMARY KEY,
    completed_scenarios_json TEXT NOT NULL,
    attempts INTEGER NOT NULL,
    average_score REAL NOT NULL,
    improvement_history_json TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_formations_user_id ON formations(user_id);
CREATE INDEX IF NOT EXISTS idx_simulations_user_created ON simulations(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_coach_user_created ON coach_conversations(user_id, created_at DESC);
"""


class TursoDatabaseManager:
    """Manages Turso Cloud embedded replica / remote connection or local libSQL SQLite file."""

    def __init__(self) -> None:
        self._conn: Optional[Any] = None
        self._lock = threading.RLock()
        self.mode: str = "sqlite"
        self._db_target: str = ":memory:"
        self._test_mode: bool = False

    def _ensure_connected(self) -> Any:
        if self._conn is None:
            self.connect_sync()
        return self._conn

    def connect_sync(self, db_path_override: Optional[str] = None) -> None:
        settings = get_settings()
        local_path = db_path_override or settings.turso_local_db_path
        replica_path = settings.turso_replica_db_path

        turso_url = settings.turso_database_url.strip()
        turso_token = settings.turso_auth_token.strip()

        with self._lock:
            if turso_url and db_path_override != ":memory:":
                Path(replica_path).parent.mkdir(parents=True, exist_ok=True)
                try:
                    conn = libsql.connect(replica_path, sync_url=turso_url, auth_token=turso_token)
                    conn.sync()
                    self._conn = conn
                    self.mode = "turso"
                    self._db_target = turso_url
                    logger.info("Connected to Turso DB (%s) with local replica '%s'.", turso_url, replica_path)
                except Exception as exc:
                    logger.warning("Turso sync unavailable (%s); falling back to local libSQL '%s'.", exc, local_path)
                    if local_path != ":memory:":
                        Path(local_path).parent.mkdir(parents=True, exist_ok=True)
                    self._conn = libsql.connect(local_path)
                    self.mode = "sqlite"
                    self._db_target = local_path
            else:
                if local_path != ":memory:":
                    Path(local_path).parent.mkdir(parents=True, exist_ok=True)
                self._conn = libsql.connect(local_path)
                self.mode = "sqlite"
                self._db_target = local_path
                logger.info("Connected to local libSQL database '%s'.", local_path)

            self._init_schema()

    def _init_schema(self) -> None:
        assert self._conn is not None
        for stmt in SCHEMA_SQL.strip().split(";"):
            clean = stmt.strip()
            if clean:
                self._conn.execute(clean)
        self._conn.commit()
        if self.mode == "turso":
            try:
                self._conn.sync()
            except Exception as exc:
                logger.debug("Deferred Turso schema sync: %s", exc)

    async def connect(self) -> None:
        if self._test_mode and self._conn is not None:
            return
        self.connect_sync()

    async def close(self) -> None:
        if self._test_mode:
            return
        with self._lock:
            if self._conn is not None:
                try:
                    self._conn.close()
                except Exception:
                    pass
                self._conn = None

    def reset_for_tests(self) -> None:
        """Reset database to a fresh in-memory libSQL instance for isolated tests."""
        with self._lock:
            self._test_mode = True
            if self._conn is not None:
                try:
                    self._conn.close()
                except Exception:
                    pass
                self._conn = None
            self.connect_sync(db_path_override=":memory:")

    def _execute(self, sql: str, params: tuple = (), commit: bool = False) -> List[Dict[str, Any]]:
        with self._lock:
            conn = self._ensure_connected()
            cur = conn.execute(sql, params)
            rows: List[Dict[str, Any]] = []
            if cur.description:
                cols = [col[0] for col in cur.description]
                for raw in cur.fetchall():
                    rows.append(dict(zip(cols, raw)))
            if commit:
                conn.commit()
                if self.mode == "turso":
                    try:
                        conn.sync()
                    except Exception as exc:
                        logger.warning("Turso sync failed after write: %s", exc)
            return rows

    # --- Users ---
    async def get_user_by_email(self, email: str) -> Optional[Dict[str, Any]]:
        rows = self._execute("SELECT * FROM users WHERE email = ? LIMIT 1", (email,))
        return rows[0] if rows else None

    async def get_user_by_id(self, user_id: str) -> Optional[Dict[str, Any]]:
        rows = self._execute("SELECT * FROM users WHERE id = ? LIMIT 1", (user_id,))
        return rows[0] if rows else None

    async def create_user(self, doc: Dict[str, Any]) -> None:
        self._execute(
            "INSERT INTO users (id, name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (doc["id"], doc["name"], doc["email"], doc["password_hash"], doc["role"], doc["created_at"]),
            commit=True,
        )

    # --- Formations ---
    async def list_formations_for_user(self, user_id: str) -> List[Dict[str, Any]]:
        rows = self._execute(
            "SELECT * FROM formations WHERE user_id = ? ORDER BY created_at DESC LIMIT 50",
            (user_id,),
        )
        for r in rows:
            r["players"] = json.loads(r.pop("players_json"))
        return rows

    async def create_formation(self, doc: Dict[str, Any]) -> None:
        self._execute(
            "INSERT INTO formations (id, user_id, name, formation_type, description, players_json, created_at) "
            "VALUES (?, ?, ?, ?, ?, ?, ?)",
            (
                doc["id"],
                doc["user_id"],
                doc["name"],
                doc["formation_type"],
                doc["description"],
                json.dumps(doc["players"]),
                doc["created_at"],
            ),
            commit=True,
        )

    # --- Simulations ---
    async def save_simulation(self, doc: Dict[str, Any]) -> None:
        self._execute(
            "INSERT INTO simulations "
            "(id, user_id, scenario_id, scenario_title, formation, tactical_mode, tactical_score, "
            "metrics_json, strengths_json, weaknesses_json, recommendations_json, created_at) "
            "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (
                doc["id"],
                doc["user_id"],
                doc["scenario_id"],
                doc["scenario_title"],
                doc["formation"],
                doc["tactical_mode"],
                int(doc["tactical_score"]),
                json.dumps(doc["metrics"]),
                json.dumps(doc["strengths"]),
                json.dumps(doc["weaknesses"]),
                json.dumps(doc["recommendations"]),
                doc["created_at"],
            ),
            commit=True,
        )

    async def list_simulations(self, user_id: str, limit: int = 30) -> List[Dict[str, Any]]:
        rows = self._execute(
            "SELECT * FROM simulations WHERE user_id = ? ORDER BY created_at DESC LIMIT ?",
            (user_id, limit),
        )
        for r in rows:
            r["metrics"] = json.loads(r.pop("metrics_json"))
            r["strengths"] = json.loads(r.pop("strengths_json"))
            r["weaknesses"] = json.loads(r.pop("weaknesses_json"))
            r["recommendations"] = json.loads(r.pop("recommendations_json"))
        return rows

    # --- Coach conversations ---
    async def save_coach_message(self, doc: Dict[str, Any]) -> None:
        self._execute(
            "INSERT INTO coach_conversations (id, user_id, scenario_id, formation, question, source, answer, created_at) "
            "VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (
                doc["id"],
                doc["user_id"],
                doc["scenario_id"],
                doc["formation"],
                doc["question"],
                doc["source"],
                doc["answer"],
                doc["created_at"],
            ),
            commit=True,
        )

    async def list_coach_messages(self, user_id: str, limit: int = 10) -> List[Dict[str, Any]]:
        return self._execute(
            "SELECT * FROM coach_conversations WHERE user_id = ? ORDER BY created_at DESC LIMIT ?",
            (user_id, limit),
        )

    # --- Learning progress ---
    async def get_learning_progress(self, user_id: str) -> Optional[Dict[str, Any]]:
        rows = self._execute("SELECT * FROM learning_progress WHERE user_id = ? LIMIT 1", (user_id,))
        if not rows:
            return None
        r = rows[0]
        return {
            "user_id": r["user_id"],
            "completed_scenarios": json.loads(r["completed_scenarios_json"]),
            "attempts": int(r["attempts"]),
            "average_score": float(r["average_score"]),
            "improvement_history": json.loads(r["improvement_history_json"]),
        }

    async def upsert_learning_progress(self, doc: Dict[str, Any]) -> None:
        self._execute(
            "INSERT INTO learning_progress (user_id, completed_scenarios_json, attempts, average_score, improvement_history_json) "
            "VALUES (?, ?, ?, ?, ?) "
            "ON CONFLICT(user_id) DO UPDATE SET "
            "completed_scenarios_json = excluded.completed_scenarios_json, "
            "attempts = excluded.attempts, "
            "average_score = excluded.average_score, "
            "improvement_history_json = excluded.improvement_history_json",
            (
                doc["user_id"],
                json.dumps(doc["completed_scenarios"]),
                int(doc["attempts"]),
                float(doc["average_score"]),
                json.dumps(doc["improvement_history"]),
            ),
            commit=True,
        )


db_manager = TursoDatabaseManager()
