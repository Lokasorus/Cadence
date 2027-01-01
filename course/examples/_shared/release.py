"""Synthetic four-week study. Each learner contributes one binary flag per metric."""
from dataclasses import dataclass
from statistics import NormalDist
from math import sqrt

@dataclass(frozen=True)
class Arm:
    n: int
    success: int
    wrong: int

    def __post_init__(self):
        if any(type(x) is not int or not 0 <= x <= self.n
               for x in (self.n, self.success, self.wrong)) or not self.n:
            raise ValueError("invalid count")

control = Arm(2000, 1200, 12)
cue = Arm(2000, 1360, 24)

def interval(a, b, metric):
    def components(arm):
        count = getattr(arm, metric)
        if min(count, arm.n - count) < 10:
            raise ValueError("sparse counts need another interval")
        rate = count / arm.n
        return rate, rate * (1 - rate) / arm.n
    pa, va = components(a)
    pb, vb = components(b)
    delta = pb - pa
    margin = NormalDist().inv_cdf(.975) * sqrt(va + vb)
    return delta - margin, delta, delta + margin

def verdict(a, b, *, incident, complete):
    if incident:
        return "stop and investigate"
    if not complete or a.n != 2000 or b.n != 2000:
        return "hold for evidence"
    try:
        lower = interval(a, b, "success")[0]
        upper = interval(a, b, "wrong")[2]
    except ValueError:
        return "hold for evidence"
    if upper >= .005:
        return "revise destination safety"
    if lower <= .03:
        return "reconsider value"
    return "review next stage"
