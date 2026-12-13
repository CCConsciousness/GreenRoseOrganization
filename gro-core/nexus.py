"""GRO-Nexus: read-only integration and conservative planning."""
import argparse
import json
from pathlib import Path
from urllib.parse import urlsplit
from automation_gate import plan

ROOT = Path(__file__).resolve().parent

def load(path):
    data = json.loads(path.read_text(encoding="utf-8"))
    if data.get("schemaVersion") != 1:
        raise ValueError("Unsupported schema: " + path.name)
    return data

def snapshot():
    apps = load(ROOT / "apps.json")
    authority = load(ROOT / "authority-policy.json")
    governance = load(ROOT.parent / "gro-lex" / "governance.json")
    ids = [a["id"] for a in apps["applications"]]
    urls = [apps["headquarters"]] + [a["url"] for a in apps["applications"]]
    if len(ids) != len(set(ids)) or any(urlsplit(u).scheme != "https" or not urlsplit(u).hostname for u in urls):
        raise ValueError("Invalid application registry")
    if authority["defaultDecision"] != "deny" or governance["principles"]["humanGovernance"] is not True:
        raise ValueError("Unsafe governance configuration")
    return {"endpoints": len(urls), "authorityRules": len(authority["rules"]),
            "governanceStatus": governance["status"], "mission": governance["mission"],
            "liveStatusVerified": False, "executionEnabled": False}

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--platform")
    parser.add_argument("--action")
    args = parser.parse_args()
    if bool(args.platform) != bool(args.action):
        parser.error("Supply both platform and action")
    result = snapshot()
    if args.platform:
        result["decision"] = plan(args.platform, args.action)
    print(json.dumps(result, indent=2))

if __name__ == "__main__":
    main()
