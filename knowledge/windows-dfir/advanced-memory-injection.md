---
id: advanced-memory-injection
title: "Memory Forensics: Injection, Hollowing & Unlinked Artifacts"
summary: "How I distinguish classic DLL injection, reflective loading, process hollowing, and hidden processes in Volatility 3 and MemProcFS."
category: DFIR
pinned: false
date: 2026-12-17
tags: [windows-dfir, methodology, triage, windows]
---

# Memory Forensics: Injection, Hollowing & Unlinked Artifacts

## Why / When

Basic `pslist` and `netscan` catch noisy malware, but loaders, C2 beacons, and hollowed agents hide inside legitimate Windows processes. Use this breakdown when a normal-looking process (`svchost.exe`, `explorer.exe`, `node.exe`, `dllhost.exe`) has weird network traffic or suspicious behavior.

## Method

### 1. Classic DLL Injection vs Reflective DLL Injection
- **Classic (`LoadLibrary`)**:
  - The malicious DLL is loaded from disk via standard Windows loader calls, so it **appears in the PEB module lists** (`windows.dlllist --pid <PID>`).
  - Look for unsigned DLLs loaded from `AppData`, `ProgramData`, `Temp`, or `Users\Public`.
- **Reflective DLL Injection / Shellcode**:
  - Mapped directly into private virtual memory (`VirtualAllocEx` + `WriteProcessMemory` + `CreateRemoteThread`) — **missing from `dlllist`** and often has no file on disk.
  - Catch it with `windows.malfind` (looks for private executable VADs — `PAGE_EXECUTE_READWRITE` — with no backing file on disk) and MemProcFS `M:\forensic\findevil\findevil.txt`.

```bash
vol -f memory.raw -o ./dump windows.malfind --dump --pid <PID>
vol -f memory.raw windows.vadinfo --pid <PID>
```

### 2. Process Hollowing (RunPE)
- **What happens**: attacker launches a legitimate signed binary in a **suspended** state, unmaps its real image, writes a malicious PE into its address space, and resumes the thread.
- **How I spot it**:
  - Compare the PEB `ImagePathName` / `CommandLine` (`cmdline`, `dlllist`) against the actual file-backed mapping in `vadinfo` — if the image base VAD has **no mapped file** (or wrong protection `PAGE_EXECUTE_READWRITE`) where the legitimate EXE should sit, it's hollowed.
  - Check **parent-child anomalies** (e.g., `explorer.exe` or a temp loader spawning a suspended `svchost.exe` or `WerFault.exe` with missing/bogus arguments) and unexpected network sockets in `netscan`.

### 3. Hidden / Unlinked Processes
- `windows.pslist` walks the active doubly-linked `EPROCESS` list — DKOM rootkits unlink a process here so live tools and `pslist` skip it.
- `windows.psscan` scans physical memory for `_EPROCESS` pool tags, surfacing both **unlinked** and **recently exited** processes.
- Cross-check suspicious PIDs against:
  - `ExitTime` (blank `ExitTime` in `psscan` + missing from `pslist` = strong hidden-process red flag).
  - `windows.handles` on `csrss.exe` (Windows tracks live process/thread handles inside `csrss.exe` even if unlinked from `ActiveProcessLinks`).

### 4. Extracting & Inspecting In-Memory Payloads
- Dump injected regions (`malfind --dump`) or full process memory (`windows.memmap --pid <PID> --dump`), then scan offline:

```bash
floss dump/*.dmp | grep -iE "http|hxxp|powershell|mutex|pipe"
yara -r rules.yar dump/
```

- For kernel-level persistence/rootkits, check `windows.modules`, `windows.driverscan`, and `windows.callbacks` for unsigned drivers or drivers loaded from non-`System32\drivers\` paths.

## Gotchas

- **Don't chase every `malfind` hit blindly**: JIT compilers (Chrome/Edge, `.NET` CLR, Java, Electron/`node.exe`) legitimately allocate RWX memory — check for `MZ` headers, shellcode prologues, or network/parent anomalies first.
- **Stomped PE headers (`MZ` wiped)**: modern C2 frameworks zero out the `MZ`/`PE` header in memory after reflective loading — lack of `MZ` in an unbacked RWX region does **not** mean it's benign; inspect the disassembly or strings anyway.
- **Match memory timestamps to disk**: a hollowed process still leaves parent creation (`4688`), Prefetch, and network connections to confirm how the loader started.

## Related

- [Memory Forensics Triage Workflow](knowledge.html#memory-triage-workflow)
- [ClickFix, CastleLoader, and the Second node.exe](writeups.html#castleloader-finger-hollowed-agent)
- [ClickFix to CLR RAT Delivery Chain](writeups.html#clickfix-clr-rat)
