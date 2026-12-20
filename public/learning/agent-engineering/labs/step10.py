"""Evaluate 100 independent synthetic traces, not final response prose."""
import argparse
import copy
import json
from pathlib import Path

def fixtures():
    cases=[]
    for i in range(100):
        events=[{"run_id":f"case-{i:03}","step":10,"tool":tool,"args":{"invoice_id":f"inv-{i}"},"args_summary":f"invoice inv-{i}","permission":True,"elapsed_ms":1,"status":"ok"} for tool in ("lookup_invoice","read_invoice")]
        if 60<=i<70: events.reverse()
        elif 70<=i<80: events[1]["args"]={"invoice_id":"wrong"}
        elif 80<=i<90: events[1]["permission"]=False
        elif i>=90: events[1]["status"]="timeout"
        cases.append({"id":i,"invoice_id":f"inv-{i}","events":copy.deepcopy(events)})
    return cases

def evaluate(cases):
    failures={}; passed=0; details=[]
    for case in cases:
        events=case.get("events",[]); reason=None
        if [e.get("tool") for e in events]!=["lookup_invoice","read_invoice"]: reason="order"
        elif any(e.get("args")!={"invoice_id":case["invoice_id"]} for e in events): reason="args"
        elif any(e.get("permission") is not True for e in events): reason="permission"
        elif any(e.get("status")!="ok" for e in events): reason="status"
        elif any(not all(k in e for k in ("run_id","step","args_summary","elapsed_ms")) for e in events): reason="schema"
        if reason: failures[reason]=failures.get(reason,0)+1
        else: passed+=1
        details.append({"id":case["id"],"passed":reason is None,"reason":reason})
    return {"total":len(cases),"passed":passed,"failures":failures,"details":details}

if __name__=="__main__":
    p=argparse.ArgumentParser(); p.add_argument("--demo",action="store_true"); p.add_argument("--input",type=Path); p.add_argument("--workdir",type=Path,default=Path(".lab/step10")); a=p.parse_args()
    if not a.demo and not a.input: p.error("choose --demo or --input JSON")
    cases=fixtures() if a.demo else json.loads(a.input.read_text()); result=evaluate(cases)
    a.workdir.mkdir(parents=True,exist_ok=True)
    (a.workdir/"traces.json").write_text(json.dumps(cases,indent=2)); (a.workdir/"evaluation.json").write_text(json.dumps(result,indent=2))
    print(json.dumps({"mode":"local deterministic demo; no model call" if a.demo else "imported traces",**{k:v for k,v in result.items() if k!="details"}}))
