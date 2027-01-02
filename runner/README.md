# Cadence desktop companion

The local companion serves guest practice at [Practice](http://127.0.0.1:8769/#practice) and grades eleven tasks inside fresh Linux VMs. It listens on 127.0.0.1 only. No machine image, third-party executable, private archive, credential or runtime cache belongs in Git. The APK and web reader work separately. Only VM-backed exercises need this companion.

## Install on another computer

Use Python 3.12 and QEMU system emulation for x86_64. Install QEMU from [the project's download page](https://www.qemu.org/download/). On Windows point `CADENCE_QEMU` at qemu-system-x86_64.exe or put it on PATH. Leave the accompanying firmware and shared libraries installed. With the two source ZIPs extracted side by side, run from `Cadence/runner`.

```sh
python image.py
python check.py
python judge.py --web ../../Cadence-web/public
```

The first command downloads pinned packages and a kernel from the Alpine CDN. Allow about 1 GB of disk space plus QEMU and 1 GB of free RAM during a run. The builder checks package hashes in packages.json and writes three cpio files to .cache or CADENCE_VM. The images are built locally. If a version disappears upstream, refresh the pinned packages and rerun validation before release. Stop the service with Ctrl+C.

On the original Windows workspace, the existing VM folder is outside both source trees. From the session root in PowerShell use the following to restart after the service has stopped.

```powershell
$env:CADENCE_VM=(Resolve-Path work/vm18).Path
$env:CADENCE_QEMU="$env:CADENCE_VM/qemu/qemu-system-x86_64.exe"
python work/Cadence/runner/judge.py --web work/Cadence-interview-web/public
```

For a phone connected to your own computer, a trusted USB debugging connection with `adb reverse tcp:8769 tcp:8769` makes the same loopback address reachable. Undo it with `adb reverse --remove tcp:8769`. Android USB and hosted-site access to loopback require real-device verification. They may be restricted by the browser or phone. Use the desktop URL for verified local execution.

## Execution contract

POST /v1/run accepts version 1, id, lang, files, mode and optional input. Requests require the approved origin, loopback host, JSON and X-Cadence-Run header. A single process accepts one execution at a time. Only fixed filenames and known task IDs are accepted. The companion sends inputs to an ephemeral Linux VM. The judge holds expected results outside the guest. Each submission boots a new 1-vCPU, 1-GB TCG guest without a network adapter, shared host folders or persistent guest disk. Programs run as a non-root user with process, time, file and memory limits. Guest execution shares its temporary filesystem across cases in that run. The supervisor reports sample output and group verdicts. Compilation and runtime failures differ from infrastructure errors. A full run on unchanged edits can be reused at submission. An unavailable runner leaves grading pending.

This is a personal practice environment. The fixture source is available to its owner. The service has no public identity, multi-tenant scheduling or production attestation. Do not expose it on the network. The existing JavaScript and SQL practice interpreters are still local and inspectable. One VM boot per run adds delay. No external code execution service is used.

## Checkout project

Run `python check_checkout.py` from this directory with the VM configured. From the Android project, run `python tests/checkout.py` with the desktop companion running. The adapter checks stored rows and responses to independent, repeated, conflicting and simultaneous requests in a disposable guest. The editable regression runs separately against both implementations. The service is for personal practice. The local process accepts only one run at a time.
