{"id": "devops-terraform", "p": "devops", "g": "DevOps and testing", "module": "Continuous delivery and infrastructure", "title": "Infrastructure as code with Terraform", "level": "Intermediate", "tags": ["Review an infrastructure proposal before it changes anything", "Continuous delivery and infrastructure"], "prerequisites": "Versioned configuration and command exit codes", "related": ["devops-delivery", "devops-desired-state"], "sources": {"terraform_data resource reference | Terraform | HashiCorp Developer": "https://developer.hashicorp.com/terraform/language/resources/terraform-data", "terraform plan command reference | Terraform | HashiCorp Developer": "https://developer.hashicorp.com/terraform/cli/commands/plan", "terraform validate command reference | Terraform | HashiCorp Developer": "https://developer.hashicorp.com/terraform/cli/commands/validate", "variable block reference for the Terraform configuration language | Terraform ": "https://developer.hashicorp.com/terraform/language/block/variable", "terraform init command reference | Terraform | HashiCorp Developer": "https://developer.hashicorp.com/terraform/cli/commands/init", "terraform fmt command reference | Terraform | HashiCorp Developer": "https://developer.hashicorp.com/terraform/cli/commands/fmt"}, "date": "2027-01-01", "project": true}

## Review an infrastructure proposal before it changes anything

The planner team wants a repeatable way to specify replica counts. A note says to use two instances normally and three during a trial. An operator enters thirty by mistake. Treat the intended configuration as reviewed source. Restrict its input domain and inspect a proposed change before any operation can alter managed resources.

Terraform reads a declarative configuration describing resources and their inputs. A provider implements resource behavior. The built-in terraform_data resource stores an input and participates in the Terraform lifecycle without provisioning an external object. Here its value represents a proposed planner configuration. It does not create any servers. That boundary lets the exercise run real Terraform commands without a cloud account.

## Separate validation from planning

Formatting establishes consistent source layout. Initialization prepares a working directory. Validation checks configuration structure and internal consistency. A plan evaluates supplied values against configuration and state and proposes operations. Valid source can still describe an undesirable operation. A variable validation rule rejects counts outside the team's explicit local range.

Follow the diagram through a valid count and an invalid one. The script reads a saved plan through Terraform's JSON interface. The local release check expects one create action for a known address with an exact desired count. Reviewing only the command's success would miss an unintended value.

```dot
"main.tf" -> "Init and validate"
"Init and validate" -> "Input rule"
"Input rule" -> "Reject" [label="30 or 2.5"]
"Input rule" -> "Saved plan" [label="3"]
"Saved plan" -> "Review address and action"
```

## Worked example

With a fresh local directory there is no managed object under terraform_data.planner. The configuration defaults to two. Supply three explicitly and expect the planned after value to contain three. Because no prior state exists, the action is create. Terraform's detailed exit code is two for a successful plan containing changes, one for an error and zero for a successful empty plan.

Try `terraform init -backend=false`, `terraform validate` and `terraform plan -var=replicas=3 -out=proposal` in a new disposable copy. Inspect `terraform show proposal`. Repeat with `terraform plan -var=replicas=30` to see the validation failure. No apply is necessary. Delete only the disposable copy after review.

## Implementation

Use a fresh copy of `course/examples/devops-terraform` or save all listed files with their relative paths in an empty directory. Use Terraform 1.14.3 on PATH. This exercise uses only the built-in terraform_data resource and a fresh temporary directory. It needs no account, cloud provider, remote backend or existing state. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
terraform_data.planner create 3
rejected 30
rejected 2.5
rejected 0
```

## Reading the result

The integer check matters because a numeric type includes fractional values. A lower and upper bound alone would admit 2.5. The driver also distinguishes an expected change from a process error. A shell using unconditional stop-on-error should capture the detailed plan status deliberately.

The Python wrapper copies only the supplied configuration into a new directory, removes inherited Terraform-specific overrides for the subprocess and discards the local plan afterward. Saved plans can contain sensitive configuration. Keep them private and short-lived. For a real provider inspect replacements, destructive actions, costs and dependencies before a separately authorized apply.

## Interview questions

### Why validate and still inspect a plan?

Validation checks the configuration. Planning adds values and existing state. Review the actual operation on the intended address before accepting it.

### What does status two mean here?

With detailed-exitcode it means the plan succeeded with changes. Without that flag the same status convention should not be assumed. Check the command contract.

### Does a successful terraform_data exercise prove new nodes can be created?

It validates Terraform behavior and the input contract. A real provider additionally needs access, capacity, networking and a controlled verification of actual resources.

## Revision

Constrain inputs. Initialize and validate a clean directory. Distinguish exit codes. Review address, actions and proposed values. Protect saved plans.
