"""Check shape and supported synchronization variants of the V6 handoff."""
from pathlib import Path
import json
import re
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]


class ContractTest(unittest.TestCase):
    def test_v6(self):
        spec = json.loads((ROOT / "reference/android/v6/openapi.json").read_text())
        operations = {"get", "post", "put", "delete"}
        self.assertEqual(len(spec["paths"]), 98)
        self.assertEqual(sum(len(set(items) & operations) for items in spec["paths"].values()), 129)
        for path, items in spec["paths"].items():
            for method in set(items) & operations:
                operation = items[method]
                params = items.get("parameters", []) + operation.get("parameters", [])
                by_name = {p["name"] for p in params if p.get("in") == "path" and p.get("required")}
                self.assertEqual(set(re.findall(r"{([^}]+)}", path)), by_name, (method, path))
                self.assertIn("responses", operation)
                self.assertNotIn("x-iron-force-schema-status", operation)
                for status, response in operation["responses"].items():
                    if status.startswith("2") and "application/json" in response.get("content", {}):
                        schema = response["content"]["application/json"]["schema"]
                        self.assertNotEqual(schema, {}, (method, path))

        schemas = spec["components"]["schemas"]
        for schema in ("SyncChange", "SyncMutation"):
            values = {item["properties"]["entity"].get("const") for item in schemas[schema]["oneOf"]}
            self.assertTrue({"workoutSet", "nutritionEntry"} <= values)
            self.assertEqual("eventResult" in values, schema == "SyncChange")
        self.assertIn("503", spec["paths"]["/ready"]["get"]["responses"])


def check_samples():
    from jsonschema import Draft202012Validator, FormatChecker

    spec = json.loads((ROOT / "reference/android/v6/openapi.json").read_text())
    samples = json.load(sys.stdin)
    for sample in samples:
        path = sample["path"]
        schema = spec["paths"][path]["get"]["responses"]["200"]["content"]["application/json"]["schema"]
        schema = {"components": spec["components"], **schema}
        Draft202012Validator(schema, format_checker=FormatChecker()).validate(sample["value"])
    print(f"Validated {len(samples)} Worker responses against OpenAPI V6")


if __name__ == "__main__":
    if "--samples" in sys.argv:
        check_samples()
    else:
        unittest.main()
