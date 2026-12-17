---
id: advanced-memory-injection
title: "Injection, Hollowing & Hidden Procs in RAM"
summary: "How to tell classic DLL injection, reflective loading, process hollowing, and hidden processes apart in Volatility 3."
category: DFIR
pinned: false
date: 2026-12-17
tags: [windows-dfir, triage, windows]
---

# Injection, Hollowing & Hidden Procs in RAM

Basic `pslist` and `netscan` catch noisy malware, but loaders and beacons love hiding inside normal processes like `svchost.exe`, `explorer.exe`, `node.exe`, or `dllhost.exe`.

## Classic DLL injection vs reflective DLL injection
- **Classic (`LoadLibrary`)**: loads a DLL from disk the normal way, so it **shows up in `windows.dlllist`**. Look for unsigned DLLs loaded from `AppData`, `ProgramData`, `Temp`, or `Users\Public`.
- **Reflective DLL / shellcode**: manually mapped straight into private memory (`VirtualAllocEx` + `WriteProcessMemory` + `CreateRemoteThread`) — **missing from `dlllist`** and usually no file on disk. Catch it with `malfind` (flags unbacked `PAGE_EXECUTE_READWRITE` regions) and MemProcFS `findevil.txt`.

```bash
vol -f memory.raw -o ./dump windows.malfind --dump --pid <PID>
vol -f memory.raw windows.vadinfo --pid <PID>
```

## Process hollowing (RunPE)
Attacker spawns a legit signed exe **suspended**, unmaps its real image, writes their own PE into memory, and resumes it.

How to spot it:
- Compare the PEB path/cmdline (`cmdline`, `dlllist`) against what's actually mapped in `vadinfo`. If the image base has no backing file on disk (or RWX protection where a normal exe should be), it's hollowed.
- Look for odd parent-child pairs (like a temp loader spawning `svchost.exe` without `-k`, or `WerFault.exe` making outbound connections in `netscan`).

## Hidden / unlinked processes
- `windows.pslist` walks the active `EPROCESS` linked list — DKOM rootkits unlink themselves here so `pslist` and Task Manager miss them.
- `windows.psscan` scans pool memory for `_EPROCESS` tags, catching both unlinked and recently exited processes.
- **How to tell hidden vs exited**: if a PID is in `psscan`, missing from `pslist`, and has a **blank `ExitTime`**, that's a strong hidden-process red flag. Cross-check `windows.handles` on `csrss.exe` (Windows still tracks live process handles there).

## Dumping & checking what you find
Dump suspicious VADs (`malfind --dump`) or full process memory (`windows.memmap --pid <PID> --dump`) and scan offline:

```bash
floss dump/*.dmp | grep -iE "http|hxxp|powershell|mutex|pipe"
yara -r rules.yar dump/
```

For kernel-level rootkits or BYOVD, check `windows.modules`, `windows.driverscan`, and `windows.callbacks` for unsigned drivers or drivers loaded outside `System32\drivers\`.

## Things that trip you up
- Browsers, `.NET`, Java, and Electron (`node.exe`) create benign RWX regions because of JIT — don't call every `malfind` hit malware without checking the bytes and process context.
- Lots of modern beacons **wipe the `MZ` header** after reflective loading — no `MZ` doesn't mean it's clean; still check the strings/disassembly.
