---
id: account-attribution-and-recovery
title: "Account Attribution & Deleted Evidence Recovery"
summary: "How I tie actions back to a logon session/SID and recover evidence when files, logs, or databases were deleted or cleared."
category: DFIR
pinned: false
date: 2026-12-17
tags: [windows-dfir, methodology, triage, windows]
---

# Account Attribution & Deleted Evidence Recovery

## Why / When

Two questions come up on almost every engagement: *"Which account/session actually ran this?"* and *"The attacker deleted it — what's still recoverable?"* Keep these correlation keys and fallback recovery sources handy.

## Method

### 1. Attributing Activity to an Account & Session (The "Who")
- **Logon ID (`LUID`)**: pivot from `4624` `TargetLogonId` → `4672` (admin privs) → `4688` `SubjectLogonId` (processes) → `4634`/`4647` (logoff) to prove a process ran inside *that exact session*.
- **UAC Linked Logon ID**: elevated admin sessions link back to the user's filtered standard session via `TargetLinkedLogonId`.
- **Kerberos Logon GUID**: ties target-host `4624` events back to DC `4768`/`4769` ticket requests.
- **SID → User Profile**: map any SID seen in `$Recycle.Bin\<SID>`, `BAM\State\UserSettings\<SID>`, or `HKU\<SID>` via `HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\ProfileList\<SID>` (`ProfileImagePath`). RID `500` = built-in Administrator.
- **Local accounts**: inspect `SAM` hive (last logon, logon count, password last set) via Registry Explorer / `RegRipper`.

### 2. Recovering Deleted or Cleared Evidence
| What's Gone | Best Fallback Sources | Key Trick |
|---|---|---|
| **Deleted files** | `$MFT` (`InUse=False`), `$UsnJrnl:$J`, `$I30` slack, `$Recycle.Bin`, VSS | Small files (~<700 B) stay **resident** inside `$MFT` even after deletion. |
| **Shredded (`SDelete`)** | `$UsnJrnl:$J`, Prefetch/BAM (`sdelete.exe`), `$I30` slack, Sysmon `28` | Look for **26 same-letter renames** (`AAA.AAA` → `ZZZ.ZZZ`) in `$J`. |
| **Cleared EVTX (`1102`/`104`)** | VSS, SIEM/EDR, DC/firewall/proxy logs, unallocated carving | Carve 64 KB chunks (`ElfChnk\0`, event records `2A 2A 00 00`). |
| **Deleted Registry keys** | Hive slack space, `.LOG1`/`.LOG2` transaction logs, VSS | Always replay `.LOG1`/`.LOG2` with `RECmd` or Registry Explorer. |
| **Deleted SQLite rows** | SQLite **freelist** pages + uncommitted **`-wal`** files | Applies to Chrome/Edge/Firefox, Teams, and Timeline DBs. |
| **Deleted docs / images** | LNK, Jump Lists, ShellBags, Thumbcache, `Windows.edb`, `pagefile.sys` | Secondary artifacts prove the file existed even if content is gone. |

### 3. Extra Win10/11 Artifacts Worth Checking
- **Capability Access Manager**: `HKCU/HKLM\...\CapabilityAccessManager\ConsentStore\<microphone|webcam|location>` — tracks apps that accessed mic/camera/location with last-used timestamps (great for RAT/spyware triage).
- **BITS Jobs**: `Microsoft-Windows-Bits-Client%4Operational.evtx` and BITS queue DB — abused for stealth downloads and persistence.
- **WER (`C:\ProgramData\Microsoft\Windows\WER\`)**: crash reports frequently capture a broken or injected malware binary even after it gets deleted.

## Gotchas

- **"Account X did it" ≠ "Person X did it"**: stolen credentials, shared admin accounts, and `SYSTEM`/service accounts are common — always write *"activity observed under account X from host Y"*.
- **SSD + TRIM shrinks raw carving windows**: unallocated clusters on SSDs can be zeroed quickly after deletion; rely on metadata (`$MFT`, `$J`, `$I30`, Amcache, LNK, VSS) and off-box telemetry first.
- **Windows System Protection (Restore Points) is often off by default** on clean Win10/11 installs — check `vssadmin list shadows` on the host rather than assuming shadow copies exist.

## Related

- [NTFS Internals, $MFT, $UsnJrnl & Volume Shadow Copies](knowledge.html#ntfs-mft-usnjrnl-vss)
- [Detecting Anti-Forensics & Evidence Tampering](knowledge.html#anti-forensics-detection)
- [Windows Registry Forensics Deep Dive](knowledge.html#windows-registry-deep-dive)
