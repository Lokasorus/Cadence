import json, os, subprocess, tempfile, shutil
from pathlib import Path
def tf(*args, expected=(0,)):
    env = {k:v for k,v in os.environ.items() if not k.startswith("TF_")}
    env.update(CHECKPOINT_DISABLE="1",TF_IN_AUTOMATION="1")
    result = subprocess.run(["terraform",*args],cwd=work,env=env,
                            capture_output=True,text=True,timeout=25)
    assert result.returncode in expected, result.stderr + result.stdout
    return result

with tempfile.TemporaryDirectory() as work:
    shutil.copy("main.tf",work)
    tf("fmt","-check")
    tf("init","-backend=false","-input=false","-no-color")
    assert json.loads(tf("validate","-json").stdout)["valid"]
    tf("plan","-input=false","-detailed-exitcode","-var=replicas=3",
       "-out=proposal",expected=(2,))
    plan = json.loads(tf("show","-json","proposal").stdout)
    resource, = plan["resource_changes"]
    assert resource["address"] == "terraform_data.planner"
    change = resource["change"]
    assert change["actions"] == ["create"]
    assert change["after"]["input"] == {"name":"planner","replicas":3}
    print(resource["address"],change["actions"][0],change["after"]["input"]["replicas"])
    for value in ["30","2.5","0"]:
        bad = tf("plan","-no-color","-input=false","-var=replicas="+value,expected=(1,))
        assert "one to five whole replicas" in bad.stderr + bad.stdout
        print("rejected",value)
