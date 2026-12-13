"""Read-only planning gate; never executes external actions or grants authority."""
import json
from pathlib import Path

def plan(platform, action, *, capability=False, authorization=False, conditions_verified=False):
    policy = json.loads(Path(__file__).with_name("authority-policy.json").read_text())
    if policy.get("schemaVersion") != 1:
        return "blocked: unsupported policy"
    rules = [r for r in policy["rules"] if r["platform"] in (platform, "all") and r["action"] == action]
    if not rules or any(r["decision"] == "deny" for r in rules):
        return "blocked: policy"
    if any(r["decision"] not in ("delegated", "owner_approval", "capability_required") for r in rules):
        return "blocked: unknown decision"
    if not capability:
        return "blocked: capability unverified"
    if not authorization:
        return "blocked: authorization unverified"
    if any(r.get("conditions") for r in rules) and not conditions_verified:
        return "blocked: conditions unverified"
    return "eligible for separate execution review"

if __name__ == "__main__":
    assert plan("github", "unknown") == "blocked: policy"
    assert plan("all", "publish_private_data", capability=True, authorization=True) == "blocked: policy"
    assert plan("github", "routine_code_maintenance") == "blocked: capability unverified"
    assert plan("github", "routine_code_maintenance", capability=True, authorization=True) == "blocked: conditions unverified"
    assert plan("github", "routine_code_maintenance", capability=True, authorization=True, conditions_verified=True) == "eligible for separate execution review"
    print("Planning gate self-tests passed")
