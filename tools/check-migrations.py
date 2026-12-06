"""Replay the V2 upgrade on disposable SQLite databases."""
from pathlib import Path
import sqlite3
import unittest

ROOT = Path(__file__).resolve().parents[1]
V2 = ROOT / "reference/android/v2/migrations"
RECOVERED = ROOT / "database/reconstructed-migrations"


def apply(db, files):
    for path in sorted(files):
        db.executescript("BEGIN;\n" + path.read_text() + "\nCOMMIT;")


def objects(db):
    return dict(
        ((kind, name), "".join(sql.split()))
        for kind, name, sql in db.execute(
            "SELECT type,name,sql FROM sqlite_schema WHERE sql IS NOT NULL "
            "AND name NOT LIKE 'sqlite_%' AND name != 'd1_migrations'"
        )
    )


class MigrationTest(unittest.TestCase):
    def test_upgrade(self):
        upgraded = sqlite3.connect(":memory:")
        expected = sqlite3.connect(":memory:")
        upgraded.execute("PRAGMA foreign_keys=ON")
        apply(upgraded, V2.glob("*.sql"))
        upgraded.execute("INSERT INTO users VALUES ('owner','owner@example.invalid','Owner','hash','salt','coach')")
        upgraded.execute("INSERT INTO users VALUES ('athlete','athlete@example.invalid','Athlete','hash','salt','athlete')")
        upgraded.execute("INSERT INTO rooms(id,owner_id,title,description,invite) VALUES ('room','owner','Room','Description','invite')")
        upgraded.execute("INSERT INTO room_members VALUES ('room','athlete')")
        upgraded.execute("INSERT INTO workouts(id,user_id,title,minutes,completed_on,created_at) VALUES ('workout','athlete','Sample',20,'2026-12-06',1)")
        original_sync = upgraded.execute("SELECT * FROM sync_records ORDER BY seq").fetchall()
        upgraded.commit()
        apply(upgraded, RECOVERED.glob("*.sql"))
        expected.executescript((ROOT / "database/schema.sql").read_text())

        self.assertEqual(objects(upgraded), objects(expected))
        self.assertEqual(upgraded.execute("SELECT id,admission_paused FROM rooms").fetchall(), [("room", 0)])
        self.assertEqual(upgraded.execute("SELECT * FROM room_members").fetchall(), [("room", "athlete")])
        self.assertEqual(upgraded.execute("SELECT * FROM sync_records ORDER BY seq").fetchall(), original_sync)
        self.assertEqual(upgraded.execute("PRAGMA foreign_key_check").fetchall(), [])
        self.assertEqual(upgraded.execute("PRAGMA integrity_check").fetchone(), ("ok",))

        upgraded.execute("INSERT INTO workout_sets VALUES ('set','workout','squat',10,0,2)")
        self.assertIsNotNone(upgraded.execute("SELECT data FROM sync_records WHERE entity='workoutSet' AND record_id='workout:set'").fetchone()[0])
        upgraded.execute("DELETE FROM workouts WHERE id='workout'")
        self.assertEqual(upgraded.execute("SELECT data FROM sync_records WHERE entity='workoutSet' AND record_id='workout:set'").fetchone(), (None,))


if __name__ == "__main__":
    unittest.main()
