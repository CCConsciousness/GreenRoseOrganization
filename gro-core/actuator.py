"""Controlled local diagnostics runner. No external mutations or shell commands."""
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
OPERATIONS = {
    "snapshot": "nexus.py",
    "diagnostics": "pulse.py",
    "recommendations": "cortex.py",
    "verify_gate": "automation_gate.py",
    "verify_memory": "mnemos.py",
}

def execute(operation):
    if operation not in OPERATIONS:
        raise ValueError("Operation not allowlisted")
    result = subprocess.run(
        [sys.executable, str(ROOT / OPERATIONS[operation])],
        cwd=ROOT, capture_output=True, text=True, timeout=30, check=False
    )
    return {"operation": operation, "exitCode": result.returncode,
            "stdout": result.stdout, "stderr": result.stderr}

if __name__ == "__main__":
    import argparse
    import json
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("operation", choices=sorted(OPERATIONS))
    args = parser.parse_args()
    result = execute(args.operation)
    print(json.dumps(result, indent=2))
    raise SystemExit(0 if result["exitCode"] == 0 else 1)
