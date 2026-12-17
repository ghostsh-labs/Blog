---
id: super-timeline-workflow
title: "Timeline & Super Timeline Notes"
summary: "How I build mini-timelines with EZTools, slice Plaso super timelines, and work out from a pivot timestamp."
category: DFIR
pinned: false
date: 2026-12-17
tags: [methodology, triage, windows, linux]
---

# Timeline & Super Timeline Notes

Single artifacts tell you *what* happened; timelines show you the *order* and expose holes where logs were cleared or files got timestomped.

## Fast route: mini-timeline first
On an active case, don't wait hours for Plaso to chew through a full disk image.
- Parse the big artifacts with EZTools (`EvtxECmd`, `MFTECmd` on `$MFT` + `$J`, `PECmd`, `AmcacheParser`, `LECmd`, `SBECmd`).
- Drop the CSVs into **Timeline Explorer** and make sure everything is in **UTC**.

## Full route: Plaso super timeline
When you need deep cross-artifact history across a disk image or KAPE bundle:

```bash
log2timeline.py --storage-file case.plaso /cases/evidence.E01
psort.py -o l2tcsv -w timeline_slice.csv case.plaso "date > '2026-01-10 00:00:00' AND date < '2026-01-12 23:59:59'"
```

Always time-slice with `psort.py` before opening anything — raw Plaso dumps can hit millions of rows and choke Excel.

## Anchor & widen (how to actually read it)
1. Pick one solid **pivot timestamp** (phishing download, first C2 beacon, `7045` service install, weird `4624` logon).
2. Look **15 to 60 minutes before** for initial entry (browser history, `Zone.Identifier`, LNK, `RunMRU`, VPN/RDP).
3. Look **15 to 60 minutes after** for drops (`$MFT`/`$J`), execution (Prefetch/`4688`/`4104`), persistence (Tasks/Services/Run keys), and lateral movement (`4624` Type 3/10, `5145`).
4. Look for **clusters** — a 2-second burst of `.zip` created → `.exe` dropped → `.pf` created → Scheduled Task XML created tells the story even with no EDR.

## Things that trip you up
- Don't delete noisy rows (Windows Update, browser cache) from your master CSV — just filter them out in Timeline Explorer.
- If `$SI` Born is older than `$FN` Born (or ends in `.0000000`), check for timestomping and trust `$FN`, `$UsnJrnl`, Prefetch, and EVTX instead.
- Check host timezone (`SYSTEM\CurrentControlSet\Control\TimeZoneInformation`) and clock skew before merging logs from multiple machines.
