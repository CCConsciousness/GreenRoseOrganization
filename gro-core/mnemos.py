"""Local operational ledger. Store outside public repositories; never include secrets."""
import hashlib
import json
from datetime import datetime, timezone
from pathlib import Path

EVENTS = {"development", "verification", "review", "incident"}
OUTCOMES = {"pending", "passed", "failed", "blocked", "completed"}

def digest(record):
    return hashlib.sha256(json.dumps(record, sort_keys=True, separators=(",", ":")).encode()).hexdigest()

def verify(path):
    previous = "genesis"
    count = 0
    if not path.exists():
        return count, previous
    for line in path.read_text(encoding="utf-8").splitlines():
        record = json.loads(line)
        claimed = record.pop("hash")
        if record["previous"] != previous or digest(record) != claimed:
            raise ValueError("Ledger integrity check failed")
        previous = claimed
        count += 1
    return count, previous

def append(path, event, outcome):
    """Single-writer local use only. No free-text or personal data fields."""
    path = Path(path).expanduser().resolve()
    repository = Path(__file__).resolve().parent.parent
    if path == repository or repository in path.parents:
        raise ValueError("Ledger must be outside the repository")
    if event not in EVENTS or outcome not in OUTCOMES:
        raise ValueError("Unsupported event or outcome")
    count, previous = verify(path)
    record = {"sequence": count + 1, "time": datetime.now(timezone.utc).isoformat(),
              "event": event, "outcome": outcome, "previous": previous}
    record["hash"] = digest(record)
    with path.open("a", encoding="utf-8") as stream:
        stream.write(json.dumps(record, sort_keys=True) + "\n")
    return record

if __name__ == "__main__":
    from tempfile import TemporaryDirectory
    with TemporaryDirectory() as directory:
        path = Path(directory) / "ledger.jsonl"
        append(path, "development", "completed")
        append(path, "verification", "pending")
        assert verify(path)[0] == 2
        path.write_text(path.read_text().replace("completed", "failed"))
        try:
            verify(path)
        except ValueError:
            print("Ledger integrity self-test passed")
        else:
            raise AssertionError("Modification not detected")
