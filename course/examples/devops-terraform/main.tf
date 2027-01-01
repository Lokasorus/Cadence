terraform {
  required_version = "= 1.14.3"
}

variable "replicas" {
  type    = number
  default = 2
  validation {
    condition     = var.replicas >= 1 && var.replicas <= 5 && floor(var.replicas) == var.replicas
    error_message = "Use one to five whole replicas."
  }
}

resource "terraform_data" "planner" {
  input = {
    name     = "planner"
    replicas = var.replicas
  }
}

output "planned_count" {
  value = terraform_data.planner.input.replicas
}
