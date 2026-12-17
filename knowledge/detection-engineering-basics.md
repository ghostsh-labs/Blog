---
id: detection-engineering-basics
title: "Turning Cases Into Detections"
summary: "Notes on writing behavioral Sigma/KQL detections instead of brittle hashes, and tuning out noise."
category: Detection Engineering
pinned: true
date: 2026-12-17
tags: [methodology, workflow, windows]
---

# Turning Cases Into Detections

Blocking a hash or one C2 IP after a case only lasts until the attacker recompiles or spins up a new VPS. Better move is writing detections around *how* the attack worked.

## What's worth detecting (Pyramid of Pain)
Skip building alerts only around single hashes, disposable domains, or temp filenames. Focus on:
- **Weird parent-child pairs**: `explorer.exe` → `mshta.exe`/`finger.exe`, `WmiPrvSE.exe` → `powershell.exe`, `sqlservr.exe` → `cmd.exe`
- **Command-line abuse**: encoded PowerShell, `vssadmin delete shadows`, `rclone copy/sync`, `certutil -urlcache`
- **Wrong folder paths**: legit signed binaries or runtimes (`node.exe`, `python.exe`) running out of `AppData`, `ProgramData`, or `Users\Public`
- **Cred & persistence hooks**: `7045` services pointing to temp paths, Sysmon `10` on `lsass.exe`, Kerberoasting (`4769` RC4 `0x17`)

## Basic Sigma rule layout
Keep what you're catching (`selection_*`) cleanly separated from known-good exclusions (`filter_*`):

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

## Tuning & testing before turning on alerts
1. Run the logic as a **hunt** across 7–30 days of historical logs first to see how noisy it is.
2. Make exclusions narrow — combine **signer + path + parent**. Never whitelist a whole binary like `powershell.exe`.
3. Tag the MITRE ATT&CK ID and write down what log source it needs (e.g., `4688` cmdline auditing or Sysmon `1`).
4. Replay real EVTX logs with Chainsaw/Hayabusa or trigger it in a lab VM to prove it actually fires.

## Things to watch out for
- Never treat an untested KQL query as verified — mark templates clearly until you've run them on real data.
- A great `4688` or `4104` rule is useless if the GPO for command-line auditing or Script Block Logging was never turned on.
