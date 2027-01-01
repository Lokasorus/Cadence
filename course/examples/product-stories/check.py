from suggestion import Location,offer,choose
from dataclasses import replace
sections = ["intro","keys","join","example","duplicates","test","plan","review"]
saved = Location("orders",2,"duplicates",48)
for hours,expected in [(23,None),(24,"duplicates"),(720,"duplicates"),(721,None)]:
    location = replace(saved,away_hours=hours)
    target = offer(location,"orders",2,sections)
    print(hours,target)
    assert target==expected
cases = [
    ("continue","duplicates",("section","duplicates")),
    ("dismiss","duplicates",("ordinary",None)),
    ("outline","duplicates",("outline",None)),
    ("continue",None,("ordinary",None))]
for action,key,expected in cases:
    assert choose(action,key)==expected
assert offer(saved,"orders",2,sections,complete=True) is None
assert offer(saved,"orders",2,sections[:-1]) is None
assert offer(saved,"orders",2,sections+["duplicates"]) is None
print("action cases",len(cases))
