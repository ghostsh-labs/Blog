---
id: windows-registry-deep-dive
title: "Windows Registry Notes"
summary: "Dirty hives, .LOG1/.LOG2 replay, ControlSets, and which keys live in which hive."
category: DFIR
pinned: false
date: 2026-12-17
tags: [windows-dfir, triage, windows]
---

# Windows Registry Notes

The Registry holds persistence, execution history, USB plugs, folder browsing, RDP targets, and user activity — even after files get wiped.

## Dirty hives & transaction logs (don't skip this)
Live registry changes go into `.LOG1` and `.LOG2` files before flushing to the main hive. If you grab a hive from a live box and parse it without its `.LOG1`/`.LOG2` files, you'll miss the newest attacker changes.
- KAPE grabs the `.LOG` files automatically.
- `RECmd` and **Registry Explorer** replay dirty logs cleanly when they're in the same folder.

## Which hive holds what
| Hive | Path | Stuff I pull from it |
|---|---|---|
| **`SYSTEM`** | `System32\config\SYSTEM` | Hostname, timezone, Services, ShimCache, BAM/DAM, `USBSTOR`, `MountedDevices`, `Select\Current` |
| **`SOFTWARE`** | `System32\config\SOFTWARE` | OS install date, installed apps, HKLM `Run`, `ProfileList` (SID → user), TaskCache, Winlogon |
| **`SAM`** | `System32\config\SAM` | Local users, RIDs, last logon, password last set, failed logins, local groups |
| **`SECURITY`** | `System32\config\SECURITY` | Audit policy, LSA secrets, cached domain logon info |
| **`NTUSER.DAT`** | `Users\<user>\NTUSER.DAT` | HKCU `Run`, `UserAssist`, `RunMRU` (ClickFix), `RecentDocs`, `TypedPaths`, `MountPoints2`, RDP `Servers` MRU |
| **`UsrClass.dat`** | `...\AppData\Local\Microsoft\Windows\UsrClass.dat` | **ShellBags** (`BagMRU`/`Bags` — folder browsing history) and `MUICache` |

## Check the active ControlSet first
Offline `SYSTEM` hives don't have a `CurrentControlSet` key — you'll see `ControlSet001` / `ControlSet002`. Always check `SYSTEM\Select\Current` first so you know which one was live.

## Fast batch sweep
Instead of clicking around manually at first, run `RECmd` with Kroll's batch file across the whole triage folder, then open specific hives in Registry Explorer:

```powershell
RECmd.exe -d C:\kape_out\C --bn BatchExamples\Kroll_Batch.reb --nl false --csv C:\parsed\registry\
SBECmd.exe -d C:\kape_out\C\Users --csv C:\parsed\shellbags\
```

## Things that trip you up
- **ShellBags live in `UsrClass.dat`, NOT `NTUSER.DAT`.** Easy to forget if you only pull `NTUSER.DAT`.
- **Timestamps belong to keys, not individual values.** If a key has 5 values and someone adds a 6th benign one, the key's Last-Write time moves to that new edit. Don't over-read it.
