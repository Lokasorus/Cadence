import nbformat as nb
from nbclient import NotebookClient
from metric import counts

def execute(lines,name):
    doc = nb.v4.new_notebook(cells=[
        nb.v4.new_markdown_cell("Weekly learners by minimum focused seconds"),
        *[nb.v4.new_code_cell(x) for x in lines]])
    NotebookClient(doc,timeout=30,kernel_name="python3").execute()
    nb.write(doc,name)
    return doc.cells[-1].outputs[0].text.strip()

setup = "from metric import counts"
compute = "report = counts(cut)"
show = "print(cut,report)"
stale = execute([setup,"cut=300",compute,"cut=601",show],"stale.ipynb")
fresh = execute([setup,"cut=601",compute,show],"executed.ipynb")
print("stale",stale)
print("fresh",fresh)
assert counts(300)==[3,4,2] and counts(601)==[1,1,1]
assert fresh==f"601 {counts(601)}" and stale!=fresh
assert counts(901)==[0,0,0]
