"""Local operational telemetry. No network calls or private data collection."""
import json
from datetime import datetime, timezone
from pathlib import Path
from nexus import snapshot

ROOT = Path(__file__).resolve().parent

def report():
    checks = {}
    for name, path in {
        "registry": ROOT / "apps.json",
        "authority": ROOT / "authority-policy.json",
        "navigation": ROOT / "navigation.js",
        "automation": ROOT / "automation_gate.py",
        "governance": ROOT.parent / "gro-lex" / "governance.json",
        "sentinel": ROOT.parent / ".github/workflows/gro-sentinel.yml",
        "health": ROOT.parent / ".github/workflows/gro-health.yml",
    }.items():
        checks[name] = "present" if path.is_file() else "missing"
    try:
        config = snapshot()
        validation = "passed"
    except (OSError, ValueError, KeyError, TypeError):
        config = None
        validation = "failed"
    return {
        "schemaVersion": 1,
        "observedAt": datetime.now(timezone.utc).isoformat(),
        "scope": "local checkout only",
        "configurationValidation": validation,
        "components": checks,
        "configuration": config,
        "liveEndpointHealth": "unknown",
        "sentinelRunStatus": "unknown",
        "platformPermissions": "unverified",
    }

if __name__ == "__main__":
    result = report()
    print(json.dumps(result, indent=2))
    raise SystemExit(0 if result["configurationValidation"] == "passed" and all(v == "present" for v in result["components"].values()) else 1)
