"""Update the service worker cache and checksums after a reviewed web build."""
from pathlib import Path
import hashlib
import json
import re

root = Path(__file__).resolve().parents[1]
public = root / "public"
inventory_path = root / "reference/assets.json"
inventory = json.loads(inventory_path.read_text())
hash_file = lambda path: hashlib.sha256(path.read_bytes()).hexdigest()
assets = {
    file.relative_to(public).as_posix(): hash_file(file)
    for file in sorted(public.rglob("*")) if file.is_file() and file.name != "service-worker.js"
}
service_worker = public / "service-worker.js"
source = service_worker.read_text()
paths = json.loads(re.search(r"new Set\((\[.*?\])\)", source)[1])
for path in ("/assets/hero.js", "/assets/footer.js", "/assets/google-sign-in.js", "/assets/information-page.js", "/assets/coach-report.js", "/assets/locale.js", "/assets/habit-name.js", "/assets/junior.js", "/assets/zero-catalog.js", "/assets/zero-equipment.js", "/assets/module-pages.js", "/assets/iron-ai.js", "/assets/athlete-cabinet.js", "/assets/will-cabinet.js", "/assets/social-cabinet.js", "/assets/arena-cabinet.js", "/assets/eco-cabinet.js", "/assets/coach-cabinet.js", "/assets/room-cabinet.js", "/assets/qr.js", "/assets/junior-cabinet.js", "/assets/junior-catalog.js", "/assets/admin-cabinet.js"):
    if path not in paths:
        paths.append(path)
cache_key = hashlib.sha256(json.dumps(assets, sort_keys=True).encode()).hexdigest()[:16]
source = re.sub(r"const name = prefix \+ '[0-9a-f]+';", f"const name = prefix + '{cache_key}';", source)
source = re.sub(r"new Set\(\[.*?\]\)", f"new Set({json.dumps(paths, separators=(',', ':'))})", source)
service_worker.write_text(source)
assets["service-worker.js"] = hash_file(service_worker)
inventory["files"] = dict(sorted(assets.items()))
inventory["note"] = "Local checkpoint checksums. The original staging bytes are preserved in commit 59fa27f."
inventory_path.write_text(json.dumps(inventory, ensure_ascii=False, indent=2) + "\n")
