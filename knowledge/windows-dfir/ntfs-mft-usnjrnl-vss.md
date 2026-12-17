---
id: ntfs-mft-usnjrnl-vss
title: "NTFS, $MFT, $UsnJrnl & Shadow Copies"
summary: "Notes on how NTFS stores files, why $SI vs $FN matters, parsing $UsnJrnl, and checking Volume Shadow Copies."
category: DFIR
pinned: false
date: 2026-12-17
tags: [windows-dfir, triage, windows]
---

# NTFS, $MFT, $UsnJrnl & Shadow Copies

Even after an attacker deletes payloads or staging zips, NTFS metadata usually still tells you what was there.

## How NTFS is laid out
Three layers to keep straight:
- **Filename layer**: `$FILE_NAME` (`$FN`) attributes + `$I30` directory indexes
- **Metadata layer**: `$MFT` records (1024 bytes each, start with `FILE`)
- **Data layer**: 4 KB clusters tracked in `$Bitmap`, actual content in `$DATA`

Quick `$MFT` facts worth remembering:
- Each file reference is 64-bit: **48-bit record number + 16-bit sequence number** (sequence increments whenever a record gets reused, which exposes stale references to deleted files).
- **Resident files**: tiny files (~under ~700 bytes like small `.bat`/`.ps1` scripts, ransom notes, or `Zone.Identifier`) live right *inside* the `$MFT` record itself, so the contents can survive even after disk clusters get reused.
- **Slack**: file slack sits at the end of the last cluster; **`$I30` directory slack** can keep old names and timestamps of deleted files in a folder.
- **First 12 MFT system files**: `0 $MFT`, `1 $MFTMirr`, `2 $LogFile`, `3 $Volume`, `4 $AttrDef`, `5 .` (root), `6 $Bitmap`, `7 $Boot`, `8 $BadClus`, `9 $Secure`, `10 $UpCase`, `11 $Extend` (holds `$UsnJrnl`, `$ObjId`, `$Quota`, `$Reparse`).
- **Common attribute codes**: `0x10` `$SI`, `0x20` `$ATTRIBUTE_LIST`, `0x30` `$FN`, `0x40` `$OBJECT_ID` (LNK tracking), `0x80` `$DATA` (unnamed = file, named = ADS), `0x90`/`0xA0`/`0xB0` (`$I30`), `0xC0` `$REPARSE_POINT` (symlinks/OneDrive).

```powershell
MFTECmd.exe -f C:\kape_out\C\$MFT --csv C:\parsed\mft\
```

Check `InUse=False` rows in the CSV for deleted files.

## $SI vs $FN timestamps
Every MFT record stores two sets of MACB timestamps (Modified, Accessed, MFT Changed, Born):
- **`$SI` (`0x10`)**: what Explorer shows; user-mode code can change it easily (timestomping).
- **`$FN` (`0x30`)**: maintained by the kernel on create/move/rename; much harder to fake directly.

Basic copy/move rules:
- **Copy**: new Born, keeps source Modified (`Born > Modified` is totally normal for copied or extracted files).
- **Move / rename (same volume)**: `$SI` M/A/B stay put, `$SI` Changed updates — and heads up, the kernel re-syncs `$FN` from `$SI` on rename/move.
- **Move (different volume)**: acts like copy + delete (Born resets).

## $UsnJrnl ($J) & $LogFile
- `C:\$Extend\$UsnJrnl:$J` tracks file creates, renames, overwrites, deletes, and `BASIC_INFO_CHANGE` (timestomp tell).
- Always pass `-m $MFT` to `MFTECmd` so it resolves full readable paths instead of just parent numbers:

```powershell
MFTECmd.exe -f C:\kape_out\C\$Extend\$J -m C:\kape_out\C\$MFT --csv C:\parsed\usn\
```

- `$LogFile` is NTFS's short-term transaction journal (usually hours of history, super granular for recent changes).

## Volume Shadow Copies (VSS)
Shadow copies keep older snapshots of files, registry hives, and EVTX logs — huge if logs were cleared or tools got deleted:

```powershell
vssadmin list shadows
mklink /d C:\vss1 \\?\GLOBALROOT\Device\HarddiskVolumeShadowCopy1\
```

Remove the symlink with `rmdir C:\vss1` when done — **never** run `del` or `rd /s` on it.

## Watch out for
- `$UsnJrnl` is a rolling buffer (often ~32MB), so busy servers can wrap it in days or even hours.
- Use KAPE `--vhdx` when collecting so you don't strip Alternate Data Streams like `Zone.Identifier` on non-NTFS transfers.
