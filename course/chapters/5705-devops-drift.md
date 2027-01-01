{"id": "devops-drift", "p": "devops", "g": "DevOps and testing", "module": "Continuous delivery and infrastructure", "title": "State review and drift detection", "level": "Intermediate", "tags": ["Distinguish a source edit from drift in a managed file", "Continuous delivery and infrastructure"], "prerequisites": "Terraform plans and file operations", "related": ["devops-terraform", "devops-reproducible"], "sources": {"State | Terraform | HashiCorp Developer": "https://developer.hashicorp.com/terraform/language/state/purpose", "Use refresh-only mode to sync Terraform state | Terraform | HashiCorp Develope": "https://developer.hashicorp.com/terraform/tutorials/state/refresh", "terraform plan command reference | Terraform | HashiCorp Developer": "https://developer.hashicorp.com/terraform/cli/commands/plan", "terraform show command reference | Terraform | HashiCorp Developer": "https://developer.hashicorp.com/terraform/cli/commands/show", "Terraform Registry": "https://registry.terraform.io/providers/hashicorp/local/latest/docs/resources/file", "terraform-provider-local/docs/resources/file.md at main · hashicorp/terraform-": "https://github.com/hashicorp/terraform-provider-local/blob/main/docs/resources/file.md"}, "date": "2027-01-01", "project": true}

## Distinguish a source edit from drift in a managed file

The planner's configuration is committed with two replicas. An operator edits the generated file directly to request three. The next infrastructure run proposes a change even though the repository is unchanged. To explain this, compare three sources of information. Configuration states the desired value. Terraform state associates a resource address with a managed object and recorded attributes. The provider observes the current object during refresh.

Drift is a change outside the normal management process that causes the observed object to differ from recorded state. A code edit can also produce a nonempty plan without any drift. Inspect what changed and who owns the desired value before deciding how to proceed. A recent manual repair might be important evidence about a production incident.

## Create a controlled discrepancy

Use the local file provider in a fresh temporary folder. Its single resource writes a tiny synthetic planner setting. A first apply records the object. An immediate detailed plan should return zero because the file matches. Then change just the file contents, leaving the Terraform source intact. Ask for a refresh-only plan before creating an ordinary plan.

The diagram separates observation from remediation. A refresh-only plan describes the state adjustment that would reflect the observed world. An ordinary plan also considers the declared configuration. Neither plan command should rewrite the modified file. This provider may treat a content mismatch as the disappearance of the original file and propose creation. Other providers may describe an in-place update.

```dot
"Desired two" -> "Local apply"
"Local apply" -> "File and state agree"
"File and state agree" -> "Manual edit to three"
"Manual edit to three" -> "Refresh-only review"
"Manual edit to three" -> "Normal plan"
"Normal plan" -> "Restore two" [label="if authorized"]
```

## Worked example

Start with `replicas=2`. Change the file to `replicas=3`. The stored configuration still declares two. An ordinary plan now includes a proposed action whose after value is two. Verify the actual file is still three after reviewing the plan. This exercise deliberately stops there. Removing the temporary lab discards both versions and its local state.

The code below applies only its own freshly planned local_file resource after checking the resource type, address and intended destination. Run it with the supplied unmodified configuration. In a real review, decide whether the new setting is desired. If so, capture it in reviewed configuration. Otherwise review the corrective plan and arrange a controlled restoration.

## Implementation

Use a fresh copy of `course/examples/devops-drift` or save all listed files with their relative paths in an empty directory. Use Terraform 1.14.3 and access to the official HashiCorp local provider 2.9.1. No cloud credentials or remote backend are needed. The wrapper creates an isolated directory and cleans it automatically. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
baseline matches
observed replicas=3 proposed replicas=2
```

## Reading the result

The no-change baseline eliminates constant churn before the deliberate edit. Parsing the drift section shows an observed resource change. Reading the normal plan identifies the desired replacement. Checking the file after planning demonstrates that review and repair are separate operations.

A missing file on a different developer machine can look like drift because this provider manages a local path. Keep lab state and its managed folder together. On shared infrastructure control state access, serialize changes and preserve backups. Never assume a state file or JSON plan is safe to publish.

## Interview questions

### Why keep state when configuration is already in Git?

The configuration describes intended resources. State links those declarations to actual managed objects. A new checkout without the right state can make unsafe proposals.

### Will refresh-only restore the declared value?

It proposes recording current reality. A separate ordinary plan is needed to reconcile the configuration. Decide which value is authoritative first.

### How should a team handle an emergency manual change?

Record the intervention, compare observed and intended behavior and review its impact. Either incorporate it in code or schedule a correction. A blind automated reversal can undo a necessary mitigation.

## Revision

Compare source, recorded state and observed reality. Confirm a clean baseline. Inspect drift and proposed actions separately. Keep state private.
