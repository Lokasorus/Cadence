from release import Arm, control, cue, interval, verdict
from math import ceil
from statistics import NormalDist

for metric in ["success","wrong"]:
    bounds = interval(control,cue,metric)
    print(metric, "points", *(round(100*x,3) for x in bounds))
print(verdict(control,cue,incident=False,complete=True))
z = NormalDist().inv_cdf
for baseline in [.006, .012]:
    n = 2*baseline*(1-baseline)*((z(.975)+z(.8))/.005)**2
    print(baseline, "planning estimate per arm", ceil(n))
assert verdict(control,cue,incident=False,complete=True)=="revise destination safety"
assert verdict(control,cue,incident=True,complete=False)=="stop and investigate"
assert verdict(control,Arm(2000,1360,0),incident=False,complete=True)=="hold for evidence"
assert verdict(control,cue,incident=False,complete=False)=="hold for evidence"
