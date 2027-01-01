from study import extract
from clean import clean, weekly

data = extract()
from statistics import mean
def forecast(history,lag):
    if lag<=0 or len(history)<lag:
        raise ValueError("insufficient seasonal history")
    return history[-lag]
y = [10,14,12,8,11,15,13,9,12,16,14,10]
def errors(values,lag):
    return [values[i]-forecast(values[:i],lag) for i in range(8,len(values))]
for lag in (1,4):
    e = errors(y,lag)
    print(lag,e,mean(map(abs,e)),forecast(y,lag))
assert errors(y,4)==[1]*4
observed = list(map(len,weekly(data)))
try:
    forecast(observed,4)
except ValueError as e:
    print(observed,e)
else:
    raise AssertionError("missing cycle accepted")
