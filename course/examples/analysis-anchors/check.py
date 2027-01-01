from activity import export
import csv

rows = export('.')
limits = [300,420,600]
def line(w):
    return [sum(r["week"]==w and r["seconds"]>=limit for r in rows)
            for limit in limits]

grid = [line(w) for w in [1,2,3]]
locked = [line(1) for w in [1,2,3]]
for w,cells in enumerate(grid,1):
    print(w,cells,"loss",cells[0]-cells[1])
    assert cells==sorted(cells,reverse=True)
assert grid==[[4,3,2],[5,2,2],[3,3,1]]
print("fixed header error",locked[1],"expected",grid[1])
assert locked[0]==grid[0] and locked[-1]!=grid[-1]
