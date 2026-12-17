---
id: anti-forensics-detection
title: "Spotting Anti-Forensics & Tampering"
summary: "How to catch timestomping, cleared event logs, wiped shadow copies, and SDelete — and where to pivot next."
category: DFIR
pinned: false
date: 2026-12-17
tags: [windows-dfir, triage, windows]
---

# Spotting Anti-Forensics & Tampering

When attackers try to clean up after themselves, the cleanup usually leaves a loud mark of its own. Treat tampering as a great pivot timestamp, not a dead end.

## 1. Timestomping (fake file dates)
Attackers call `SetFileTime` (or PowerShell `.CreationTime` / `timestomp`) to backdate a binary so it blends in with `System32`.

How to catch it:
- Check `$SI` vs `$FN` in `MFTECmd`: **`$SI` Born older than `$FN` Born** is the classic red flag.
- Watch for **zeroed subseconds** (`.0000000`) on `$SI` — lots of basic timestomp tools only set whole seconds.
- Check **MFT entry numbers**: a file claiming to be from 2019 sitting at a brand-new entry number right next to today's drops is fake.
- Check `$UsnJrnl` for `BASIC_INFO_CHANGE` (and `RENAME_*` if they tried to stomp + rename to sync `$FN`), plus Sysmon Event `2` if installed.
- Cross-check against Prefetch, Amcache, and `4688` — if Prefetch says it ran before `$SI` says it existed, something's off.

## 2. Cleared event logs
- `Security.evtx` Event **`1102`** = Security audit log cleared (shows who cleared it and exact UTC time).
- `System.evtx` Event **`104`** = any other event log cleared (shows which channel and who).
- Look for `wevtutil cl`, `Clear-EventLog`, or `Remove-EventLog` in `4688` / `ConsoleHost_history.txt`.
- Stealthier trick: suspending/killing the EventLog threads inside `svchost.exe -k LocalServiceNetworkRestricted` — logs go completely quiet while `$MFT`, Prefetch, and SRUM keep recording activity.
- **Where to pivot**: SIEM/EDR, firewall/proxy, Domain Controller logs, and **Volume Shadow Copies** (yesterday's intact EVTX might still be sitting there).

## 3. Wiped USN Journal & Shadow Copies
Hunt `4688`, Sysmon `1`, PowerShell `4104`, `ConsoleHost_history.txt`, and Prefetch for:
- `fsutil usn deletejournal /d c:`
- `vssadmin delete shadows /all /quiet`
- `wmic shadowcopy delete`
- `wbadmin delete catalog -quiet`
- `bcdedit /set {default} recoveryenabled No`

Even if `$J` is gone, `FSUTIL.EXE-*.pf` in Prefetch or `4688` still proves someone ran it.

## 4. Deleted or shredded files
- Check `$Recycle.Bin\<SID>\$I*` (`RBCmd`), unallocated `$MFT` records (`InUse=False`), and `$UsnJrnl` `FILE_DELETE`.
- **SDelete signature**: renames every file **26 times** (`AAA.AAA` → `BBB.BBB` … `ZZZ.ZZZ`) before deleting — stands out like a sore thumb in `$UsnJrnl`, and original names can still survive in `$I30` slack.
- Even if a binary is completely gone, **Prefetch, Amcache (has SHA-1!), ShimCache, LNK, Jump Lists, ShellBags, and WER crash reports** can still prove it was there and ran.
