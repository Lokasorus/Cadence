{"id": "analysis-notebook", "p": "analysis", "g": "Data analysis", "module": "Python for analysts", "title": "Notebooks scripts and reproducibility", "level": "Beginner", "tags": ["Make the result survive a fresh notebook kernel", "Python for analysts"], "prerequisites": "Python functions, modules and files", "related": ["analysis-audit", "analysis-weekly-query"], "sources": {"Executing notebooks — nbclient": "https://nbclient.readthedocs.io/en/latest/client.html", "Python API for working with notebook files — nbformat 5.11 documentation": "https://nbformat.readthedocs.io/en/latest/api.html", "The Jupyter Notebook — Jupyter Notebook 7.7.0 documentation": "https://jupyter-notebook.readthedocs.io/en/stable/notebook.html", "Executing notebooks — nbconvert 7.18.0 documentation": "https://nbconvert.readthedocs.io/en/latest/execute_api.html"}, "date": "2027-01-01", "project": true}

## Make the result survive a fresh notebook kernel

An analyst changes the minimum study duration from 300 to 601 seconds. The notebook heading now says 601, but the weekly table still reads 3, 4 and 2. The author reran the cell that displays the old list without rerunning the calculation. A notebook stores code, narrative and outputs together. The kernel, a process that executes code, also retains live variables in the order cells were run.

A script executed in a fresh process normally starts without those interactive variables. Put the calculation in a function with explicit arguments. Use the notebook to explain the question and call that function. Verify the whole document from a clean kernel, then compare its output with a script invocation and a small hand calculation.

## Make the dependency chain visible

The lab builds a Jupyter notebook using nbformat, the Python library for notebook documents. Its first code cell imports the function and declares the cutoff. The second computes the counts. The last prints them. NotebookClient executes those cells in order. Inspect `executed.ipynb` in a notebook viewer or as JSON after the test. The lab also builds a second version that changes a parameter after calculating the answer.

The diagram shows the dependency that an interactive edit can break. Restarting clears old variables. A test of the numerical result is still essential because a notebook can execute successfully in the wrong logical order.

```dot
"cut = 300" -> "Compute counts" [label="uses 300"]
"Compute counts" -> "3, 4, 2" [label="saved result"]
"cut = 601" -> "Recompute" [label="required"]
"Recompute" -> "1, 1, 1" [label="fresh result"]
```

## Worked example

At 601 seconds week one retains only E05 with 900 seconds. Week two retains E11 at 720. Week three retains E17 at 650. That gives one learner per week. Both 600-second events are outside the new rule. With a threshold of 600 exactly they would also qualify.

The broken version assigns 300, computes the counts, changes the label to 601 and prints the earlier result. A top-to-bottom run still emits a misleading table because the update is in the wrong place. The check below detects the disagreement and verifies the corrected ordering in a separate kernel.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-notebook` and add `study.py`, `clean.py` from `course/examples/_shared`. Use a fresh Python 3.12 environment. Install `python -m pip install nbformat==5.11.1 nbclient==0.11.0 ipykernel==7.4.0`. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
stale 601 [3, 4, 2]
fresh 601 [1, 1, 1]
```

## Reading the result

Run `python metric.py` to compare the standalone result with the fresh line. If the kernel cannot import the module, check its working directory and interpreter against the environment holding the files. Run from the staged directory and ensure the python3 kernel uses the same environment. Delete both generated notebooks with the temporary copy when finished.

Keep the fixture version, time zone, cutoff and dependencies with any exported findings. A seed controls a random draw under a given implementation. It cannot freeze changing source data or repair a stale cell.

## Interview questions

### Why can two identical notebooks display different answers?

Live kernels can have different execution histories or environments. Execute in clean kernels against the same frozen inputs and compare a known result.

### Does Restart and Run All prove correctness?

It catches hidden state dependencies. The stale example still runs successfully. Independently verify that labels, inputs and calculated values agree.

### How would you automate this review?

Run trusted notebooks in a disposable environment, test parameter boundaries and compare important outputs with a separate calculation. Keep exploratory scratch work outside the published execution path.

## Revision

Keep parameters upstream. Extract pure calculations where possible. Restart and execute every cell. Compare the saved result with a known boundary case.
