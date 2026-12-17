---
id: anti-forensics-detection
title: "Detecting Anti-Forensics & Evidence Tampering"
summary: "How I spot timestomping, event log clearing, shadow copy deletion, and file wiping — and pivot to the artifacts left behind."
category: DFIR
pinned: false
date: 2026-12-17
tags: [windows-dfir, methodology, triage, windows]
---

# Detecting Anti-Forensics & Evidence Tampering

## Why / When

Attackers routinely try to erase tracks before exiting or encrypting a host. Every cleanup action leaves its own forensic footprint — recognizing anti-forensics turns an apparent dead end into a high-confidence pivot timestamp.

## Method

### 1. Timestomping (Backdating Files)
- **How attackers do it**: call `SetFileTime` (or PowerShell `.CreationTime` / `.LastWriteTime` / `timestomp`) to copy timestamps from a legit binary like `cmd.exe` or `kernel32.dll`.
- **How I catch it**:
  - Compare `$SI` vs `$FN` in `MFTECmd` output: **`$SI` Born older than `$FN` Born** is a classic timestomp red flag.
  - Check for **zeroed subseconds** (`.0000000`) on `$SI` timestamps — many simple timestomp tools only set second-level precision.
  - Check **MFT Entry Number sequence**: a file claiming to be from 2019 sitting at a brand-new high MFT entry number right next to today's dropped files is backdated.
  - Cross-check against `$UsnJrnl` (`FILE_CREATE`), Prefetch creation time, and Event Logs (`4688`/`Sysmon 11`).

### 2. Event Log Clearing & Service Tampering
- **Direct clears**:
  - `Security.evtx` Event **`1102`** (Audit log cleared — records `SubjectUserName` and exact UTC time).
  - `System.evtx` Event **`104`** (Any other event log cleared — records channel name and user).
  - Command-line / history hits for `wevtutil cl`, `Clear-EventLog`, or `Remove-EventLog`.
- **Stealthier tampering**:
  - Killing or suspending the EventLog service threads inside `svchost.exe -k LocalServiceNetworkRestricted` (leaves sudden dead silence in logs while host activity continues in `$MFT`/Prefetch/SRUM).
  - Pivot immediately to **off-box logs** (SIEM, EDR, firewall, DC, proxy) and **Volume Shadow Copies** to recover pre-clear EVTX files.

### 3. USN Journal & Shadow Copy Wiping
- Hunt `4688`, Sysmon `1`, PowerShell `4104`, `ConsoleHost_history.txt`, and Prefetch for:
  - `fsutil usn deletejournal /d c:`
  - `vssadmin delete shadows /all /quiet`
  - `wmic shadowcopy delete`
  - `wbadmin delete catalog -quiet`
  - `bcdedit /set {default} recoveryenabled No`
- Even if `$J` was deleted, the execution of `fsutil.exe` still shows up in Prefetch (`FSUTIL.EXE-*.pf`), Amcache, BAM, and EVTX.

### 4. Deleted & Wiped Files
- Check `C:\$Recycle.Bin\<SID>\$I*` (`RBCmd`) for original paths and deletion timestamps.
- Check unallocated `$MFT` records (`InUse=False`) and `$UsnJrnl` `FILE_DELETE` entries.
- Prove a deleted file existed and ran using surviving secondary artifacts: **Prefetch**, **Amcache** (keeps SHA-1!), **ShimCache**, **LNK / Jump Lists**, **ShellBags**, and **WER crash reports**.
- Watch for secure-delete tools (`sdelete.exe`, `cipher /w:`) in Prefetch/Amcache/4688.

## Gotchas

- **A cleared log is evidence, not a dead end**: Event `1102`/`104` gives you an exact timestamp and account to pivot around in `$MFT`, Prefetch, BAM, SRUM, and DC logs.
- **Check `ConsoleHost_history.txt` even when PowerShell logs are off**: PSReadLine saves interactive commands per user unless explicitly cleared or disabled.
- **Always check VSS before assuming logs are gone forever**: if the attacker cleared `Security.evtx` without wiping shadow copies, yesterday's intact log may still sit in `HarddiskVolumeShadowCopy1`.

## Related

- [NTFS Internals, $MFT, $UsnJrnl & Volume Shadow Copies](knowledge.html#ntfs-mft-usnjrnl-vss)
- [Timeline & Super Timeline Analysis Workflow](knowledge.html#super-timeline-workflow)
- [Correlating Windows Evidence of Execution](knowledge.html#evidence-of-execution-correlation)
