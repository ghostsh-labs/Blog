---
id: timestamp-master-reference
title: "Timestamps Master Reference (Epochs, MACB & Conversions)"
summary: "Epoch conversion formulas, anchor sanity values, UTC vs local artifacts, timezone math, and a quick 'when did X happen' lookup."
category: DFIR
pinned: false
date: 2026-12-17
tags: [windows-dfir, methodology, triage, windows]
---

# Timestamps Master Reference (Epochs, MACB & Conversions)

## Why / When

Half of timeline analysis is knowing what a timestamp *actually* means and not mixing UTC with local time or Chrome microseconds with Unix seconds. Keep this open whenever converting raw values or sanity-checking a tool's output.

## Method

### 1. Formats & Epochs
- Offsets to remember: **1601 → 1970** = `11,644,473,600` sec · **1970 → 2001** = `978,307,200` sec

| Source | Stored As | Epoch | Convert to Unix Sec |
|---|---|---|---|
| **Windows (NTFS, Registry, LNK, EVTX)** | FILETIME (100 ns ticks) | `1601-01-01` UTC | `val / 10,000,000 - 11,644,473,600` |
| **Linux / Unix / APIs** | Seconds *(JS uses ms)* | `1970-01-01` UTC | as-is *(or `/ 1000` for ms)* |
| **Chrome / Edge (WebKit)** | Microseconds | `1601-01-01` UTC | `val / 1,000,000 - 11,644,473,600` |
| **Firefox (PRTime)** | Microseconds | `1970-01-01` UTC | `val / 1,000,000` |
| **macOS / iOS (Cocoa)** | Seconds | `2001-01-01` UTC | `val + 978,307,200` |
| **FAT / exFAT (USB)** | Local time *(FAT = 2 s mod)* | `1980` | exFAT adds a UTC-offset byte |
| **Excel / OLE (OADate)** | Float days | `1899-12-30` | n/a |

### 2. Quick Conversion One-Liners (With Anchor Values)
Sanity anchors: FILETIME `133500000000000000` = `2024-01-17T21:20:00Z` · Unix `1730000000` = `2024-10-27T03:33:20Z` · WebKit `13400000000000000` = `2025-08-18T14:13:20Z` · Cocoa `750000000` = `2024-10-07T13:20:00Z`.

```powershell
# Built-in Windows FILETIME decoder
w32tm /ntte 133500000000000000

# PowerShell (always construct UTC explicitly)
[datetime]::FromFileTimeUtc(133500000000000000).ToString("o")
[DateTimeOffset]::FromUnixTimeSeconds(1730000000).UtcDateTime
[datetime]::FromFileTimeUtc([int64](13400000000000000 * 10))
[datetime]::new(2001,1,1,0,0,0,[DateTimeKind]::Utc).AddSeconds(750000000)
```

```python
import datetime as D
E1601 = D.datetime(1601, 1, 1, tzinfo=D.timezone.utc)
E1601 + D.timedelta(microseconds=133500000000000000 // 10)  # FILETIME
E1601 + D.timedelta(microseconds=13400000000000000)         # Chrome/WebKit
D.datetime.fromtimestamp(1730000000, D.timezone.utc)        # Unix
D.datetime(2001, 1, 1, tzinfo=D.timezone.utc) + D.timedelta(seconds=750000000)  # Cocoa
```

### 3. UTC vs Local & Windows Time Zone Math
- **Stored in UTC**: NTFS, Registry key Last-Write, EVTX (`SystemTime`), Prefetch internals, LNK, Jump Lists, SRUM, browser SQLite DBs, PE `TimeDateStamp`, IIS logs (default), PST/OST.
- **Stored in Local time (convert!)**: FAT/exFAT, `setupapi.dev.log`, Linux `syslog`/`auth.log` (no year/TZ), `last`/`who`, Event Viewer & Explorer UI displays. Read the header line on `pfirewall.log` first.
- **Host timezone**: `HKLM\SYSTEM\CurrentControlSet\Control\TimeZoneInformation` → `UTC = local + ActiveTimeBias` (in minutes; positive = west of UTC). Note signed DWORDs may display unsigned (e.g., `4294967236` = `-60` for `DaylightBias`).
- **Clock skew**: Kerberos tolerates ~5 min skew (`KRB_AP_ERR_SKEW`). To align two hosts, pair a shared event (source `4648` ↔ target `4624`, or EDR ↔ firewall), record the delta, and document the offset. Check Security `4616` for large deliberate time jumps (routine `w32time` syncs are noisy).

### 4. "When Did X Happen?" Quick Lookup
| Question | Check Here First | Key Caveat |
|---|---|---|
| **First / last run** | Prefetch `.pf` (Born ≈ first, Mod ≈ last + 8 runs), BAM, UserAssist, `4688`/Sysmon `1` | **ShimCache is file Modified, NOT last run.** |
| **File arrived** | `$FN`/`$SI` Born, USN `FILE_CREATE`, `Zone.Identifier`, browser downloads | Copy/extract leaves `Born > Modified` (normal). |
| **File opened / folder browsed** | LNK (Born ≈ first, Mod ≈ last), Jump Lists, RecentDocs, ShellBags | Requires Explorer/shell interaction. |
| **File deleted** | USN `FILE_DELETE`, Recycle Bin `$I` | **NTFS MFT has no "deleted at" timestamp.** |
| **USB connect / remove** | `USBSTOR` Props `0066` (connect) / `0067` (remove), `setupapi.dev.log` | `setupapi.dev.log` is **local time**. |
| **Boot / shutdown** | System `6005`/`6006`/`6008`/`1074`, Kernel-Power `41` | Fast Startup hibernates instead of cold boot. |
| **AD last logon** | `lastLogon` (exact, per-DC) vs `lastLogonTimestamp` (replicated) | `lastLogonTimestamp` lags **9–14 days**. |

## Gotchas

- **Stomp + rename hides `$SI < $FN`**: renaming or moving a file on the same NTFS volume causes the kernel to re-sync `$FN` from the current `$SI`. Always corroborate with `$UsnJrnl` (`BASIC_INFO_CHANGE` + `RENAME_*`), MFT entry ordering, Sysmon `2`, and Prefetch/Amcache.
- **PowerShell string-cast trap**: `[datetime]'2001-01-01T00:00:00Z'` silently converts to **local time** (`Kind=Local`), poisoning math across DST. Always use `[datetime]::new(..., [DateTimeKind]::Utc)` or `[DateTimeOffset]::Parse(...)`.
- **Unix `ctime` is metadata Change, not Creation** — same as NTFS `$SI` Changed (`C` in MACB).

## Related

- [NTFS Internals, $MFT, $UsnJrnl & Volume Shadow Copies](knowledge.html#ntfs-mft-usnjrnl-vss)
- [Timeline & Super Timeline Analysis Workflow](knowledge.html#super-timeline-workflow)
- [Detecting Anti-Forensics & Evidence Tampering](knowledge.html#anti-forensics-detection)
