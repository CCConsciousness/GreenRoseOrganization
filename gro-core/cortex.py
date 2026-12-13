"""Read-only decision support; recommendations never authorize execution."""
import json
from pulse import report

def recommend(state):
    tasks = []
    def add(priority, code, objective):
        tasks.append(dict(priority=priority, code=code, objective=objective))
    if state.get("configurationValidation") != "passed":
        add(0, "configuration", "Repair or verify configuration before expansion")
    for name, status in sorted(state.get("components", {}).items()):
        if status != "present":
            add(0, "component:" + name, "Restore or verify missing component")
    if state.get("sentinelRunStatus") != "passed":
        add(1, "verification", "Retrieve and verify Sentinel workflow results")
    if state.get("liveEndpointHealth") != "healthy":
        add(2, "health", "Retrieve endpoint health evidence and investigate failures")
    if state.get("platformPermissions") != "verified":
        add(3, "permissions", "Verify scoped platform capabilities without changing permissions")
    if not tasks:
        add(4, "review", "Review next reversible development increment")
    return sorted(tasks, key=lambda t: (t["priority"], t["code"]))

if __name__ == "__main__":
    assert recommend({"configurationValidation": "failed"})[0]["code"] == "configuration"
    assert recommend({"configurationValidation": "passed", "sentinelRunStatus": "passed", "liveEndpointHealth": "healthy", "platformPermissions": "verified"})[0]["code"] == "review"
    print(json.dumps({"executionEnabled": False, "recommendations": recommend(report())}, indent=2))
