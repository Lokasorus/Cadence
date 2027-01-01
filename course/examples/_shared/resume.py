"""Fictional study observations for the Cadence product case. No device access.
Each row describes one distinct person's first eligible return to a long lesson.
find_s is elapsed time to reach their intended section, not time spent reading.
focus_s is verified focused seconds there inside the first 120 seconds.
"""
def observations():
    sample = [
        ("P1","continue","scan",45,65,False),
        ("P2","continue","scan",80,35,False),
        ("P3","continue","scan",105,10,True),
        ("P4","continue","outline",18,85,False),
        ("P5","continue","scan",72,38,True),
        ("P6","continue","scan",54,60,False),
        ("P7","review","outline",12,80,False),
        ("P8","review","search",22,70,False)]
    keys = ["person","intent","method","find_s","focus_s","revised"]
    return [dict(zip(keys,row)) for row in sample]

def resumed(row):
    find,focus = row["find_s"],row["focus_s"]
    if not (0<=find<=120 and 0<=focus<=120-find):
        raise ValueError("invalid time budget")
    return focus>=60
