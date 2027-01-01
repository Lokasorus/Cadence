"""Build immutable, per-language Linux initramfs images from pinned Alpine packages."""
import gzip, hashlib, io, json, os, shutil, stat, sys, tarfile, urllib.request
from pathlib import Path

ROOT=Path(__file__).resolve().parent
CACHE=Path(os.environ.get("CADENCE_VM",ROOT/".cache")).resolve()
BASE="https://dl-cdn.alpinelinux.org/alpine/v3.22/"

def fetch(name,digest):
    p=CACHE/Path(name).name
    if not p.is_file():
        with urllib.request.urlopen(BASE+name,timeout=180) as response, p.with_suffix(".part").open("wb") as out:
            shutil.copyfileobj(response,out)
        p.with_suffix(".part").replace(p)
    if hashlib.file_digest(p.open("rb"),"sha256").hexdigest()!=digest:
        raise ValueError("Unexpected package digest "+p.name)
    return p

def entry(out,path,mode,content=b""):
    name=path.encode()+b"\0"
    vals=[out.tell()//4+1,mode,0,0,1,0,len(content),0,0,0,0,len(name),0]
    out.write(b"070701"+b"".join(("%08x"%v).encode() for v in vals)+name)
    out.write(b"\0"*(-out.tell()%4))
    out.write(content)
    out.write(b"\0"*(-out.tell()%4))

def finish(out):
    entry(out,"TRAILER!!!",0)
    out.write(b"\0"*(-out.tell()%512))

def build(paths,lang):
    seen=set()
    def folder(s):
        if s and s not in seen:
            if '/' in s:folder(s.rsplit('/',1)[0])
            entry(out,s,stat.S_IFDIR|0o755)
            seen.add(s)
    with (CACHE/(lang+".cpio")).open('wb') as out:
        for name in ["proc","dev","work","tmp","sys","etc","run","bin","usr/bin","lib"]:
            folder(name)
        for p in paths:
            if p.name.startswith(("g++-","gcc-","musl-dev-","libstdc++-dev-","binutils-","isl25-","mpfr4-","mpc1-","gmp-")) and lang!="cpp":continue
            if p.name.startswith("openjdk") and lang!="java":continue
            with gzip.open(p) as raw, tarfile.open(fileobj=raw,mode="r|",ignore_zeros=True) as archive:
                for t in archive:
                    n=t.name.rstrip("/")
                    if n.startswith((".","/","usr/share/doc","usr/share/man","usr/share/locale","usr/share/info")) or "/../" in n or n in seen:continue
                    if t.isdir():folder(n);continue
                    if '/' in n:folder(n.rsplit('/',1)[0])
                    if t.issym() or t.islnk():
                        entry(out,n,stat.S_IFLNK|0o777,(("/" if t.islnk() else "")+t.linkname).encode())
                    elif t.isfile():
                        entry(out,n,stat.S_IFREG|(t.mode&0o755),archive.extractfile(t).read())
                    else:continue
                    seen.add(n)
        if "bin/sh" not in seen:entry(out,"bin/sh",stat.S_IFLNK|0o777,b"busybox")
        finish(out)
    print("Built",lang,len(seen),flush=True)

if __name__=="__main__":
    CACHE.mkdir(parents=True,exist_ok=True)
    lock=json.loads((ROOT/"packages.json").read_bytes())
    paths=[fetch(k,h) for k,h in lock.items()]
    for lang in sys.argv[1:] or ("python","cpp","java"):
        build([p for p in paths if p.suffix==".apk"],lang)
