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

| Artifact | Proves Execution? | Timestamps | Run Count | User Tied? | Hash / Extra Value | Survives File Delete? |
|---|---|---|---|---|---|---|
| **Prefetch (`*.pf`)** | **Yes** | Created (first run) + up to 8 last-run times | **Yes** | No | Loaded DLLs & referenced files/dirs | Yes (until 1024-file cap rolls) |
| **BAM / DAM (`SYSTEM`)** | **Yes** | Last run time | No | **Yes (SID)** | Full executable path (Win10 1709+) | Yes (resets on reboot for some entries) |
| **UserAssist (`NTUSER`)** | **Yes (GUI)** | Last run time | **Yes** | **Yes** | Explorer-launched GUI apps (ROT13 names) | Yes |
| **SRUM (`SRUDB.dat`)** | **Yes** | Hourly bucket timestamps | No | **Yes (SID)** | App CPU time + **network bytes sent/received** | Yes (~30–60 day retention) |
| **Security `4688` / Sysmon `1`** | **Yes** | Exact process creation time | Countable | **Yes** | **Full command line**, parent PID/process, hash (Sysmon) | Yes (until log rolls/clears) |
| **Amcache (`Amcache.hve`)** | **Presence / Install** *(often correlates with exec)* | File mod / key last-write / compile time | No | No | **SHA-1 hash**, publisher, version, full path | Yes |
| **ShimCache (`SYSTEM`)** | **Presence / Seen** *(not guaranteed exec)* | File last-modified time (Win8+) | No | No | Execution order hints; written on shutdown | Yes |
| **PCA (`PcaAppLaunchDic.txt`)** | **Yes** | Last run time (Win11+) | No | No | Full path of launched executables | Yes |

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
