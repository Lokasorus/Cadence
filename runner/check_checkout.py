"""Run against real disposable guests, never execute the solution on the host."""
from checkout import STARTER, REFERENCE, TEST, FIXED_TEST
from judge import grade
def checks(code,test):
    result=grade(dict(id="checkout",lang="python",version=1,mode="checks",files={"orders.py":code,"check.py":test}))
    print(result["output"][:510],result["grade"],flush=True)
    return result["grade"]
assert checks(STARTER,"")<0.9
assert checks(REFERENCE,TEST)==0.9
assert checks(REFERENCE,FIXED_TEST)==1
