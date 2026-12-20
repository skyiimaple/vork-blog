"""Local extractive memory baseline: provenance, tenant isolation, bounded context. No LLM summary."""
import argparse
import json
from pathlib import Path


def context(records, tenant, query, budget=300, recent=2):
    if budget < 1 or recent < 0 or not tenant:
        raise ValueError("invalid memory limits")
    own = [r for r in records if r["tenant"] == tenant]
    # Recent turns retain exact source text, older turns use an explicitly extractive first sentence.
    latest = own[-recent:] if recent else []
    old = own[:-recent] if recent else own
    words = set(query.casefold().split())
    matches = sorted(old, key=lambda r: -sum(w in r["text"].casefold() for w in words))
    matches = [r for r in matches if any(w in r["text"].casefold() for w in words)]
    segments, sources = [], []
    used = 0
    for record, kind in [(r, "recent") for r in latest] + [(r, "extract") for r in matches]:
        value = record["text"] if kind == "recent" else record["text"].split("。", 1)[0]
        segment = f"[{kind}:{record['id']}] {value}\n"
        remaining = budget - used
        if remaining <= 0:
            break
        segments.append(segment[:remaining])
        sources.append(record["id"])
        used += len(segments[-1])
    return {"algorithm": "local-extractive-v1", "text": "".join(segments), "sources": sources,
            "budget_unit": "unicode_characters", "tenant": tenant}


def run(workdir):
    workdir.mkdir(parents=True, exist_ok=True)
    records = [{"tenant": "team-a", "id": "t1", "text": "Python 版本为3.11。旧约束必须回溯原文。"},
               {"tenant": "team-b", "id": "private", "text": "其他租户的秘密"},
               {"tenant": "team-a", "id": "t2", "text": "只导出本地商品目录"},
               {"tenant": "team-a", "id": "t3", "text": "今天先做只读查询"}]
    result = context(records, "team-a", "Python", 180)
    (workdir / "turns.json").write_text(json.dumps(records, ensure_ascii=False, indent=2))
    (workdir / "context.json").write_text(json.dumps(result, ensure_ascii=False, indent=2))
    print(json.dumps(result, ensure_ascii=False))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--demo", action="store_true", required=True)
    parser.add_argument("--workdir", type=Path, required=True)
    run(parser.parse_args().workdir)
