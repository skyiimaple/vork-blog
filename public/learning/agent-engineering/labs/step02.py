"""Real MCP stdio transport over a deterministic local SQLite fixture; no LLM."""
import argparse
import asyncio
import json
from pathlib import Path
import sqlite3
import sys


def prepare_db(workdir):
    workdir.mkdir(parents=True, exist_ok=True)
    db = (workdir / "catalog.sqlite").resolve()
    with sqlite3.connect(db) as connection:
        connection.execute("CREATE TABLE IF NOT EXISTS products(sku TEXT PRIMARY KEY, name TEXT, cents INTEGER)")
        connection.executemany("INSERT OR IGNORE INTO products VALUES(?,?,?)",
                               [("P001", "机械键盘", 19900), ("P002", "无线鼠标", 9900)])
    return db


def lookup(db, keyword, limit=5):
    if not isinstance(keyword, str) or not 1 <= len(keyword) <= 40:
        raise ValueError("keyword length must be 1..40")
    if type(limit) is not int or not 1 <= limit <= 10:
        raise ValueError("limit must be an integer 1..10")
    with sqlite3.connect(db.as_uri() + "?mode=ro", uri=True) as connection:
        connection.execute("PRAGMA query_only=ON")
        connection.row_factory = sqlite3.Row
        return [dict(row) for row in connection.execute(
            "SELECT sku,name,cents FROM products WHERE instr(name,?)>0 ORDER BY sku LIMIT ?", (keyword, limit))]


def server(db):
    from mcp.server.fastmcp import FastMCP
    app = FastMCP("local-readonly-catalog")

    @app.tool()
    def find_products(keyword: str, limit: int = 5) -> list[dict]:
        """Search the local product fixture; no arbitrary SQL is accepted."""
        return lookup(db, keyword, limit)

    app.run(transport="stdio")


async def client(workdir):
    from mcp import ClientSession, StdioServerParameters
    from mcp.client.stdio import stdio_client
    prepare_db(workdir)
    parameters = StdioServerParameters(command=sys.executable,
        args=[str(Path(__file__).resolve()), "--server", "--workdir", str(workdir.resolve())])
    async with stdio_client(parameters) as (read, write):
        async with ClientSession(read, write) as session:
            await session.initialize()
            names = {tool.name for tool in (await session.list_tools()).tools}
            if names != {"find_products"}:
                raise RuntimeError("unexpected tool allowlist")
            result = await session.call_tool("find_products", {"keyword": "键盘", "limit": 1})
            if result.isError:
                raise RuntimeError(str(result.content))
            payload = [item.text for item in result.content if item.type == "text"]
            (workdir / "mcp-result.json").write_text(json.dumps(payload, ensure_ascii=False, indent=2))
            print("LOCAL FIXTURE; real MCP initialize/list_tools/call_tool OK")
            print("\n".join(payload))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--demo", action="store_true")
    mode.add_argument("--server", action="store_true")
    parser.add_argument("--workdir", type=Path, required=True)
    args = parser.parse_args()
    if args.server:
        server((args.workdir / "catalog.sqlite").resolve())
    else:
        asyncio.run(client(args.workdir))
