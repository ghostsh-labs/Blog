---
id: evidence-of-execution-correlation
title: "Correlating Windows Evidence of Execution"
summary: "What each Windows execution artifact actually proves — run count, timestamps, hashes, user attribution, and deletion survival."
category: DFIR
pinned: false
date: 2026-12-17
tags: [methodology, triage, windows]
---

# Correlating Windows Evidence of Execution

## Why / When

No single Windows artifact proves every detail of program execution. Knowing what each artifact can — and cannot — prove prevents false conclusions (like claiming ShimCache proves execution) and lets you corroborate when logs or Prefetch are missing.

## Method

| Artifact | Proves Execution? | What You Get | Watch Out |
|---|---|---|---|
| **Prefetch (`*.pf`)** | **Yes** | First run, last 8 run times, run count, loaded DLLs/files | No user SID; often off on servers; caps at 1024 files. |
| **BAM / DAM (`SYSTEM`)** | **Yes** | Last run time, full exe path, **user SID** | Short retention (~1 week; Win10 1709+). |
| **UserAssist (`NTUSER`)** | **Yes (GUI)** | Last run time, run count, **user SID** | Only Explorer-launched GUI apps; ROT13-encoded names. |
| **SRUM (`SRUDB.dat`)** | **Yes** | Hourly app usage, **user SID**, **network bytes sent/received** | ~30-day rolling retention; aggregated (not per-run). |
| **`4688` / Sysmon `1`** | **Yes** | Exact start time, **full command line**, parent process, **user** | Rolls/clears fast; `4688` needs command-line GPO enabled. |
| **PCA (`PcaAppLaunchDic.txt`)** | **Yes** | Full exe path + last run time (Win11+) | Supplement only; less detail than Prefetch/BAM. |
| **Amcache (`Amcache.hve`)** | **Presence** *(not guaranteed exec)* | Full path, **SHA-1 hash**, publisher/version | Great for VT lookups when binary is deleted — corroborate execution. |
| **ShimCache (`SYSTEM`)** | **Presence only** | Full path + file **last-modified** time | **Does NOT prove execution**; flushes to hive at shutdown. |

### Practical Triage Pairings
- **Prove a specific user ran a deleted binary**: pair **BAM/UserAssist** (user SID + execution) + **Prefetch** (run count + loaded files) + **Amcache** (SHA-1 hash).
- **Prove data exfiltration by a tool (e.g., `rclone`)**: pair **Prefetch/Amcache** (tool ran + hash) + **SRUM** (bytes sent under that user/app).
- **When Prefetch is disabled (Windows Servers / some SSDs)**: lean on **BAM**, **Amcache**, **ShimCache**, **SRUM**, **Event Logs (`4688`/`4104`/`7045`)**, and **PCA**.

## Gotchas

- **ShimCache does NOT prove execution by itself**: Explorer browsing a folder or inspecting file properties can create an AppCompatCache entry — and its timestamp is the file's **last-modified** time, not execution time.
- **Amcache SHA-1 is gold for VT lookups**: use it to pivot cleanly when the attacker already deleted the binary from disk.
- **ShimCache flushes to `SYSTEM` on shutdown**: on a live system, recent entries may only exist in memory until reboot unless collected via live registry/memory.

## Related

- [Timeline & Super Timeline Analysis Workflow](knowledge.html#super-timeline-workflow)
- [Ransomware Lifecycle: Working Backwards from Attacker TTPs](knowledge.html#ransomware-lifecycle-backwards)
