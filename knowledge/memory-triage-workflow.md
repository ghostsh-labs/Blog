---
id: memory-triage-workflow
title: "Memory Forensics Triage Workflow"
summary: "Six-step Volatility 3 and MemProcFS triage order for finding rogue processes, injected code, and C2 sockets in RAM."
category: DFIR
pinned: false
date: 2026-12-17
tags: [methodology, triage, windows]
---

# Memory Forensics Triage Workflow

## Why / When

Use when investigating fileless malware, process hollowing/injection, in-memory C2 beacons, or whenever disk artifacts alone don't explain what actually ran. Always work through RAM in a fixed order so you don't miss unlinked processes or hidden payloads.

## Method

### 1. Identify OS Context & Baseline Processes
- Confirm OS build/architecture, then compare active processes (`pslist`) against pool-tag scanning (`psscan`) and parent-child trees (`pstree`):

```bash
vol -f memory.raw windows.info
vol -f memory.raw windows.pstree
vol -f memory.raw windows.psscan
```

- Check core Windows processes against normal baselines: wrong path (e.g., `svchost.exe` outside `System32`), rogue parent (`svchost.exe` not spawned by `services.exe`), multiple `lsass.exe` instances, or misspelled names (`scvhost.exe`).

### 2. Inspect Command Lines & Active Network Sockets
- Pull execution arguments and open/recent sockets, then map suspicious remote IPs/ports back to owning PIDs:

```bash
vol -f memory.raw windows.cmdline
vol -f memory.raw windows.netscan
```

### 3. Hunt Code Injection & Loaded Modules
- Scan for private executable (`PAGE_EXECUTE_READWRITE`) memory regions — classic sign of reflective DLL injection, Cobalt Strike beacons, or hollowed processes — and check loaded DLLs for sideloading:

```bash
vol -f memory.raw -o ./dump windows.malfind --dump
vol -f memory.raw windows.dlllist --pid <PID>
```

- Look for `MZ` (`4D 5A`) PE headers or shellcode prologues in `malfind` output.

### 4. Fast Parallel Check With MemProcFS
- Mount the image in forensic mode to get automated anomaly flags (`findevil.txt`), extracted process memory, and a unified memory timeline:

```powershell
memprocfs.exe -mount m -device memory.raw -forensic 1
type M:\forensic\findevil\findevil.txt
```

### 5. Carve Payloads & Check Persistence in Memory
- Dump cached executables/scripts and check in-memory services and registry persistence keys:

```bash
vol -f memory.raw windows.filescan | grep -i "suspect"
vol -f memory.raw -o ./dump windows.dumpfiles --virtaddr <ADDR>
vol -f memory.raw windows.svcscan
```

### 6. Hash & Analyze Extracted Artifacts
- SHA-256 hash every dumped `.dmp`/PE file, run `strings`/`floss` and `yara`/`capa` offline, and pivot any recovered C2 strings or mutexes back to disk/network telemetry.

## Gotchas

- **JIT engines create benign RWX memory**: browsers, `.NET`/CLR apps, and Electron (`node.exe`) routinely trigger `malfind` hits — always check the owning process, thread start address, and dumped bytes before calling it injection.
- **Unlinked ≠ always malicious**: `psscan` surfaces recently exited processes too; check the `ExitTime` column before flagging a process as DKOM/hidden.
- **Dump RAM before isolating via reboot**: powering down or restarting wipes volatile evidence permanently.

## Related

- [ClickFix & Staged Loader Triage Checklist](knowledge.html#clickfix-loader-triage)
- [ClickFix, CastleLoader, and the Second node.exe](writeups.html#castleloader-finger-hollowed-agent)
