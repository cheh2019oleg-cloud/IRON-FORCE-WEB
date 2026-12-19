"""Replay the full migration chain on disposable SQLite databases.

Chain: reference/android/v2/migrations (0001-0022 base) ->
database/reconstructed-migrations -> database/next/0023,0025..0034.
0024_junior.sql is skipped: production never applied it (the junior base
tables were missing there) and self-contained 0033_iron_junior.sql recreates
them, so applying both would collide. The replayed structure must match a
clean database built from database/schema.sql + 0023_google_identity.sql
(the pair the Miniflare test harnesses load), column order aside: ALTERs in
the chain append columns, while schema.sql declares them inline.
"""
from pathlib import Path
import sqlite3
import unittest

ROOT = Path(__file__).resolve().parents[1]
V2 = ROOT / "reference/android/v2/migrations"
RECOVERED = ROOT / "database/reconstructed-migrations"
NEXT = ROOT / "database/next"
SKIP_NEXT = {"0024_junior.sql"}


def apply(db, files):
    for path in sorted(files):
        db.executescript("BEGIN;\n" + path.read_text(encoding="utf-8") + "\nCOMMIT;")


def next_files():
    return [p for p in sorted(NEXT.glob("*.sql")) if p.name not in SKIP_NEXT]


def structure(db):
    tables = {}
    for (name,) in db.execute(
        "SELECT name FROM sqlite_master WHERE type='table' "
        "AND name NOT LIKE 'sqlite_%' AND name != 'd1_migrations' ORDER BY name"
    ):
        tables[name] = frozenset(
            (r[1], (r[2] or "").upper(), r[3], r[5])
            for r in db.execute(f"PRAGMA table_info({name})").fetchall()
        )
    indexes = {}
    for (name,) in db.execute(
        "SELECT name FROM sqlite_master WHERE type='index' AND name NOT LIKE 'sqlite_%' ORDER BY name"
    ):
        tbl = db.execute(
            "SELECT tbl_name FROM sqlite_master WHERE type='index' AND name=?", (name,)
        ).fetchone()[0]
        cols = tuple(r[2] for r in db.execute(f"PRAGMA index_info({name})"))
        indexes[name] = (tbl, cols)
    triggers = {
        r[0]: "".join(r[1].split())
        for r in db.execute("SELECT name,sql FROM sqlite_master WHERE type='trigger'")
    }
    return tables, indexes, triggers


class MigrationTest(unittest.TestCase):
    def test_clean_schema_builds(self):
        clean = sqlite3.connect(":memory:")
        clean.execute("PRAGMA foreign_keys=ON")
        clean.executescript((ROOT / "database/schema.sql").read_text(encoding="utf-8"))
        apply(clean, [NEXT / "0023_google_identity.sql"])
        self.assertEqual(clean.execute("PRAGMA integrity_check").fetchone(), ("ok",))
        self.assertEqual(clean.execute("PRAGMA foreign_key_check").fetchall(), [])

    def test_upgrade_chain_matches_clean_schema(self):
        upgraded = sqlite3.connect(":memory:")
        expected = sqlite3.connect(":memory:")
        for db in (upgraded, expected):
            db.execute("PRAGMA foreign_keys=ON")
        apply(upgraded, V2.glob("*.sql"))
        upgraded.execute("INSERT INTO users VALUES ('owner','owner@example.invalid','Owner','hash','salt','coach')")
        upgraded.execute("INSERT INTO users VALUES ('athlete','athlete@example.invalid','Athlete','hash','salt','athlete')")
        upgraded.execute("INSERT INTO rooms(id,owner_id,title,description,invite) VALUES ('room','owner','Room','Description','invite')")
        upgraded.execute("INSERT INTO room_members VALUES ('room','athlete')")
        upgraded.execute("INSERT INTO workouts(id,user_id,title,minutes,completed_on,created_at) VALUES ('workout','athlete','Sample',20,'2026-12-06',1)")
        original_sync = upgraded.execute("SELECT * FROM sync_records ORDER BY seq").fetchall()
        upgraded.commit()
        apply(upgraded, RECOVERED.glob("*.sql"))
        apply(upgraded, next_files())

        expected.executescript((ROOT / "database/schema.sql").read_text(encoding="utf-8"))
        apply(expected, [NEXT / "0023_google_identity.sql"])

        self.assertEqual(structure(upgraded), structure(expected))
        self.assertEqual(upgraded.execute("SELECT id,admission_paused FROM rooms").fetchall(), [("room", 0)])
        self.assertEqual(upgraded.execute("SELECT * FROM room_members").fetchall(), [("room", "athlete")])
        self.assertEqual(upgraded.execute("SELECT * FROM sync_records ORDER BY seq").fetchall(), original_sync)
        self.assertEqual(upgraded.execute("PRAGMA foreign_key_check").fetchall(), [])
        self.assertEqual(upgraded.execute("PRAGMA integrity_check").fetchone(), ("ok",))

        cols = [r[1] for r in upgraded.execute("PRAGMA table_info(workout_sets)")]
        extra = ",0" if "duration_sec" in cols else ""
        upgraded.execute(f"INSERT INTO workout_sets VALUES ('set','workout','squat',10,0,2{extra})")
        self.assertIsNotNone(upgraded.execute("SELECT data FROM sync_records WHERE entity='workoutSet' AND record_id='workout:set'").fetchone()[0])
        upgraded.execute("DELETE FROM workouts WHERE id='workout'")
        self.assertEqual(upgraded.execute("SELECT data FROM sync_records WHERE entity='workoutSet' AND record_id='workout:set'").fetchone(), (None,))

        upgraded.execute("DELETE FROM users WHERE id='athlete'")
        self.assertEqual(upgraded.execute("SELECT * FROM room_members").fetchall(), [])


if __name__ == "__main__":
    unittest.main()
