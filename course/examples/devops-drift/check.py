import json, os, subprocess, tempfile, shutil
from pathlib import Path
def tf(*args, expected=(0,)):
    env = {k:v for k,v in os.environ.items() if not k.startswith("TF_")}
    env.update(CHECKPOINT_DISABLE="1",TF_IN_AUTOMATION="1")
    result = subprocess.run(["terraform",*args],cwd=work,env=env,
                            capture_output=True,text=True,timeout=45)
    assert result.returncode in expected, result.stderr + result.stdout
    return result

with tempfile.TemporaryDirectory() as work:
    shutil.copy("main.tf",work)
    tf("fmt","-check")
    tf("init","-backend=false","-input=false","-no-color")
    assert json.loads(tf("validate","-json").stdout)["valid"]
    tf("plan","-input=false","-out=first")
    initial = json.loads(tf("show","-json","first").stdout)
    record, = initial["resource_changes"]
    assert record["address"] == "local_file.planner"
    assert record["change"]["actions"] == ["create"]
    assert record["change"]["after"]["filename"] == "planner-demo.txt"
    tf("apply","-input=false","first")
    path = Path(work,"planner-demo.txt")
    assert path.read_text() == "replicas=2"
    tf("plan","-detailed-exitcode","-input=false")
    print("baseline matches")
    path.write_text("replicas=3")
    tf("plan","-refresh-only","-detailed-exitcode","-input=false",
       "-out=observation",expected=(2,))
    observation = json.loads(tf("show","-json","observation").stdout)
    assert observation["resource_drift"][0]["address"] == "local_file.planner"
    tf("plan","-detailed-exitcode","-input=false","-out=repair",expected=(2,))
    repair = json.loads(tf("show","-json","repair").stdout)
    change = repair["resource_changes"][0]["change"]
    assert change["after"]["content"] == "replicas=2"
    assert path.read_text() == "replicas=3"
    print("observed",path.read_text(),"proposed",change["after"]["content"])
