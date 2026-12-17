---
id: detection-engineering-basics
title: "Turning Intrusions Into High-Signal Detections"
summary: "How to move up the Pyramid of Pain from brittle IOCs to behavior-based Sigma/KQL rules and tune out false positives."
category: Detection Engineering
pinned: true
date: 2026-12-17
tags: [methodology, workflow, windows]
---

# Turning Intrusions Into High-Signal Detections

## Why / When

After finishing a writeup or incident, blocking hashes and IPs buys hours at best. Use this workflow to convert what you observed into durable behavioral detections (Sigma, KQL, or SIEM rules) that catch the next variant too.

## Method

### 1. Aim High on the Pyramid of Pain
- **Avoid building rules only on**: file hashes, single C2 IPs, or disposable domains (trivial for attackers to rotate).
- **Build detections on**:
  - **Parent-child anomalies**: e.g., `explorer.exe` → `mshta.exe` / `finger.exe`, `WmiPrvSE.exe` → `powershell.exe`, `sqlservr.exe` → `cmd.exe`.
  - **Command-line & LOLBin behavior**: encoded PowerShell, `vssadmin delete shadows`, `rclone copy/sync`, `certutil -urlcache`.
  - **Execution from abnormal paths**: signed binaries or renamed runtimes (`node.exe`, `python.exe`) running out of `AppData`, `ProgramData`, or `Users\Public`.
  - **Persistence & credential hooks**: `7045` service installs from user-writable paths, LSASS access (`Sysmon 10`), Kerberoasting (`4769` RC4 `0x17`).

### 2. Structure a Clean Sigma Rule
- Separate **what matches** (`selection`) from **known-good noise** (`filter_*`) so tuning stays readable:

```yaml
title: Suspicious LOLBin Spawned by Explorer (ClickFix Pattern)
status: experimental
logsource:
  category: process_creation
  product: windows
detection:
  selection_parent:
    ParentImage|endswith: '\explorer.exe'
  selection_child:
    Image|endswith:
      - '\mshta.exe'
      - '\finger.exe'
      - '\wscript.exe'
  selection_net:
    CommandLine|contains:
      - 'http://'
      - 'https://'
      - '@'
  condition: selection_parent and selection_child and selection_net
level: high
```

### 3. Tune Against Baseline Before Alerting
- Run the logic as a **hunt query** across 7–30 days of historical logs first (`DeviceProcessEvents` / `SecurityEvent`) to measure alert volume.
- Exclude legitimate admin/RMM noise narrowly (combine **signer + path + parent**, never exclude a whole binary name like `powershell.exe`).
- Map every rule to **MITRE ATT&CK** technique IDs and document required telemetry (e.g., "Requires 4688 command-line auditing or Sysmon Event 1").

### 4. Validate With Real Telemetry
- Replay captured EVTX logs through Chainsaw/Hayabusa or run safe atomic tests in a lab VM to confirm the alert actually fires with expected fields populated.

## Gotchas

- **Never publish untested KQL as verified**: test queries against real schema/data or label them clearly as templates.
- **Avoid single-string brittle rules**: matching a random temp filename or one campaign's C2 domain misses the very next compile — anchor on the delivery mechanic instead.
- **Log coverage comes before rules**: a great `4688` or `4104` rule is blind if GPO command-line auditing or Script Block Logging isn't enabled on endpoints.

## Related

- [Windows Hardening & Audit Policy Baseline](knowledge.html#windows-hardening-attack-surface)
- [ClickFix & Staged Loader Triage Checklist](knowledge.html#clickfix-loader-triage)
- [Ransomware Lifecycle: Working Backwards from Attacker TTPs](knowledge.html#ransomware-lifecycle-backwards)
