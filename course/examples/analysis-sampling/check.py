from study import extract
from clean import clean, weekly

data = extract()
from itertools import combinations
from collections import Counter
from fractions import Fraction
from random import Random
from study import SEED

population = [r["uid"] for r in data["learners"]]
active = weekly(data)[2]
def estimate(sample):
    return Fraction(len(set(sample)&active),len(sample)) if sample else None

pairs = list(combinations(population,2))
freq = Counter(estimate(p) for p in pairs)
print("exit",estimate(active),"population",estimate(population))
print([(str(k),freq[k]) for k in sorted(freq)])
assert sum(map(estimate,pairs))/len(pairs) == estimate(population)
draw = Random(SEED).sample(population,2)
print("seeded draw",draw,str(estimate(draw)))
assert estimate([]) is None
excluded = set(population)-active
assert len(excluded)==4
print("unreachable at exit",sorted(excluded))
