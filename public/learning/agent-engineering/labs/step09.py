"""Repair a tiny expression DSL. Never eval/exec/subprocess model output."""
import argparse
import ast
import json
import uuid
from pathlib import Path

CASES=((2,3,5),(-1,4,3),(0,0,0))

def calculate(expression,a,b):
    tree=ast.parse(expression,mode="eval").body
    if not (isinstance(tree,ast.BinOp) and isinstance(tree.op,(ast.Add,ast.Sub))
            and isinstance(tree.left,ast.Name) and tree.left.id=="a"
            and isinstance(tree.right,ast.Name) and tree.right.id=="b"):
        raise ValueError("only a+b / a-b expression DSL allowed")
    return a+b if isinstance(tree.op,ast.Add) else a-b

def repair(workdir,candidates):
    workdir.mkdir(parents=True,exist_ok=True); history=[]; passed=False
    for attempt,expression in enumerate(candidates[:3],1):
        errors=[]
        try:
            for a,b,want in CASES:
                got=calculate(expression,a,b)
                if got!=want: errors.append({"input":[a,b],"expected":want,"actual":got})
        except (ValueError,SyntaxError): errors=[{"error":"invalid patch DSL"}]
        history.append({"attempt":attempt,"errors":errors}); passed=not errors
        if passed:
            (workdir/"fixed_exercise.py").write_text("def add(a, b):\n    return "+expression+"\n")
            break
    result={"passed":passed,"attempts":len(history),"history":history}
    (workdir/"repair.json").write_text(json.dumps(result,indent=2))
    run_id=uuid.uuid4().hex
    events=[{"run_id":run_id,"step":9,"tool":"check_fixed_contract","args_summary":f"attempt {x['attempt']}","permission":True,"elapsed_ms":0,"status":"ok" if not x["errors"] else "failed"} for x in history]
    (workdir/"events.jsonl").write_text("".join(json.dumps(x)+"\n" for x in events))
    return result

if __name__=="__main__":
    p=argparse.ArgumentParser(); p.add_argument("--demo",action="store_true",required=True); p.add_argument("--workdir",type=Path,default=Path(".lab/step09")); p.add_argument("--exhaust",action="store_true"); a=p.parse_args()
    r=repair(a.workdir,["import os","a-b","a-b"] if a.exhaust else ["a-b","a+b"])
    print(json.dumps({"mode":"local deterministic demo; no model call",**r}))
