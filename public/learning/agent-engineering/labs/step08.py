"""Durable simulated invoice approval. No payment, email, credentials or real identity."""
import argparse
import hashlib
import json
import sqlite3
import uuid
from pathlib import Path

def connect(db):
    db=Path(db); db.parent.mkdir(parents=True,exist_ok=True)
    c=sqlite3.connect(db,isolation_level=None)
    c.execute("CREATE TABLE IF NOT EXISTS requests(id TEXT PRIMARY KEY, amount INTEGER, digest TEXT, version INTEGER, expires INTEGER, status TEXT)")
    c.execute("CREATE TABLE IF NOT EXISTS effects(request_id TEXT PRIMARY KEY, amount INTEGER)")
    return c

def create(db, invoice_id, amount, now):
    if type(amount) is not int or amount<=0: raise ValueError("positive integer cents required")
    digest=hashlib.sha256(json.dumps({"invoice_id":invoice_id,"amount":amount,"version":1},sort_keys=True).encode()).hexdigest()
    c=connect(db)
    try:
        c.execute("INSERT INTO requests VALUES(?,?,?,?,?,?)",(invoice_id,amount,digest,1,now+3*86400,"pending"))
    finally: c.close()
    return digest

def approve(db, invoice_id, actor, digest, version, now):
    # actor is injected by a trusted auth gateway in production; this CLI only simulates it.
    if actor!="alice": return "unauthorized"
    c=connect(db)
    try:
        c.execute("BEGIN IMMEDIATE")
        row=c.execute("SELECT amount,digest,version,expires,status FROM requests WHERE id=?",(invoice_id,)).fetchone()
        if row is None: result="missing"
        elif row[1]!=digest or row[2]!=version: result="stale"
        elif row[4]=="committed": result="already_committed"
        elif now>=row[3]: result="expired"
        else:
            c.execute("INSERT INTO effects VALUES(?,?)",(invoice_id,row[0]))
            c.execute("UPDATE requests SET status='committed' WHERE id=?",(invoice_id,))
            result="committed"
        c.execute("COMMIT"); return result
    except Exception:
        c.execute("ROLLBACK"); raise
    finally: c.close()

def main():
    p=argparse.ArgumentParser(); p.add_argument("--demo",action="store_true"); p.add_argument("--workdir",type=Path,default=Path(".lab/step08")); p.add_argument("--action",choices=["create","status","approve"],default="status"); p.add_argument("--id",default="inv-demo"); p.add_argument("--amount",type=int,default=12000); p.add_argument("--now",type=int,default=0); p.add_argument("--actor",default="nobody"); p.add_argument("--digest",default=""); p.add_argument("--version",type=int,default=1); a=p.parse_args()
    db=a.workdir/"approval.db"
    if a.demo:
        ident="demo-"+uuid.uuid4().hex[:8]; h=create(db,ident,12000,0)
        result={"mode":"local deterministic demo; no model call","id":ident,"result":approve(db,ident,"alice",h,1,259199),"repeat":approve(db,ident,"alice",h,1,259199)}
    elif a.action=="create": result={"id":a.id,"digest":create(db,a.id,a.amount,a.now),"version":1,"expires":a.now+259200}
    elif a.action=="approve": result={"result":approve(db,a.id,a.actor,a.digest,a.version,a.now)}
    else:
        c=connect(db)
        try: result={"requests":c.execute("SELECT id,digest,version,expires,status FROM requests").fetchall()}
        finally: c.close()
    a.workdir.mkdir(parents=True,exist_ok=True)
    event={"run_id":uuid.uuid4().hex,"step":8,"tool":"simulated_invoice_commit","args_summary":a.action,"permission":result.get("result") in {"committed","already_committed"},"elapsed_ms":0,"status":result.get("result","observed")}
    with (a.workdir/"events.jsonl").open("a") as f: f.write(json.dumps(event)+"\n")
    print(json.dumps(result))

if __name__=="__main__": main()
