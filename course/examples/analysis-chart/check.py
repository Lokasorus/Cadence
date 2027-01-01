from activity import export
import csv

rows = export('.')
from fractions import Fraction
from pathlib import Path
counts = [sum(r["week"]==w for r in rows) for w in [1,2,3]]
def ratio(base):
    a,b = counts[:2]
    if base>=min(counts):
        raise ValueError("hidden column")
    return Fraction(a-base,b-base)

print(counts,ratio(0),ratio(Fraction(24,5)))
assert counts==[6,5,5] and ratio(Fraction(24,5))==6
svg = ['<svg xmlns="http://www.w3.org/2000/svg" width="330" height="230">',
       '<title>Accepted events by week, May 2026 UTC</title>',
       '<rect width="330" height="230" fill="white"/>',
       '<text x="14" y="22">Accepted events by week, May 2026 UTC</text>',
       '<path d="M12 180 H318" stroke="black"/>']
for i,n in enumerate(counts):
    x = 52+105*i
    h = 20*n
    svg.append(f'<rect x="{x-23}" y="{180-h}" width="46" height="{h}" fill="#174665"/>')
    svg.append(f'<text x="{x}" y="{172-h}" text-anchor="middle">{n}</text>')
    svg.append(f'<text x="{x}" y="204" text-anchor="middle">May {4+7*i}</text>')
Path("events.svg").write_text("".join(svg)+"</svg>",encoding="utf-8")
assert sum(20*n for n in counts)==320
