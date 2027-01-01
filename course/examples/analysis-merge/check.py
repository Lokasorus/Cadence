import pandas as pd
from study import extract
from clean import clean

data = extract()
rows,issues = clean(data)
frame = pd.DataFrame(rows)
people = pd.DataFrame(data["learners"])
def attach(events,users):
    if events.uid.isna().any() or users.uid.isna().any():
        raise ValueError("missing key")
    out = events.merge(users[["uid","device"]],on="uid",how="left",
                       validate="many_to_one",indicator=True)
    lost = out.loc[out["_merge"]!="both","eid"].tolist()
    if lost:
        raise ValueError(sorted(lost))
    assert out.eid.is_unique and out.seconds.sum()==events.seconds.sum()
    return out.drop(columns="_merge")

ok = attach(frame,people)
print("accepted",len(ok),int(ok.seconds.sum()))
twice = pd.concat([people,people.iloc[:1]],ignore_index=True)
bad = frame.merge(twice,on="uid",how="left")
print("unchecked",len(bad),int(bad.seconds.sum()))
assert len(bad)==20 and bad.seconds.sum()==8470
for case in [twice,people.iloc[:-1],people.assign(uid=None)]:
    try:
        attach(frame,case)
    except pd.errors.MergeError:
        print("duplicate dimension")
    except ValueError as e:
        print("coverage",e)
    else:
        raise AssertionError("bad data accepted")
