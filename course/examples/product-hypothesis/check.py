from resume import observations,resumed

rows = observations()
def scenario(r,saved,share):
    if saved<0 or not 0<=share<=1:
        raise ValueError("assumption outside range")
    recovered = min(saved,r["find_s"]) if r["intent"]=="continue" else 0
    return dict(r,find_s=r["find_s"]-recovered,
                focus_s=r["focus_s"]+int(recovered*share))
for share in [0,.5,1]:
    improved = [r["person"] for r in rows
                if not resumed(r) and resumed(scenario(r,30,share))]
    print(share,improved)
assert scenario(rows[1],30,.5)["focus_s"]==50
assert not resumed(scenario(rows[2],30,1))
assert scenario(rows[6],30,1)==rows[6]
try:
    scenario(rows[0],30,2)
except ValueError as e:
    print(e)
else:
    raise AssertionError("impossible time conversion")
