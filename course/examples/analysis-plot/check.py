import pandas as pd
from study import extract
from clean import clean

data = extract()
rows,issues = clean(data)
frame = pd.DataFrame(rows)
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import seaborn as sns
from pathlib import Path

active = (frame.loc[frame.seconds.ge(300)].groupby("week").uid.nunique()
          .reindex([1,2,3],fill_value=0))
plot = pd.DataFrame({"Monday":["May 4","May 11","May 18"],"Learners":active.tolist()})
assert plot.Monday.is_unique and plot.Learners.tolist()==[3,4,2]
print("event share",round(frame.loc[frame.week.eq(1),"seconds"].ge(300).mean(),3))
sns.set_theme(style="whitegrid")
fig,ax = plt.subplots(figsize=(6,4),layout="constrained")
sns.barplot(data=plot,x="Monday",y="Learners",order=plot.Monday.tolist(),
            estimator="sum",errorbar=None,color="#12605b",width=.58,ax=ax)
ax.set(ylim=(0,5),yticks=range(6),xlabel="Week starting in May 2026 (UTC)",
       ylabel="Distinct learners")
ax.set_title("Learners with a study event of at least 5 minutes",loc="left",fontsize=13)
ax.bar_label(ax.containers[0],padding=3,fmt="%.0f")
sns.despine(ax=ax)
heights = [int(p.get_height()) for p in ax.patches]
print("bars",heights)
assert heights==[3,4,2] and ax.get_ylim()[0]==0
fig.savefig("weekly.png",dpi=160)
plt.close(fig)
image = plt.imread(Path("weekly.png"))
print("image",image.shape[:2])
assert image.shape[:2]==(640,960)
