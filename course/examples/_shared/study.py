"""Synthetic Cadence extract. UTC interval [2026-05-04, 2026-05-25).
Dates in May use day numbers in the compact seeds. Money is absent here.
Learners: one signup per uid. Sessions: one opening per sid with UTC start.
Events: one logical observation per eid, potentially redelivered.
Tasks: one assigned title per tid. Experiments: one arm per eligible learner.
"""
from datetime import datetime, timedelta, timezone
from random import Random

SEED = 42
START = datetime(2026,5,4,tzinfo=timezone.utc)
END = START + timedelta(days=21)

def day(n):
    return START.replace(day=n).date().isoformat()

def extract():
    learners = [dict(uid=f"L{i}",joined=day(n),device=device)
                for i,(n,device) in enumerate([
                    (4,"mobile"),(4,"desktop"),(5,"mobile"),
                    (6,"mobile"),(11,"desktop"),(18,"mobile")],1)]
    # Day, UTC hour:minute, learner number, focused seconds.
    points = [
        (4,"09:00",1,600), (4,"11:00",1,300), (5,"08:00",2,420),
        (6,"10:00",3,120), (8,"15:00",4,900), (10,"20:00",2,60),
        (11,"09:00",1,360), (12,"07:00",3,600), (12,"12:00",5,300),
        (14,"09:00",4,None), (15,"09:00",5,720), (17,"20:00",2,301),
        (18,"09:00",3,240), (18,"11:00",6,500), (20,"08:00",1,420),
        (21,"12:00",2,86400), (22,"09:00",6,650), (24,"20:00",5,299)]
    sessions, events = [], []
    for i,(n,clock,user,seconds) in enumerate(points,1):
        sid = f"S{i:02}"
        sessions.append(dict(sid=sid,uid=f"L{user}",started=day(n)+"T"+clock+":00Z"))
        events.append(dict(eid=f"E{i:02}",sid=sid,kind="study",seconds=seconds))
    events += [events[0].copy(),dict(eid="E19",sid="S01",kind="open",seconds=0),
               dict(eid="E20",sid="S99",kind="study",seconds=500)]
    tasks = [dict(tid=f"T{i}",uid=f"L{u}",title=t,done=done)
             for i,(u,t,done) in enumerate([(1,"Grid",1),(1,"Flex",0),
                 (2,"Joins",1),(3,"Pods",1),(4,"Queues",0),(5,"Charts",1)],1)]
    arms = ["A","B"]*3
    Random(SEED).shuffle(arms)
    experiments = [dict(uid=x["uid"],arm=arm,assigned=x["joined"])
                   for x,arm in zip(learners,arms)]
    return dict(learners=learners,sessions=sessions,events=events,
                tasks=tasks,experiments=experiments)
