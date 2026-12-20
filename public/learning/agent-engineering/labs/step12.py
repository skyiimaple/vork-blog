"""Build a retrospective only from supplied allowlisted event fields."""
import argparse
import json
from pathlib import Path

FIELDS={"run_id","step","tool","args_summary","permission","elapsed_ms","status"}

def summarize(records):
    valid=[{k:v for k,v in r.items() if k in FIELDS} for r in records if isinstance(r,dict) and type(r.get("step")) is int and isinstance(r.get("status"),str)]
    success=sum(r["status"]=="ok" for r in valid)
    lines=["# Agent 学习实验复盘","","来源：提供的本地记录；不是生产运行证明。",f"成功事件 / 有效事件：{success}/{len(valid)}。不是任务成功率。","缺少状态或整数步骤的记录不进入分母。","","## 产物覆盖"]
    for step in range(1,13):
        subset=[r for r in valid if r["step"]==step]
        lines.append(f"- {step:02}: {len(subset)} 条事件" if subset else f"- {step:02}: 未提供")
    lines.extend(["","## 改进与未验证事项","记录拒绝、失败与重试的原因，补齐未提供步骤；不要把缺失记录记成成功。","当前报告不包含真实模型质量、token费用、邮件发送、付款或生产流量结论。","下一轮在相同版本评测集复测，分别报告轨迹合规率、任务成功率和人工介入率。"])
    return "\n".join(lines)+"\n"

if __name__=="__main__":
    p=argparse.ArgumentParser(); p.add_argument("--demo",action="store_true"); p.add_argument("--records",type=Path); p.add_argument("--workdir",type=Path,default=Path(".lab/step12")); a=p.parse_args()
    if not a.demo and not a.records: p.error("choose --demo or --records directory")
    if a.demo: records=[{"step":7,"status":"ok"},{"step":7,"status":"denied"},{"step":11,"status":"ok"}]
    else:
        records=[]
        for file in sorted(a.records.rglob("events.jsonl")):
            for number,line in enumerate(file.read_text().splitlines(),1):
                try: records.append(json.loads(line))
                except json.JSONDecodeError: raise ValueError(f"invalid JSON: {file.name}:{number}") from None
    a.workdir.mkdir(parents=True,exist_ok=True); (a.workdir/"retrospective.md").write_text(summarize(records))
    print(json.dumps({"mode":"local deterministic demo; no model call" if a.demo else "imported local records","report":str(a.workdir/"retrospective.md"),"records":len(records)}))
