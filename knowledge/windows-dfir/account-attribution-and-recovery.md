---
id: account-attribution-and-recovery
title: "Account Attribution & Recovering Deleted Evidence"
summary: "Tying events back to a specific logon session/SID, plus where to recover deleted files, cleared EVTX, and SQLite rows."
category: DFIR
pinned: false
date: 2026-12-17
tags: [windows-dfir, triage, windows]
---

# Account Attribution & Recovering Deleted Evidence

Two things that come up on almost every case: proving *which session/account* did something, and finding leftover evidence after the attacker deletes it.

## Tying activity to an account (the "who")
- **Logon ID (`LUID`)**: match `4624` `TargetLogonId` → `4672` (admin privs) → `4688` `SubjectLogonId` (processes) → `4634`/`4647` (logoff). That proves a process ran inside *that exact logon session*.
- **UAC Linked Logon ID**: elevated admin sessions link back to the standard session via `TargetLinkedLogonId`.
- **Kerberos Logon GUID**: links target-host `4624` back to DC `4768`/`4769`.
- **SID → username**: map any SID from `$Recycle.Bin\<SID>`, BAM, or `HKU\<SID>` via `HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\ProfileList\<SID>` (`ProfileImagePath`). RID `500` = built-in Administrator.
- **Local accounts**: check `SAM` hive (last logon, logon count, password last set).

## Recovering deleted or cleared stuff
| What's gone | Where to check instead | Quick trick |
|---|---|---|
| **Deleted files** | `$MFT` (`InUse=False`), `$UsnJrnl:$J`, `$I30` slack, `$Recycle.Bin`, VSS | Tiny files (~<700 B) stay **resident** inside `$MFT` after delete |
| **Shredded (`SDelete`)** | `$UsnJrnl:$J`, Prefetch/BAM (`sdelete.exe`), `$I30` slack, Sysmon `28` | Look for **26 same-letter renames** (`AAA.AAA` → `ZZZ.ZZZ`) in `$J` |
| **Cleared EVTX (`1102`/`104`)** | VSS, SIEM/EDR, DC/firewall/proxy logs, raw carving | Carve 64 KB chunks (`ElfChnk\0`, records start with `2A 2A 00 00`) |
| **Deleted Registry keys** | Hive slack space, `.LOG1`/`.LOG2` transaction logs, VSS | Always replay `.LOG1`/`.LOG2` in `RECmd` or Registry Explorer |
| **Deleted SQLite rows** | SQLite **freelist** pages + uncommitted **`-wal`** files | Works on Chrome/Edge/Firefox, Teams, and Timeline DBs |
| **Deleted docs / images** | LNK, Jump Lists, ShellBags, Thumbcache, `Windows.edb`, `pagefile.sys` | Proves the file existed/was opened even if the file itself is gone |

## Extra Win10/11 spots worth checking
- **Capability Access Manager**: `HKCU/HKLM\...\CapabilityAccessManager\ConsentStore\<microphone|webcam|location>` — shows apps that used mic/cam/location + last-used time (handy for RATs/spyware).
- **BITS**: `Microsoft-Windows-Bits-Client%4Operational.evtx` and BITS job DB (often abused for stealth downloads/persistence).
- **WER (`C:\ProgramData\Microsoft\Windows\WER\`)**: crash reports sometimes catch a broken or injected malware exe even after it gets deleted.

## Good to remember
- **"Account X did it" ≠ "Person X did it."** Shared accounts, stolen creds, and `SYSTEM` services are everywhere — write *"activity under account X from host Y"*.
- **SSD + TRIM** kills raw unallocated carving fast; lean on metadata (`$MFT`, `$J`, `$I30`, Amcache, LNK, VSS) and off-box logs first.
- **System Restore / VSS** is often off by default on clean Win10/11 installs — check `vssadmin list shadows` instead of assuming it's there.
