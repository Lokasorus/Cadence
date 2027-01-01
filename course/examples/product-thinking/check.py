from resume import observations,resumed

rows = observations()
successes = [r["person"] for r in rows if resumed(r)]
print("arrived",sum(r["find_s"]<=120 for r in rows))
print("resumed",successes,f"{len(successes)/len(rows):.1%}")
assert successes==["P1","P4","P6","P7","P8"]
assert resumed(dict(find_s=60,focus_s=60))
assert not resumed(dict(find_s=60,focus_s=59))
try:
    resumed(dict(find_s=90,focus_s=60))
except ValueError as e:
    print(e)
else:
    raise AssertionError("impossible observation")
