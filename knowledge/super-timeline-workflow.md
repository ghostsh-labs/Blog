---
id: super-timeline-workflow
title: "Timeline & Super Timeline Analysis Workflow"
summary: "How to build, slice, and read targeted mini-timelines and Plaso super timelines without drowning in noise."
category: DFIR
pinned: false
date: 2026-12-17
tags: [methodology, triage, windows, linux]
---

# Timeline & Super Timeline Analysis Workflow

## Why / When

Single artifacts tell you *what* happened; timelines show *in what order* and expose gaps where an attacker wiped logs or timestomped files. Reach for a targeted mini-timeline first during active IR, and a full super timeline when you need deep cross-artifact correlation.

## Method

### 1. Start With a Targeted Mini-Timeline (Fastest)
- Parse high-signal artifacts with EZTools (`EvtxECmd`, `MFTECmd` on `$MFT` + `$J`, `PECmd`, `AmcacheParser`, `LECmd`, `SBECmd`) and load the CSVs into **Timeline Explorer**.
- Normalize everything to **UTC** before correlating across hosts or logs.

### 2. Build a Super Timeline When Needed (Plaso)
- Extract timestamps across disk images or KAPE containers, then slice strictly around your incident window:

```bash
log2timeline.py --storage-file case.plaso /cases/evidence.E01
psort.py -o l2tcsv -w timeline_slice.csv case.plaso "date > '2026-01-10 00:00:00' AND date < '2026-01-12 23:59:59'"
```

### 3. Anchor and Widen Around a Pivot Timestamp
- Pick one high-confidence **pivot event** (phishing download, first C2 beacon, `7045` service install, or rogue `4624` logon).
- Inspect **±15 to 60 minutes** around the pivot:
  - **Before the pivot**: look for initial delivery (browser history, `Zone.Identifier`, LNK, `RunMRU`, inbound RDP/VPN).
  - **After the pivot**: look for dropped files (`$MFT`/`$J`), execution (`Prefetch`/`4688`/`4104`), persistence (`Tasks`, `Services`, `Run` keys), and lateral movement (`4624` Type 3/10, `5145`).

### 4. Filter Noise & Spot Clusters
- Filter out noisy benign paths (browser cache churn, Windows Update, AV signature updates) only **after** noting the rough window — never delete rows from your master CSV.
- Look for **activity clusters**: a 2-second burst of `.zip` creation → `.exe` drop → Prefetch `.pf` creation → Scheduled Task XML creation is a strong execution chain even without EDR.

## Gotchas

- **Don't open an unsliced super timeline in Excel**: raw `log2timeline` output can hit millions of rows and crash spreadsheets — always time-slice with `psort.py` first.
- **Watch `$SI` vs `$FN` discrepancies**: if a file's `$SI` Born time is older than `$FN` Born (or has `.0000000` zeroed subseconds), flag timestomping and trust `$FN`, `$UsnJrnl`, Prefetch, and EVTX instead.
- **Clock skew breaks cross-host correlation**: record each host's timezone (`SYSTEM\CurrentControlSet\Control\TimeZoneInformation`) and NTP offset before merging multi-host timelines.

## Related

- [Correlating Windows Evidence of Execution](knowledge.html#evidence-of-execution-correlation)
- [Ransomware Lifecycle: Working Backwards from Attacker TTPs](knowledge.html#ransomware-lifecycle-backwards)
