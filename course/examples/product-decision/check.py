from release import Arm, control, cue, interval, verdict

def recommend(a,b,*,feasible=True,incident=False,complete=True):
    gate = verdict(a,b,incident=incident,complete=complete)
    if gate == "revise destination safety":
        return "revise within budget" if feasible else "stop proposal"
    return gate

for metric in ["success","wrong"]:
    low, change, high = interval(control,cue,metric)
    print(metric, "projected change",round(4000*change),
          "range",round(4000*low),round(4000*high))
print(recommend(control,cue))
assert recommend(control,cue)=="revise within budget"
assert recommend(control,cue,feasible=False)=="stop proposal"
assert recommend(control,cue,complete=False)=="hold for evidence"
assert recommend(control,cue,incident=True)=="stop and investigate"
safer = Arm(2000,1360,10)
assert recommend(control,safer)=="review next stage"
assert recommend(control,Arm(2000,1200,10))=="reconsider value"
