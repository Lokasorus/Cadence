"""Offline policy model for a hypothetical feature. No device or journal access."""
from dataclasses import dataclass

@dataclass(frozen=True)
class Location:
    chapter: str
    revision: int
    section: str
    away_hours: int

def offer(saved,chapter,revision,sections,complete=False,enabled=True):
    if not enabled or complete or saved is None or len(sections)<8:
        return None
    if not 24<=saved.away_hours<=720:
        return None
    if (chapter,revision)!=(saved.chapter,saved.revision):
        return None
    if not saved.section or sections.count(saved.section)!=1:
        return None
    return saved.section

def choose(action,target):
    if action=="continue" and target is not None:
        return ("section",target)
    if action=="outline":
        return ("outline",None)
    return ("ordinary",None)
