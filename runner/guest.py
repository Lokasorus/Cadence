"""Runs exclusively as the guest supervisor in an ephemeral Linux machine."""
import json, os, resource, signal, subprocess, tempfile, base64
from pathlib import Path

def run(cmd,stdin="",compile=False):
    def limit():
        for key,val in [
            (resource.RLIMIT_NPROC,48),(resource.RLIMIT_NOFILE,64),
            (resource.RLIMIT_FSIZE,8<<20),(resource.RLIMIT_CORE,0),
            (resource.RLIMIT_AS,800<<20),(resource.RLIMIT_CPU,35 if compile else 6)]:
            resource.setrlimit(key,(val,val))
        os.setgroups([])
        os.setgid(2000);os.setuid(2000)
    with tempfile.TemporaryFile() as out, tempfile.TemporaryFile() as err:
        p=subprocess.Popen(cmd,stdin=subprocess.PIPE,stdout=out,stderr=err,preexec_fn=limit,start_new_session=True)
        try:
            p.communicate(stdin.encode(),timeout=40 if compile else 9)
        except subprocess.TimeoutExpired:
            return dict(error="Time limit exceeded")
        finally:
            try:os.killpg(p.pid,signal.SIGKILL)
            except ProcessLookupError:pass
            p.wait()
        err.seek(0);out.seek(0)
        if p.returncode:return dict(error=err.read(1200).decode(errors="replace") or "Program exited with status "+str(p.returncode))
        data=out.read(8001)
        if len(data)>8000:return dict(error="Output limit exceeded")
        return dict(output=data.decode(errors="replace"))

def main():
    job=json.loads(Path("/job").read_bytes())
    os.chdir("/work")
    for name,code in job["files"].items():
        Path(name).write_text(code)
    java="/usr/lib/jvm/java-17-openjdk/bin/"
    jflags=["-Xmx96m","-Xms8m","-XX:CompressedClassSpaceSize=32m","-XX:ReservedCodeCacheSize=32m","-XX:+UseSerialGC","-XX:ActiveProcessorCount=1","-XX:-UsePerfData","-XX:-UseContainerSupport","-XX:TieredStopAtLevel=1"]
    commands={
       "cpp":(["g++","-std=c++17","-O1","main.cpp","-o","main"],["./main"]),
       "python":(None,["python3","-B","-S","main.py"]),
       "java":([java+"javac",*["-J"+f for f in jflags],"Main.java"],[java+"java",*jflags,"Main"])}
    compiler,program=commands[job["lang"]]
    if compiler:
        result=run(compiler,compile=True)
        if "error" in result:return {"compile":result["error"]}
    return {"cases":[run(program,s) for s in job["inputs"]]}

try:
    result=main()
except Exception as e:
    result={"unavailable":type(e).__name__+" "+str(e)[:100]}
print("CADENCE_RESULT:"+base64.b64encode(json.dumps(result).encode()).decode(),flush=True)
