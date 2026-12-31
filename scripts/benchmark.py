"""Measure workspace parsing, projection and comparison with synthetic documents."""
import json
import platform
import statistics
import subprocess
import sys
import time

from backend.app.configuration import compare, inspect, load_document


def fixture(destinations, resource_count, filler):
    receivers = [{"id": f"destination-{index}", "trust": "internal"} for index in range(destinations)]
    resources = [{"id": f"resource-{index}", "classification": "internal"} for index in range(resource_count)]
    return {
        "agents": [{"id": "studio", "name": "Studio assistant", "context_id": "studio-context", "tools": ["read", "send"]}],
        "contexts": [{"id": "studio-context"}],
        "tools": [{"id": "read", "identity_id": "reader", "context_id": "studio-context"},
                  {"id": "send", "identity_id": "sender", "kind": "send"}],
        "identities": [{"id": "reader", "can_read": [entry["id"] for entry in resources]},
                       {"id": "sender", "can_send_to": [entry["id"] for entry in receivers]}],
        "resources": resources,
        "destinations": receivers,
        "extension": "x" * filler,
    }


def measure(operation):
    times = []
    for _ in range(9):
        start = time.perf_counter()
        operation()
        times.append((time.perf_counter() - start) * 1000)
    return round(statistics.median(times), 2)


def main():
    report = {"platform": platform.platform(), "python": platform.python_version(), "samples_per_stage": 9, "cases": []}
    for label, destinations, resources, filler in [("small", 3, 2, 0), ("medium", 96, 16, 100_000), ("large", 465, 28, 960_000)]:
        data = fixture(destinations, resources, filler)
        raw = json.dumps(data).encode("utf-8")
        original = load_document(raw)
        data["agents"][0]["name"] = "New name"
        revised = load_document(json.dumps(data))
        report["cases"].append({
            "label": label, "bytes": len(raw), "entities": destinations + resources + 6,
            "validate_ms": measure(lambda: load_document(raw)),
            "project_and_review_ms": measure(lambda: inspect(original)),
            "compare_ms": measure(lambda: compare(original, revised)),
            "review_incomplete": inspect(original)["policy"]["incomplete"],
        })
    report["cli_version_startup_ms"] = measure(lambda: subprocess.run(
        [sys.executable, "-m", "backend.app.cli", "--version"],
        check=True, stdout=subprocess.DEVNULL,
    ))
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
