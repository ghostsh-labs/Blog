---
id: evidence-of-execution-correlation
title: "Windows Evidence of Execution Chart"
summary: "Quick reference on what each Windows execution artifact actually proves (and what it doesn't)."
category: DFIR
pinned: false
date: 2026-12-17
tags: [triage, windows]
---

# Windows Evidence of Execution Chart

No single Windows artifact tells you everything. Main thing to remember: **presence does not always mean execution** (especially with ShimCache).

| Artifact | Proves it ran? | What you get | Catch |
|---|---|---|---|
| **Prefetch (`*.pf`)** | **Yes** | First run, last 8 run times, run count, loaded DLLs/files | No user SID; often off on servers; caps at 1024 files |
| **BAM / DAM (`SYSTEM`)** | **Yes** | Last run time, full exe path, **user SID** | Only keeps ~1 week (Win10 1709+) |
| **UserAssist (`NTUSER`)** | **Yes (GUI)** | Last run time, run count, **user SID** | Explorer-launched GUI apps only; ROT13 names |
| **SRUM (`SRUDB.dat`)** | **Yes** | Hourly app usage, **user SID**, **network bytes sent/recv** | ~30-day rolling cap; hourly buckets, not exact run times |
| **`4688` / Sysmon `1`** | **Yes** | Exact start time, **full cmdline**, parent proc, **user** | Rolls/clears fast; `4688` needs cmdline GPO turned on |
| **PCA (`PcaAppLaunchDic.txt`)** | **Yes** | Full exe path + last run time (Win11+) | Good backup, less detail than Prefetch/BAM |
| **Amcache (`Amcache.hve`)** | **Presence** *(usually ran)* | Full path, **SHA-1 hash**, publisher/version | Awesome for VT lookups if file was deleted; corroborate exec |
| **ShimCache (`SYSTEM`)** | **Presence only** | Full path + file **last-modified** time | **Does NOT prove execution**; flushes to hive at shutdown |

## Handy pairings
- **Prove a specific user ran a deleted exe**: BAM / UserAssist (who) + Prefetch (run count & loaded files) + Amcache (SHA-1 hash).
- **Prove `rclone` or a tool actually exfiltrated data**: Prefetch/Amcache (it ran + hash) + SRUM (big outbound byte count for that binary/user).
- **When Prefetch is disabled (servers/some SSDs)**: lean on BAM, Amcache, ShimCache, SRUM, `4688`/`4104`/`7045`, and PCA.

## Good to remember
- Explorer just browsing a folder can put a binary into ShimCache, and the timestamp stored there is the file's **Modified** time — not when it ran.
- Since ShimCache flushes to `SYSTEM` on shutdown, a live box's newest entries may only be sitting in memory until reboot.
