"""Check shape and supported synchronization variants of the V6 handoff."""
from pathlib import Path
import json
import re
import unittest

ROOT = Path(__file__).resolve().parents[1]


class ContractTest(unittest.TestCase):
    def test_v6(self):
        spec = json.loads((ROOT / "reference/android/v6/openapi.json").read_text())
        operations = {"get", "post", "put", "delete"}
        self.assertEqual(len(spec["paths"]), 84)
        self.assertEqual(sum(len(set(items) & operations) for items in spec["paths"].values()), 110)
        for path, items in spec["paths"].items():
            for method in set(items) & operations:
                operation = items[method]
                params = items.get("parameters", []) + operation.get("parameters", [])
                by_name = {p["name"] for p in params if p.get("in") == "path" and p.get("required")}
                self.assertEqual(set(re.findall(r"{([^}]+)}", path)), by_name, (method, path))
                self.assertIn("responses", operation)

        schemas = spec["components"]["schemas"]
        for schema in ("SyncChange", "SyncMutation"):
            values = {item["properties"]["entity"].get("const") for item in schemas[schema]["oneOf"]}
            self.assertTrue({"workoutSet", "nutritionEntry"} <= values)
            self.assertEqual("eventResult" in values, schema == "SyncChange")
        self.assertIn("503", spec["paths"]["/ready"]["get"]["responses"])


if __name__ == "__main__":
    unittest.main()
