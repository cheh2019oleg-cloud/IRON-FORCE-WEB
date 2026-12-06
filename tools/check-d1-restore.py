"""Restore a private IRON FORCE D1 SQL export in memory and verify its integrity."""
import argparse
import sqlite3
from pathlib import Path


def check_restore(export: Path, require_google: bool) -> None:
    required = {"users", "account_settings", "workouts", "rooms", "room_coach_consents", "sync_records"}
    if require_google:
        required.update(("google_identities", "google_challenges"))
    with sqlite3.connect(":memory:") as db:
        db.executescript(export.read_text(encoding="utf-8"))
        tables = {name for (name,) in db.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        missing = sorted(required - tables)
        if missing:
            raise RuntimeError("Missing tables: " + ", ".join(missing))
        if db.execute("PRAGMA integrity_check").fetchall() != [("ok",)]:
            raise RuntimeError("Integrity check failed")
        if db.execute("PRAGMA foreign_key_check").fetchone() is not None:
            raise RuntimeError("Foreign key check failed")
        print("D1 export restored in memory. Integrity and foreign key checks passed.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("export", type=Path, help="Trusted Wrangler D1 SQL export")
    parser.add_argument("--require-google", action="store_true", help="Require the Google Sign-In tables")
    args = parser.parse_args()
    try:
        check_restore(args.export, args.require_google)
    except sqlite3.Error as error:
        # SQLite parser errors can quote data from the export.
        parser.exit(1, f"D1 restore failed ({getattr(error, 'sqlite_errorname', 'SQL error')}).\n")
    except RuntimeError as error:
        parser.exit(1, f"D1 restore check failed. {error}\n")
