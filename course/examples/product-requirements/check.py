from suggestion import Location,offer,choose
from dataclasses import replace
sections = ["intro","keys","join","example","duplicates","test","plan","review"]
saved = Location("orders",2,"duplicates",48)
def resolve(action,profile,shown,revision,keys):
    current = offer(saved,"orders",revision,keys) if profile=="owner" else None
    return choose(action,current if current==shown else None)

shown = offer(saved,"orders",2,sections)
for version in [2,3]:
    print(version,resolve("continue","owner",shown,version,sections))
assert resolve("continue","owner",shown,2,sections)==("section","duplicates")
assert resolve("continue","other",shown,2,sections)==("ordinary",None)
assert resolve("continue","owner",shown,3,sections)==("ordinary",None)
assert resolve("dismiss","owner",shown,2,sections)==("ordinary",None)
assert resolve("continue","owner","intro",2,sections)==("ordinary",None)
