from bi import model,select,metrics

events,people,days = model()
def luminance(hexcode):
    def linear(v):
        return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
    channels = [linear(int(hexcode[i:i+2],16)/255) for i in [0,2,4]]
    return sum(w*c for w,c in zip([.2126,.7152,.0722],channels))

def ratio(a,b):
    x,y = sorted([luminance(a),luminance(b)])
    return (y+.05)/(x+.05)
for ink in ["174665","AAAAAA"]:
    print(ink,round(ratio(ink,"FFFFFF"),2))
assert ratio("174665","FFFFFF")>=4.5>ratio("AAAAAA","FFFFFF")
def describe(current,prior):
    diff = current-prior
    change = f"{diff/prior:+.0%}" if prior else "no percentage baseline"
    return f"{current} active learners, change {diff:+d}, {change}"
weekly = [metrics(select(events,people,days,d["day"]))[-1] for d in days[::7]]
print(describe(weekly[2],weekly[1]))
print(describe(2,0))
assert weekly==[3,4,2]
