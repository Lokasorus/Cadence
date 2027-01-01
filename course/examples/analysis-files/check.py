from io import StringIO
import pandas as pd
from study import extract
types = {"eid":"string","sid":"string","kind":"string","seconds":"Int64"}
raw = pd.DataFrame(extract()["events"]).astype(types)
raw.to_csv("events.csv",index=False,na_rep="MISSING")
raw.to_json("events.jsonl",orient="records",lines=True)
raw.to_parquet("events.parquet",index=False,engine="pyarrow")
files = {
    "csv":pd.read_csv("events.csv",dtype=types,keep_default_na=False,
                      na_values={"seconds":["MISSING"]}),
    "json":pd.read_json("events.jsonl",orient="records",lines=True,dtype=types),
    "parquet":pd.read_parquet("events.parquet",engine="pyarrow")
}
for name,table in files.items():
    pd.testing.assert_frame_equal(raw,table)
    print(name,len(table),int(table.seconds.count()),table.eid.nunique())
    assert pd.isna(table.at[9,"seconds"])
part = pd.read_parquet("events.parquet",columns=["eid"])
assert part.shape==(21,1)
sample = "key\n0007\n"
unsafe = str(pd.read_csv(StringIO(sample)).iloc[0,0])
safe = pd.read_csv(StringIO(sample),dtype={"key":"string"}).iloc[0,0]
print("inferred",unsafe,"declared",safe)
assert unsafe=="7" and safe=="0007"
