from release import control, cue, verdict

def stage(ready, result, approved):
    if result == "stop and investigate":
        return "disable and preserve evidence"
    if not ready or result != "review next stage" or not approved:
        return "ordinary reader"
    return "limited canary"

def enabled(stage_name, issued, now, same_boot, permitted, valid):
    return (stage_name == "limited canary" and same_boot and permitted
            and valid and 0 <= now-issued < 10)

actual = verdict(control,cue,incident=False,complete=True)
print("study",stage(True,actual,True))
assert stage(True,actual,True) == "ordinary reader"
rehearsal = stage(True,"review next stage",True)
for minute in [99,104,109,110]:
    print(minute,enabled(rehearsal,100,minute,True,True,True))
assert not enabled(rehearsal,100,110,True,True,True)
assert enabled(rehearsal,100,109,True,True,True)
assert not enabled(rehearsal,100,104,True,False,True)
assert not enabled(rehearsal,100,104,True,True,False)
assert not enabled(rehearsal,100,104,False,True,True)
assert stage(False,"review next stage",True) == "ordinary reader"
assert stage(True,"stop and investigate",True).startswith("disable")
