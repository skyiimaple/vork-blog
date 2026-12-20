"""Small, explicit DeepSeek tool loop. --demo never contacts a provider."""
from __future__ import annotations

import argparse
import json
import os
from typing import Callable
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

TOOLS = [{"type": "function", "function": {
    "name": "stock_lookup", "description": "Read stock from the local training fixture.",
    "parameters": {"type": "object", "properties": {"sku": {"type": "string", "enum": ["book", "pen"]}},
                   "required": ["sku"], "additionalProperties": False},
}}]


def dispatch(name: str, arguments: dict) -> dict:
    if name != "stock_lookup" or not isinstance(arguments, dict) or set(arguments) != {"sku"}:
        raise ValueError("tool or argument not permitted")
    sku = arguments["sku"]
    if not isinstance(sku, str) or sku not in {"book", "pen"}:
        raise ValueError("unknown fixture sku")
    return {"sku": sku, "stock": {"book": 7, "pen": 12}[sku], "source": "local-training-fixture"}


def request_deepseek(payload: dict) -> dict:
    key = os.environ.get("DEEPSEEK_API_KEY", "")
    if not key.strip():
        raise ValueError("Set DEEPSEEK_API_KEY in your own terminal; never put it in source files.")
    body = json.dumps(payload).encode("utf-8")
    request = Request("https://api.deepseek.com/chat/completions", data=body,
                      headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"})
    try:
        with urlopen(request, timeout=30) as response:
            raw = response.read(2 * 1024 * 1024 + 1)
        if len(raw) > 2 * 1024 * 1024:
            raise ValueError("response exceeds training size limit")
        return json.loads(raw)["choices"][0]["message"]
    except HTTPError as exc:
        # Never print the request, authorization header, or provider response body.
        raise RuntimeError(f"provider HTTP {exc.code}; no automatic retry") from None
    except (URLError, TimeoutError):
        raise RuntimeError("provider connection failed; no automatic retry") from None


def run_agent(question: str, provider: Callable[[dict], dict] = request_deepseek, max_turns: int = 4) -> dict:
    if not question.strip() or len(question) > 4000 or not 1 <= max_turns <= 4:
        raise ValueError("invalid question or turn budget")
    messages = [
        {"role": "system", "content": "Use stock_lookup for fixture stock. It is read-only. Never invent stock."},
        {"role": "user", "content": question},
    ]
    calls_used = 0
    for turn in range(max_turns):
        message = provider({"model": os.environ.get("DEEPSEEK_MODEL", "deepseek-flash"),
                            "messages": messages, "tools": TOOLS, "max_tokens": 1024,
                            "thinking": {"type": "disabled"}})
        calls = message.get("tool_calls") or []
        if not calls:
            answer = message.get("content")
            if not isinstance(answer, str) or not answer.strip():
                raise ValueError("provider did not return an answer")
            return {"answer": answer, "turns": turn + 1, "tool_calls": calls_used}
        if not isinstance(calls, list) or len(calls) > 4 or calls_used + len(calls) > 6:
            raise RuntimeError("tool budget exhausted")
        ids = [call.get("id") for call in calls]
        if any(not isinstance(identifier, str) or not identifier for identifier in ids) or len(set(ids)) != len(ids):
            raise ValueError("missing or duplicate tool_call_id")
        messages.append({"role": "assistant", "content": message.get("content"), "tool_calls": calls})
        for call in calls:
            if call.get("type") != "function":
                raise ValueError("unsupported call type")
            function = call["function"]
            arguments = json.loads(function["arguments"])
            result = dispatch(function["name"], arguments)
            messages.append({"role": "tool", "tool_call_id": call["id"], "content": json.dumps(result)})
            calls_used += 1
    raise RuntimeError("model turn budget exhausted; stopped without guessing an answer")


def fixture_provider(payload: dict) -> dict:
    if payload["messages"][-1]["role"] == "tool":
        return {"role": "assistant", "content": "练习库存：book = 7（本地固定数据，不是模型推理）。"}
    return {"role": "assistant", "content": None, "tool_calls": [
        {"id": "fixture-1", "type": "function", "function": {"name": "stock_lookup", "arguments": '{"sku":"book"}'}}
    ]}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--demo", action="store_true")
    mode.add_argument("--live", action="store_true", help="Makes billable DeepSeek requests; requires your own key.")
    parser.add_argument("--question", default="请查询 book 的练习库存")
    args = parser.parse_args()
    try:
        result = run_agent(args.question, fixture_provider if args.demo else request_deepseek)
        print(json.dumps({"mode": "fixture-no-network" if args.demo else "live-billable", **result}, ensure_ascii=False))
    except (ValueError, RuntimeError, KeyError, TypeError) as exc:
        parser.exit(1, f"{type(exc).__name__}: {exc}\n")
