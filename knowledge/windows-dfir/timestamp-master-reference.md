---
id: timestamp-master-reference
title: "Timestamps Cheat Sheet (Epochs & Conversions)"
summary: "Epoch formulas, quick PowerShell/Python converters, UTC vs local artifacts, timezone math, and a 'when did X happen' chart."
category: DFIR
pinned: false
date: 2026-12-17
tags: [windows-dfir, triage, windows]
---

# Timestamps Cheat Sheet (Epochs & Conversions)

Half of timeline work is just not mixing up UTC vs local time or Chrome microseconds vs Unix seconds.

## Epochs & formulas
Constants worth memorizing:
- **1601 → 1970** = `11,644,473,600` seconds
- **1970 → 2001** = `978,307,200` seconds

| Source | Stored as | Epoch | Convert to Unix sec |
|---|---|---|---|
| **Windows (NTFS, Registry, LNK, EVTX)** | FILETIME (100 ns ticks) | `1601-01-01` UTC | `val / 10,000,000 - 11,644,473,600` |
| **Linux / Unix / APIs** | Seconds *(JS uses ms)* | `1970-01-01` UTC | as-is *(or `/ 1000` for ms)* |
| **Chrome / Edge (WebKit)** | Microseconds | `1601-01-01` UTC | `val / 1,000,000 - 11,644,473,600` |
| **Firefox (PRTime)** | Microseconds | `1970-01-01` UTC | `val / 1,000,000` |
| **macOS / iOS (Cocoa)** | Seconds | `2001-01-01` UTC | `val + 978,307,200` |
| **FAT / exFAT (USB)** | Local time *(FAT = 2 s mod)* | `1980` | exFAT adds a UTC-offset byte |
| **Excel / OLE (OADate)** | Float days | `1899-12-30` | n/a |

## Quick converters (with sanity-check numbers)
Good anchor values to make sure a script isn't off by an hour or an epoch:
- FILETIME `133500000000000000` = `2024-01-17T21:20:00Z`
- Unix `1730000000` = `2024-10-27T03:33:20Z`
- WebKit `13400000000000000` = `2025-08-18T14:13:20Z`
- Cocoa `750000000` = `2024-10-07T13:20:00Z`

```powershell
# Built-in Windows FILETIME decoder
w32tm /ntte 133500000000000000

# PowerShell (always force UTC explicitly)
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

## UTC vs local & timezone math
- **Stored in UTC**: NTFS, Registry key Last-Write, EVTX (`SystemTime`), Prefetch, LNK, Jump Lists, SRUM, browser DBs, PE `TimeDateStamp`, IIS logs (default), PST/OST.
- **Stored in local time (convert!)**: FAT/exFAT, `setupapi.dev.log`, Linux `syslog`/`auth.log` (no year/TZ), `last`/`who`, Event Viewer & Explorer UI displays. Check the header line on `pfirewall.log`.
- **Windows timezone**: `HKLM\SYSTEM\CurrentControlSet\Control\TimeZoneInformation` → `UTC = local + ActiveTimeBias` (in minutes; positive = west of UTC). Note signed DWORDs sometimes show unsigned (e.g., `4294967236` = `-60` for `DaylightBias`).
- **Clock skew**: Kerberos breaks past ~5 min skew (`KRB_AP_ERR_SKEW`). Pair a shared event across two boxes (like source `4648` ↔ target `4624`) to measure clock drift, and check Security `4616` for big manual clock jumps (small `w32time` syncs are normal noise).

## "When did X happen?" quick lookup
| Question | Check here first | Catch |
|---|---|---|
| **First / last run** | Prefetch `.pf` (Born ≈ first, Mod ≈ last + 8 runs), BAM, UserAssist, `4688`/Sysmon `1` | **ShimCache is file Modified, NOT last run** |
| **File arrived** | `$FN`/`$SI` Born, USN `FILE_CREATE`, `Zone.Identifier`, browser downloads | Copy/extract leaves `Born > Modified` (normal) |
| **File opened / folder viewed** | LNK (Born ≈ first, Mod ≈ last), Jump Lists, RecentDocs, ShellBags | Needs Explorer/shell use |
| **File deleted** | USN `FILE_DELETE`, Recycle Bin `$I` | **NTFS MFT has no "deleted at" field** |
| **USB connect / remove** | `USBSTOR` Props `0066` (connect) / `0067` (remove), `setupapi.dev.log` | `setupapi.dev.log` is **local time** |
| **Boot / shutdown** | System `6005`/`6006`/`6008`/`1074`, Kernel-Power `41` | Fast Startup hibernates instead of cold boot |
| **AD last logon** | `lastLogon` (exact, per-DC) vs `lastLogonTimestamp` (replicated) | `lastLogonTimestamp` lags **9–14 days** |

## Traps I ran into
- **PowerShell string-cast trap**: `[datetime]'2001-01-01T00:00:00Z'` silently converts to local time (`Kind=Local`), which threw off my math across DST. Use `[datetime]::new(..., [DateTimeKind]::Utc)` or `[DateTimeOffset]::Parse(...)`.
- **Stomp + rename hides `$SI < $FN`**: renaming/moving a file on the same NTFS volume makes the kernel re-sync `$FN` from the stomped `$SI`. Check `$UsnJrnl` (`BASIC_INFO_CHANGE` + `RENAME_*`), MFT record order, Sysmon `2`, and Prefetch/Amcache too.
- **Unix `ctime` is metadata Change, not Creation** (same as NTFS `$SI` Changed).
