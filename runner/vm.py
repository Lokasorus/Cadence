"""Single-use QEMU guest. No shared directories, external disks or network adapters."""
from image import CACHE, ROOT, entry, finish
import tempfile,subprocess,os,shutil,json,re,base64
from pathlib import Path
INIT=b"""#!/bin/sh
export PATH=/bin:/usr/bin:/usr/sbin:/sbin
/bin/busybox mount -t proc proc /proc
/bin/busybox mount -t sysfs sysfs /sys
/bin/busybox mount -t devtmpfs devtmpfs /dev
/bin/busybox mount -t tmpfs -o size=48m,nr_inodes=1024 tmpfs /work
/bin/busybox mount -t tmpfs -o size=32m,nr_inodes=1024 tmpfs /tmp
/bin/busybox chown 2000:2000 /work /tmp
echo 'root:x:0:0:root:/:/bin/sh' > /etc/passwd
echo 'student:x:2000:2000:student:/work:/bin/sh' >> /etc/passwd
export HOME=/work LANG=C.UTF-8
/usr/bin/python3 -I -S -B /guest.py
/bin/busybox poweroff -f
"""
def run_job(lang,files,inputs):
    if lang not in ["python","java","cpp"]:raise ValueError()
    exe=os.environ.get("CADENCE_QEMU") or shutil.which("qemu-system-x86_64")
    if not exe:raise RuntimeError("QEMU unavailable")
    data=json.dumps(dict(lang=lang,files=files,inputs=inputs)).encode()
    with tempfile.TemporaryDirectory(prefix="cadence-job-") as temp:
        root=Path(temp)
        with (root/"session.img").open("wb") as out:
            with (CACHE/(lang+".cpio")).open("rb") as source:shutil.copyfileobj(source,out)
            entry(out,"init",0o100755,INIT)
            entry(out,"guest.py",0o100400,(ROOT/"guest.py").read_bytes())
            entry(out,"job",0o100400,data)
            finish(out)
        cmd=[exe,"-no-user-config","-nodefaults","-display","none","-no-reboot","-nic","none","-monitor","none","-serial","stdio",
             "-accel","tcg","-cpu","max","-m","1024","-smp","1","-kernel",str(CACHE/"vmlinuz-virt"),"-initrd","session.img",
             "-append","console=ttyS0 quiet loglevel=3 panic=-1 random.trust_cpu=on rdinit=/init"]
        if (Path(exe).parent/"share/bios.bin").is_file():cmd.extend(["-L",str(Path(exe).parent/"share")])
        result=subprocess.run(cmd,cwd=root,stdin=subprocess.DEVNULL,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=115)
        match=re.search(rb'CADENCE_RESULT:([A-Za-z0-9+/=]+)',result.stdout)
        if not match:raise RuntimeError(result.stdout[-1400:])
        return json.loads(base64.b64decode(match[1]))
