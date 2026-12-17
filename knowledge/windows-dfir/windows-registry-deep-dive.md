---
id: windows-registry-deep-dive
title: "Windows Registry Forensics Deep Dive"
summary: "How I handle dirty registry hives, transaction logs, ControlSets, and high-value triage keys across SYSTEM, SOFTWARE, NTUSER, and UsrClass."
category: DFIR
pinned: false
date: 2026-12-17
tags: [windows-dfir, methodology, triage, windows]
---

# Windows Registry Forensics Deep Dive

## Why / When

The Windows Registry records persistence, execution, USB history, folder browsing, RDP targets, and user activity — often long after files are deleted. Knowing how hives flush to disk (and which keys live in which hive) keeps me from missing recent attacker activity.

## Method

### 1. Always Collect & Replay Transaction Logs (`.LOG1` / `.LOG2`)
- Live registry changes write to `.LOG1` and `.LOG2` transaction files before flushing to the primary hive.
- A hive collected from a live system or crash is almost always **dirty** — if I parse only the base hive without its transaction logs, I miss the newest keys.
- **Rule**: collect the hive + matching `.LOG1`/`.LOG2` files (KAPE handles this automatically). `RECmd` and **Registry Explorer** replay dirty transaction logs cleanly when they sit in the same folder.

### 2. Know Which Hive Holds What
| Hive | Path | Key Artifacts Inside |
|---|---|---|
| **`SYSTEM`** | `System32\config\SYSTEM` | Hostname, timezone, Services, ShimCache, BAM/DAM, `USBSTOR`, `MountedDevices`, `Select\Current`. |
| **`SOFTWARE`** | `System32\config\SOFTWARE` | OS build/install date, installed apps, HKLM `Run`, `ProfileList` (SID → user), TaskCache, Winlogon. |
| **`SAM`** | `System32\config\SAM` | Local users, RIDs, last logon, password last set, failed login counts, local groups. |
| **`SECURITY`** | `System32\config\SECURITY` | Audit policy, LSA secrets, cached domain logon metadata. |
| **`NTUSER.DAT`** | `Users\<user>\NTUSER.DAT` | HKCU `Run`, `UserAssist`, `RunMRU` (ClickFix), `RecentDocs`, `TypedPaths`, `MountPoints2`, RDP `Servers` MRU. |
| **`UsrClass.dat`** | `...\AppData\Local\Microsoft\Windows\UsrClass.dat` | **ShellBags** (`BagMRU` / `Bags` — folder browsing history) and `MUICache`. |

### 3. Check the Active ControlSet First
- Offline `SYSTEM` hives don't have `CurrentControlSet` — they have `ControlSet001` / `ControlSet002`.
- Check `SYSTEM\Select\Current` to confirm which ControlSet was live at collection time before pulling Services, ShimCache, or timezone values.

### 4. Fast Batch Triage With RECmd
- Instead of clicking through every key manually, run the Kroll batch file across all collected hives first, then open specific hives in Registry Explorer for deep inspection:

```powershell
RECmd.exe -d C:\kape_out\C --bn BatchExamples\Kroll_Batch.reb --nl false --csv C:\parsed\registry\
SBECmd.exe -d C:\kape_out\C\Users --csv C:\parsed\shellbags\
```

### 5. Use Key Last-Write Timestamps Strategically
- Every registry **key** (not individual values) stores a UTC Last-Write timestamp.
- A sudden Last-Write on `Run`, `Services\<name>`, `RunMRU`, or `Terminal Server Client\Servers` gives me an exact pivot timestamp to correlate against EVTX and `$MFT`.

## Gotchas

- **ShellBags live in `UsrClass.dat`, not `NTUSER.DAT`**: if I only grab `NTUSER.DAT`, I miss folder browsing history for the user.
- **Registry values don't have their own timestamps**: the Last-Write timestamp belongs to the parent key — adding a second benign value overwrites the key timestamp.
- **`CurrentControlSet` only exists live**: offline analysis must check `Select\Current` and inspect the matching `ControlSet00X`.

## Related

- [Correlating Windows Evidence of Execution](knowledge.html#evidence-of-execution-correlation)
- [Lateral Movement Forensics (Source vs Target Trails)](knowledge.html#lateral-movement-forensics)
- [ClickFix & Staged Loader Triage Checklist](knowledge.html#clickfix-loader-triage)
