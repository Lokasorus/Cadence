terraform {
  required_version = "= 1.14.3"
  required_providers {
    local = {
      source  = "hashicorp/local"
      version = "2.9.1"
    }
  }
}

resource "local_file" "planner" {
  filename        = "planner-demo.txt"
  content         = "replicas=2"
  file_permission = "0600"
}
