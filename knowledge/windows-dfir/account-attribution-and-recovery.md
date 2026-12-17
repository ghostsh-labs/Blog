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
| What Was Lost | Where I Recover or Corroborate It |
|---|---|
| **Deleted files** | `$MFT` (`InUse=False` + resident `$DATA`), `$UsnJrnl:$J` (`FILE_DELETE`), `$I30` directory index slack, `$Recycle.Bin\$I*`/`$R*`, Volume Shadow Copies. |
| **Shredded files (`SDelete`)** | Look in `$UsnJrnl` for **26 consecutive same-letter renames** (`AAA.AAA` → `BBB.BBB` … `ZZZ.ZZZ`) before delete, Prefetch/BAM for `sdelete.exe`, plus surviving original names in `$I30` slack (and Sysmon `28` if deployed). |
| **Cleared Event Logs (`1102`/`104`)** | Volume Shadow Copies, off-box SIEM/EDR, DC/firewall/proxy logs, or **EVTX chunk carving** from unallocated space (file header `ElfFile\0`, 64 KB chunks starting with `ElfChnk\0`, event records starting `2A 2A 00 00`). |
| **Deleted Registry keys** | Hive slack space, `.LOG1`/`.LOG2` transaction logs, and Volume Shadow Copies (`System32\config\`). |
| **Deleted SQLite rows** *(browsers, Teams, Timeline)* | SQLite **freelist** pages and uncommitted **`-wal`** write-ahead log files. |
| **Deleted docs/images** | LNK files, Jump Lists, ShellBags, Thumbcache, Windows Search (`Windows.edb`), Office autosave/temp files, `pagefile.sys` / `hiberfil.sys`. |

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
