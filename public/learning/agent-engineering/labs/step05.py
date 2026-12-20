"""Three-role structured handoff baseline. Roles are deterministic functions, not model agents."""
import argparse
import json
from pathlib import Path


def research(values):
    if not isinstance(values, list) or any(type(x) is not int for x in values):
        raise ValueError("integer list required")
    return {"role": "researcher", "task_id": "unique-001", "values": values,
            "contract": "ascending unique integers", "evidence": ["local-input"], "max_attempts": 1}


def code(spec):
    if spec.get("role") != "researcher" or spec.get("contract") != "ascending unique integers":
        raise ValueError("unsupported handoff")
    return {"role": "coder", "task_id": spec["task_id"], "values": spec["values"],
            "result": sorted(set(spec["values"])), "implementation": "built-in sorted(set(values))"}


def review(artifact):
    values, result = artifact.get("values"), artifact.get("result")
    valid = (artifact.get("role") == "coder" and isinstance(values, list) and isinstance(result, list)
             and all(type(x) is int for x in values + result))
    # Independent invariants: sorted, unique, same membership; do not reuse the coder's helper.
    accepted = valid and (all(a < b for a, b in zip(result, result[1:]))
                          and all(x in result for x in values) and all(x in values for x in result))
    return {"role": "reviewer", "accepted": bool(accepted),
            "criteria": ["strictly ascending", "same membership", "integer schema"]}


def run(workdir, inject_bad=False):
    workdir.mkdir(parents=True, exist_ok=True)
    spec = research([3, 1, 3])
    artifact = code(spec)
    if inject_bad:
        artifact["result"] = [1, 3, 3]
    result = {"mode": "deterministic-local-functions-no-LLM", "research": spec, "code": artifact, "review": review(artifact)}
    (workdir / "handoff.json").write_text(json.dumps(result, ensure_ascii=False, indent=2))
    print(json.dumps(result, ensure_ascii=False))
    return result["review"]["accepted"]


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--demo", action="store_true", required=True)
    parser.add_argument("--workdir", type=Path, required=True)
    parser.add_argument("--inject-bad", action="store_true")
    args = parser.parse_args()
    raise SystemExit(0 if run(args.workdir, args.inject_bad) else 2)
