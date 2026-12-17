---
id: memory-triage-workflow
title: "Memory Triage Order (Volatility 3 & MemProcFS)"
summary: "My quick 6-step order for walking through a RAM dump without missing hidden processes or injected payloads."
category: DFIR
pinned: false
date: 2026-12-17
tags: [methodology, triage, windows]
---

# Memory Triage Order (Volatility 3 & MemProcFS)

Working through a memory dump in a fixed order keeps you from getting lost in plugins.

## 1. OS info & process baseline
Check OS build, then compare active processes (`pslist`/`pstree`) against pool scanning (`psscan`):

```bash
vol -f memory.raw windows.info
vol -f memory.raw windows.pstree
vol -f memory.raw windows.psscan
```

Look for basic weirdness first: `svchost.exe` outside `System32`, `svchost.exe` not spawned by `services.exe`, more than one `lsass.exe`, or typo names (`scvhost.exe`).

## 2. Command lines & network sockets
Pull arguments and connections, then match any sketchy remote IP/port back to its PID:

```bash
vol -f memory.raw windows.cmdline
vol -f memory.raw windows.netscan
```

## 3. Code injection & loaded DLLs
Check for unbacked `PAGE_EXECUTE_READWRITE` regions (reflective DLLs, beacons, hollowed procs) and unsigned DLLs loaded from user folders:

```bash
vol -f memory.raw -o ./dump windows.malfind --dump
vol -f memory.raw windows.dlllist --pid <PID>
```

Look for `MZ` (`4D 5A`) headers or shellcode prologues in `malfind` output.

## 4. Quick second opinion with MemProcFS
Mounting the dump in forensic mode gives you `findevil.txt` and auto-timelines right away:

```powershell
memprocfs.exe -mount m -device memory.raw -forensic 1
type M:\forensic\findevil\findevil.txt
```

## 5. Carve files & check services
Grab cached files from RAM and check for sketchy services:

```bash
vol -f memory.raw windows.filescan | grep -i "suspect"
vol -f memory.raw -o ./dump windows.dumpfiles --virtaddr <ADDR>
vol -f memory.raw windows.svcscan
```

## 6. Hash & scan whatever you dumped
SHA-256 hash every dumped file, run `strings` / `floss` and `yara` / `capa`, then pivot any recovered C2 URLs, mutexes, or pipe names back to disk and network logs.

## Stuff to keep in mind
- Browsers, `.NET`/CLR apps, and Electron (`node.exe`) create benign RWX memory all the time because of JIT — don't panic on every `malfind` hit without checking the owning process and bytes.
- `psscan` shows recently exited processes too. Check `ExitTime` before calling a process hidden/DKOM.
- Dump RAM *before* rebooting — a reboot wipes it permanently.
