"""Read-only failover with one global call/time/cost budget; local HTTP baseline."""
import argparse
import functools
import http.server
import json
import threading
import time
import urllib.request
import uuid
from pathlib import Path

class Budget:
    def __init__(self,calls,seconds,cost_limit):
        self.calls=calls; self.deadline=time.monotonic()+seconds; self.cost_limit=cost_limit; self.cost=0
    def remaining(self):
        left=self.deadline-time.monotonic()
        if left<=0: raise RuntimeError("global time budget exhausted")
        return left
    def take(self,cost):
        if self.calls<=0 or time.monotonic()>=self.deadline or self.cost+cost>self.cost_limit:
            raise RuntimeError("global budget exhausted")
        self.calls-=1; self.cost+=cost

class Breaker:
    def __init__(self): self.open=False

def read(primary,fallback,budget,breaker):
    failure="circuit_open"
    if not breaker.open:
        budget.take(0.01)
        try:
            text=primary(); budget.remaining()
            return {"source":"api","text":text}
        except (TimeoutError,ConnectionError):
            failure="transient_transport"; breaker.open=True
        # Auth, schema and business errors are intentionally not hidden by fallback.
    budget.take(0)
    text=fallback(); budget.remaining()
    return {"source":"fallback","text":text,"failure":failure}

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def demo(workdir,browser=False):
    workdir.mkdir(parents=True,exist_ok=True)
    (workdir/"demo.html").write_text('<!doctype html><html lang="zh"><meta charset="utf-8"><title>模拟库存</title><main id="inventory">模拟库存：演示商品剩余 7 件</main></html>')
    server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Quiet,directory=str(workdir.resolve())))
    thread=threading.Thread(target=server.serve_forever,daemon=True); thread.start()
    url=f"http://127.0.0.1:{server.server_port}/demo.html"
    def primary(): raise TimeoutError("synthetic API outage")
    def fallback():
        if browser:
            from step11_browser import read_local
            return read_local(url,server.server_port,min(2,budget.remaining()))
        with urllib.request.urlopen(url,timeout=min(2,budget.remaining())) as response: return response.read(4096).decode()
    try:
        budget=Budget(3,5,0.02); breaker=Breaker(); start=time.monotonic()
        result=read(primary,fallback,budget,breaker)
        result.update({"mode":"local deterministic demo; no model call","adapter":"playwright" if browser else "stdlib HTTP (not browser)","calls_remaining":budget.calls,"simulated_cost":budget.cost})
        event={"run_id":uuid.uuid4().hex,"step":11,"tool":"read_local_inventory","args_summary":"loopback demo.html","permission":True,"elapsed_ms":round((time.monotonic()-start)*1000,3),"status":"ok","source":result["source"]}
        (workdir/"events.jsonl").write_text(json.dumps(event)+"\n"); (workdir/"fallback.json").write_text(json.dumps(result,ensure_ascii=False,indent=2))
        return result
    finally: server.shutdown(); server.server_close(); thread.join()

if __name__=="__main__":
    p=argparse.ArgumentParser(); p.add_argument("--demo",action="store_true",required=True); p.add_argument("--browser",action="store_true"); p.add_argument("--workdir",type=Path,default=Path(".lab/step11")); a=p.parse_args()
    print(json.dumps(demo(a.workdir,a.browser),ensure_ascii=False))
