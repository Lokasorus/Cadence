from bi import model,select,metrics

events,people,days = model()
assert (len(events),len(people),len(days))==(16,6,21)
for d in days[::7]:
    amounts = [metrics(select(events,people,days,d["day"],device))[1]
               for device in ["mobile","desktop"]]
    print(d["day"],amounts,sum(amounts))
target = select(events,people,days,"2026-05-11","desktop")
assert [r["eid"] for r in target]==["E09","E11","E12"]
assert metrics(target)[1]==1321 and metrics(events)[1]==6790
for broken in [people+people[:1],people[:-1]]:
    try:
        select(events,broken,days)
    except ValueError as e:
        print(e)
    else:
        raise AssertionError("invalid learner dimension")
