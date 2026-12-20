"""Explicit finite-state workflow. Demo uses deterministic local decisions, no LLM."""
import argparse
import json
import os
from pathlib import Path


def save(path, state):
    temporary = path.with_suffix(".tmp")
    with temporary.open("w", encoding="utf-8") as handle:
        json.dump(state, handle, ensure_ascii=False, indent=2)
        handle.flush()
        os.fsync(handle.fileno())
    os.replace(temporary, path)


def run(workdir, crash_after=None, max_steps=8):
    workdir.mkdir(parents=True, exist_ok=True)
    path = workdir / "checkpoint.json"
    state = json.loads(path.read_text()) if path.exists() else {"version": 1, "next": "observe", "history": []}
    names = ["observe", "decide", "act", "verify", "done"]
    if state.get("version") != 1 or state.get("next") not in names:
        raise ValueError("invalid checkpoint; inspect before restarting")
    for _ in range(max_steps):
        current = state["next"]
        if current == "done":
            return state
        if current == "observe":
            state["items"] = [3, 1, 3]
        elif current == "decide":
            state["operation"] = "unique_sorted"
        elif current == "act":
            state["result"] = sorted(set(state["items"]))
        elif current == "verify" and state.get("result") != [1, 3]:
            raise ValueError("acceptance failed")
        state["history"].append(current)
        state["next"] = names[names.index(current) + 1]
        save(path, state)
        if current == crash_after:
            raise RuntimeError("injected crash after durable checkpoint")
    raise RuntimeError("step budget exhausted; checkpoint preserved")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--demo", action="store_true", required=True)
    parser.add_argument("--workdir", type=Path, required=True)
    parser.add_argument("--crash-after", choices=["observe", "decide", "act", "verify"])
    parser.add_argument("--max-steps", type=int, default=8)
    args = parser.parse_args()
    try:
        print(json.dumps(run(args.workdir, args.crash_after, args.max_steps), ensure_ascii=False))
    except (RuntimeError, ValueError, json.JSONDecodeError) as error:
        parser.exit(2, f"STOP: {error}\n")
