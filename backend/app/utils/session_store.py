"""
In-memory session store for uploaded dataframes.
In production, replace with Redis or database-backed storage.
"""
import logging
from datetime import datetime
from typing import Optional
import uuid
import pandas as pd

logger = logging.getLogger(__name__)


class SessionStore:
    """Thread-safe in-memory session store for financial dataframes."""

    def __init__(self):
        self._store: dict = {}

    def store(self, df: pd.DataFrame, mapping: dict, filename: str) -> str:
        """Store a dataframe and return a session ID."""
        session_id = str(uuid.uuid4())
        self._store[session_id] = {
            "df": df,
            "mapping": mapping,
            "filename": filename,
            "created_at": datetime.utcnow().isoformat(),
        }
        logger.info(f"Session created: {session_id} ({filename}, {len(df)} rows)")
        return session_id

    def get(self, session_id: str) -> Optional[dict]:
        """Retrieve session data."""
        return self._store.get(session_id)

    def update(self, session_id: str, df: pd.DataFrame, mapping: dict):
        """Update an existing session."""
        if session_id in self._store:
            self._store[session_id]["df"] = df
            self._store[session_id]["mapping"] = mapping

    def delete(self, session_id: str):
        """Remove a session."""
        self._store.pop(session_id, None)

    def get_df(self, session_id: str) -> Optional[pd.DataFrame]:
        """Get just the dataframe from a session."""
        data = self._store.get(session_id)
        return data["df"] if data else None

    def get_mapping(self, session_id: str) -> dict:
        """Get the column mapping from a session."""
        data = self._store.get(session_id)
        return data["mapping"] if data else {}


# Global singleton
session_store = SessionStore()
