"""Checkout API ticket. Only plain text source and stdin cross the VM boundary."""
from vm import run_job

STARTER = '''from time import sleep

class Orders:
    def __init__(self):
        self.rows = []

    def submit(self, user, key, amount):
        sleep(0.002)  # model a storage round trip
        order = (user, key, amount)
        self.rows.append(order)
        return len(self.rows)
'''
REFERENCE = '''from threading import Lock

class Orders:
    def __init__(self):
        self.rows = []
        self.index = {}
        self.lock = Lock()

    def submit(self, user, key, amount):
        with self.lock:
            prior = self.index.get((user, key))
            if prior is not None:
                return prior[0] if prior[1] == amount else "conflict"
            self.rows.append((user, key, amount))
            identity = len(self.rows)
            self.index[user, key] = (identity, amount)
            return identity
'''
# The adapter is fixed for grading. Output expectations never go into the guest.
ADAPTER = '''from orders import Orders
from threading import Barrier, Thread
import sys, json

store = Orders()
answers = []
for line in sys.stdin:
    if not line.strip(): continue
    user, key, amount, count = line.split()
    n = int(count)
    if not 1 <= n <= 12: raise ValueError("Use 1 to 12 simultaneous requests")
    values = [None]*n
    gate = Barrier(n)
    def request(i):
        gate.wait()
        values[i] = store.submit(user, key, int(amount))
    workers = [Thread(target=request, args=(i,)) for i in range(n)]
    for thread in workers: thread.start()
    for thread in workers: thread.join()
    answers.append(values)
print(json.dumps({"responses": answers, "rows": store.rows}))
'''
TEST = '''from orders import Orders
store = Orders()
assert store.submit("A", "k", 10) == 1
# Add an assertion for a retry after a lost response.
print("Regression passed")
'''
FIXED_TEST = TEST.replace("# Add an assertion for a retry after a lost response.",
    'assert store.submit("A", "k", 10) == 1\\nassert len(store.rows) == 1'.replace("\\n","\n"))
CASES = [
    ("Lost response", "a k 10 1\na k 10 1",[[1],[1]],[["a","k",10]]),
    ("Parallel retries","u same 14 8",[[1]*8],[["u","same",14]]),
    ("Independent users","A k 1 1\nB k 2 1\nB k 2 1",[[1],[2],[2]],[["A","k",1],["B","k",2]]),
    ("Changed payload","a x 20 1\na x 21 1\na x 20 1",[[1],["conflict"],[1]],[["a","x",20]]),
    ("Independent keys","a x 3 1\na y 3 1\na x 3 2",[[1],[2],[1,1]],[["a","x",3],["a","y",3]]),
    ("Distinct key pairs","a:b c 7 1\na b:c 8 1",[[1],[2]],[["a:b","c",7],["a","b:c",8]])
]

def batch(source, adapter, inputs):
    result = run_job("python", {"orders.py":source,"main.py":adapter}, inputs)
    if len(result.get("cases",[])) != len(inputs):
        raise RuntimeError("VM did not return a complete submission")
    return result["cases"]

def grade(req):
    import json
    files,mode=req["files"],req["mode"]
    if (req.get("version")!=1 or req.get("lang")!="python" or mode not in ("custom","sample","checks","regression")
        or not isinstance(files,dict) or set(files)!={"orders.py","check.py"} or
        not all(isinstance(v,str) and len(v)<16000 for v in files.values())):
        raise ValueError()
    source,test=files["orders.py"],files["check.py"]
    if mode in ("custom","regression"):
        text=req.get("input","")
        if not isinstance(text,str) or len(text)>5000: raise ValueError()
        row=batch(source, test if mode=="regression" else ADAPTER, [text])[0]
        return {"grade":None,"output":row.get("output",row.get("error","No output"))[:2500]}
    cases=CASES if mode=="checks" else CASES[:1]
    rows=batch(source,ADAPTER,[c[1]+"\n" for c in cases])
    checks=[]
    for (_,_,answers,stored),row in zip(cases,rows):
        try:
            actual=json.loads(row.get("output",""))
            checks.append(json.dumps(actual,sort_keys=True)==json.dumps({"responses":answers,"rows":stored},sort_keys=True))
        except (ValueError, RecursionError):
            checks.append(False)
    log=["Sample "+("passed" if checks[0] else "failed"),rows[0].get("output",rows[0].get("error",""))[:1200]]
    if not checks[0]:log.append('Expected two responses with ID 1 and one stored row.')
    if mode=="sample":return {"output":"\n".join(log),"grade":None}
    # Check the candidate's test separately. A removed assertion earns no credit.
    bad=batch(STARTER,test,[""])[0]
    good=batch(REFERENCE,test,[""])[0]
    detects="AssertionError" in bad.get("error","") and "output" in good
    log.extend(name+(" passed" if passed else " failed") for (name,*_),passed in zip(cases,checks))
    log.append("Regression test "+("detects the original bug and passes on the reference" if detects else "must fail with AssertionError on the starter and pass on a correct implementation"))
    return {"output":f"Checks {sum(checks)}/{len(checks)}\n"+"\n".join(log),"grade":(sum(checks)*0.15+0.1*detects) if not all(checks) else (1 if detects else 0.9)}
