from study import extract
from clean import clean

def counts(cut):
    rows,_ = clean(extract())
    return [len({r["uid"] for r in rows if r["week"]==w and r["seconds"]>=cut})
            for w in [1,2,3]]

if __name__=="__main__":
    print(601,counts(601))
