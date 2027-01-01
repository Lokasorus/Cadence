from study import extract
from clean import clean, weekly

data = extract()
from statistics import median, mean
def screen(ref, t):
    if type(t) is not int or not 0 <= t <= 7200:
        return "contract"
    if not ref:
        return "no reference"
    center = median(ref)
    mad = median(abs(v-center) for v in ref)
    if mad == 0:
        return "no spread"
    m = 0.6745*(t-center)/mad
    return ("review" if abs(m)>3.5 else "keep",round(m,2))

values = [r["seconds"] for r in clean(data)[0]]
bad = data["events"][15]["seconds"]
print("mean",mean(values),round(mean(values+[bad]),2))
for t in [900,1800,bad]:
    print(t,screen(values,t))
assert screen(values,1800)[0]=="review"
assert screen(values,bad)=="contract"
assert screen([300]*5,300)=="no spread"
assert screen([],100)=="no reference"
