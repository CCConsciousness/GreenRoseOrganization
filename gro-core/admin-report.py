"""Local read-only GRO-Core report. No credentials, network calls or public deployment."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent

def main():
    registry = json.loads((ROOT / "apps.json").read_text(encoding="utf-8"))
    policy = json.loads((ROOT / "authority-policy.json").read_text(encoding="utf-8"))
    if registry["schemaVersion"] != 1 or policy["schemaVersion"] != 1:
        raise ValueError("Unsupported schema")
    print("GREEN ROSE | Administrative Command Center")
    print("Local configuration report; live status not checked.")
    print("\nAPPLICATIONS")
    print("Headquarters:", registry["headquarters"])
    for app in registry["applications"]:
        print(f"{app['name']} | {app['category']} | {app['url']}")
    print("\nDECLARED AUTHORITY (not verified platform permissions)")
    for rule in policy["rules"]:
        print(f"{rule['platform']} / {rule['action']}: {rule['decision']}")
    print("Default:", policy["defaultDecision"])

if __name__ == "__main__":
    main()
