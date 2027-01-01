from suggestion import Location,offer,choose
from dataclasses import replace
sections = ["intro","keys","join","example","duplicates","test","plan","review"]
saved = Location("orders",2,"duplicates",48)
def test(location=saved,version=2,keys=sections,enabled=True):
    return offer(location,"orders",version,keys,enabled=enabled)
target = test()
for action in ["continue","outline","dismiss"]:
    print(action,choose(action,target))
assert test(version=3) is None and test(None) is None
assert test(keys=sections+["duplicates"]) is None
assert test(replace(saved,chapter="other")) is None
assert test(keys=sections[:7]) is None
assert test(enabled=False) is None
assert choose("continue",test(version=3))==("ordinary",None)
for hours in [23,24,720,721]:
    print(hours,test(replace(saved,away_hours=hours)))
