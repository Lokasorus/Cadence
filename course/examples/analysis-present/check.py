from bi import model,select,metrics

events,people,days = model()
from pathlib import Path
def line(label,device=None):
    pair = [metrics(select(events,people,days,d,device))
            for d in ["2026-05-11","2026-05-18"]]
    a,b = pair
    delta = f"{(b[3]-a[3])/a[3]:+.0%}" if a[3] else "undefined"
    return f"{label} | {a[3]} | {b[3]} | {delta} | {a[0]} to {b[0]}"
overview = line("All")
desktop = line("Desktop","desktop")
mobile = line("Mobile","mobile")
assert overview=="All | 4 | 2 | -50% | 5 to 5"
assert desktop.startswith("Desktop | 2 | 0") and mobile.startswith("Mobile | 2 | 2")
assert line("All")==overview and desktop!=overview
text = "\n".join(["Synthetic signup devices, May 2026 UTC",
                  "Scope | May 11 | May 18 | Change | Accepted events",
                  overview,desktop,mobile,
                  "Active means at least one event of 300 or more accepted seconds.",
                  "The telemetry owner will inspect unresolved timing errors."])
Path("brief.txt").write_text(text,encoding="utf-8")
print(text)
