---
id: ntfs-mft-usnjrnl-vss
title: "NTFS Internals, $MFT, $UsnJrnl & Volume Shadow Copies"
summary: "How I parse $MFT, $UsnJrnl ($J), $LogFile, and Volume Shadow Copies to reconstruct deleted files, staging, and timestomping."
category: DFIR
pinned: false
date: 2026-12-17
tags: [windows-dfir, methodology, triage, windows]
---

# NTFS Internals, $MFT, $UsnJrnl & Volume Shadow Copies

## Why / When

When an attacker drops a payload, stages an archive, and deletes it before I get on the box, the filesystem metadata is usually still sitting in `$MFT`, `$UsnJrnl`, and Volume Shadow Copies. Knowing how NTFS stores records and updates timestamps lets me prove file activity even after cleanup.

## Method

### 1. $MFT Structure, Layers & Resident Data
- **Three NTFS layers**: **Filename** (`$FN` + `$I30` directory index) → **Metadata** (1024-byte `$MFT` record starting with `FILE`) → **Data** (4 KB clusters tracked in `$Bitmap`, content in `$DATA`).
- **64-bit File Reference**: 48-bit **MFT Record Number** + 16-bit **Sequence Number** (increments on record reuse so stale references to deleted files stand out). Hard links appear as multiple `$FN` attributes in one record.
- **First 12 MFT metadata files**: `0 $MFT`, `1 $MFTMirr`, `2 $LogFile`, `3 $Volume`, `4 $AttrDef`, `5 .` (root), `6 $Bitmap`, `7 $Boot`, `8 $BadClus`, `9 $Secure`, `10 $UpCase`, `11 $Extend` (holds `$UsnJrnl`, `$ObjId`, `$Quota`, `$Reparse`).
- **Key attribute codes**: `0x10` `$STANDARD_INFORMATION`, `0x20` `$ATTRIBUTE_LIST`, `0x30` `$FILE_NAME`, `0x40` `$OBJECT_ID` (LNK link tracking), `0x80` `$DATA` (unnamed = main stream; named = ADS), `0x90`/`0xA0`/`0xB0` (`$I30` directory indexes), `0xC0` `$REPARSE_POINT` (symlinks/junctions/OneDrive).
- **Resident files** (small files fitting inside the ~1 KB record — `.bat`/`.ps1` scripts, ransom notes, `Zone.Identifier` ADS) live **inside the `$MFT` record itself** (`$DATA`), so content can survive even after clusters are reused.
- **Slack**: **file slack** sits at the tail of the last allocated cluster; **`$I30` directory slack** often retains names and timestamps of deleted files in a folder.
- Parse `$MFT` with `MFTECmd` and check `InUse=False` rows for deleted payloads and staging archives:

```powershell
MFTECmd.exe -f C:\kape_out\C\$MFT --csv C:\parsed\mft\
```

### 2. $STANDARD_INFORMATION ($SI) vs $FILE_NAME ($FN)
- Each MFT record keeps two sets of MACB timestamps (Modified, Accessed, MFT Changed, Born):
  - **`$SI`**: what Windows Explorer and standard tools display; writable from user-space APIs (easy to timestomp).
  - **`$FN`**: managed by the kernel on file create, move, or rename; cannot be directly set by normal Win32 APIs.
- **Quick MACB behavior rules**:
  - *Copy*: `$SI` Modified stays from the source; `$SI` Born/Accessed/Changed and `$FN` timestamps update to copy time (`M < B` is normal for copied/downloaded files).
  - *Move (same volume)*: `$SI` M/A/B preserved; `$SI` C updates.
  - *Move (different volume)*: behaves like copy + delete (Born resets to move time).

### 3. $UsnJrnl ($J) & $LogFile
- **`C:\$Extend\$UsnJrnl:$J`** logs filesystem change events (`FILE_CREATE`, `DATA_OVERWRITE`, `RENAME_OLD_NAME`/`RENAME_NEW_NAME`, `FILE_DELETE`, `CLOSE`).
- Always pass `-m $MFT` to `MFTECmd` so it resolves parent entry numbers into full readable paths:

```powershell
MFTECmd.exe -f C:\kape_out\C\$Extend\$J -m C:\kape_out\C\$MFT --csv C:\parsed\usn\
```

- **`$LogFile`** is NTFS's transactional recovery journal — short retention (hours), but high precision for very recent file creates/renames/deletes right before capture.

### 4. Volume Shadow Copies (VSS)
- Shadow copies preserve prior snapshots of files, registry hives, and EVTX logs — huge when an attacker cleared logs or deleted a binary before triage:

```powershell
vssadmin list shadows
mklink /d C:\vss1 \\?\GLOBALROOT\Device\HarddiskVolumeShadowCopy1\
```

- Browse `C:\vss1` read-only (or point KAPE/EZTools at it) to recover pre-tamper hives, event logs, or deleted tools. Remove the symlink with `rmdir C:\vss1` when finished (never use `del` or `rd /s`).

## Gotchas

- **Don't rely on `$UsnJrnl` alone for old breaches**: `$J` is a circular buffer capped in size (often 32MB); on busy servers it can roll over in days or hours.
- **Never run `del` or `rd /s` on a mounted VSS symlink**: remove only the link with `rmdir C:\vss1`.
- **Collect ADS with KAPE `--vhdx`**: copying files onto FAT32/non-NTFS shares strips Alternate Data Streams like `Zone.Identifier`.

## Related

- [Detecting Anti-Forensics & Evidence Tampering](knowledge.html#anti-forensics-detection)
- [Timeline & Super Timeline Analysis Workflow](knowledge.html#super-timeline-workflow)
