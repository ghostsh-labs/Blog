---
id: windows-memory-internals
title: "Windows Memory Internals: EPROCESS, PEB, VAD, Tokens & Evasion"
summary: "Under-the-hood structures Volatility reads, injection API chains, token privileges, EDR evasion vocabulary, and PE triage caveats."
category: DFIR
pinned: false
date: 2026-12-17
tags: [windows-dfir, methodology, triage, windows]
---

# Windows Memory Internals: EPROCESS, PEB, VAD, Tokens & Evasion

## Why / When

Knowing *what* Volatility and EDRs actually read under the hood stops you from getting tricked by spoofed command lines, spoofed PPIDs, deterministic PE timestamps, or unlinked DLLs.

## Method

### 1. Kernel Structures Volatility Reads
- **`EPROCESS`**: one per process — PID, PPID (`InheritedFromUniqueProcessId`), `CreateTime`/`ExitTime` (FILETIME UTC), `ImageFileName` (truncated to 15 chars!), `Token`, `Peb` pointer, `VadRoot`, `ObjectTable` (handles/mutexes), `ActiveProcessLinks` (doubly linked list walked by `pslist`).
- **Kernel Pool Tags**: `psscan`/`netscan`/`filescan` scan pool memory for 4-byte tags (`Proc`, `Thre`, `File`, `TcpE`/`TcpL`, `Muta`), finding unlinked or terminated objects.
- **`ETHREAD`**: thread start address pointing into **private/unbacked** memory (not a mapped module) is a strong injection indicator.
- **VAD Tree (`VadRoot`)**: tracks every virtual memory region (Private vs Mapped vs Image, protection flags, backing file). Legitimate code is almost always **Image**-backed; **Private + `PAGE_EXECUTE_READWRITE`** is what `malfind` flags.

### 2. The PEB (Process Environment Block — User-Mode)
- Located via `gs:[0x60]` on x64 (`fs:[0x30]` on x86); pointed to by `EPROCESS.Peb`.
- Key x64 fields:
  - `+0x02` `BeingDebugged` & `+0xBC` `NtGlobalFlag` (`0x70` under debugger) — classic anti-debug checks.
  - `+0x18` `Ldr` → `PEB_LDR_DATA` (`InLoadOrder`, `InMemoryOrder`, `InInitializationOrder` module lists). Malware unlinks DLLs here to hide from `dlllist` — catch it with **`windows.ldrmodules`** (present in VAD, `False` across all three `Ldr` lists).
  - `+0x20` `ProcessParameters` → `ImagePathName` (`+0x60`) & `CommandLine` (`+0x70`). Because the PEB is **user-writable**, malware can rewrite its own `CommandLine` after launch — cross-check `windows.cmdline` against creation-time telemetry (`4688` / Sysmon `1`).

### 3. Injection & Hollowing Techniques to Recognize
| Technique | How It Works | Forensic Tell |
|---|---|---|
| **Classic DLL Injection** (`T1055.001`) | Allocates path in target + `CreateRemoteThread(LoadLibrary)` | Shows up in `dlllist` (unsigned DLL in `AppData`/`Temp`), Sysmon `8`/`10`. |
| **Process Hollowing** (`T1055.012`) | Launches benign EXE suspended, unmaps it, maps evil PE, resumes | PEB path/cmdline disagrees with VAD backing file; `malfind` hit in clean system proc. |
| **APC / Early Bird** (`T1055.004`) | Queues malicious APC onto a suspended thread before it runs | Unbacked executable region (`malfind`) + thread start in private memory. |
| **Thread Hijacking** (`T1055.003`) | Suspends live thread, redirects RIP/EIP (`SetThreadContext`), resumes | Thread executing out of unbacked private memory without `CreateRemoteThread`. |
| **Reflective / In-Memory PE** (`T1620`) | Manually maps PE straight into memory (no `LoadLibrary`, no disk file) | Missing from `dlllist`; private RWX VAD (`malfind`) with PE/shellcode bytes. |
| **Module Stomping** (`T1055`) | Overwrites a legit loaded DLL's code section in memory | Looks image-backed, but in-memory DLL bytes differ from the on-disk copy. |
| **In-Memory `.NET`** (`T1620`) | Loads .NET assembly into memory (`execute-assembly`) | `clr.dll` / `clrjit.dll` loaded inside a **non-.NET** host process (Sysmon `7`). |

### 4. Access Tokens, Privileges & EDR Evasion Vocabulary
- **High-value privileges** (`windows.privileges`, `windows.getsids`):
  - `SeDebugPrivilege` — open almost any process including `lsass.exe` (watch Security `4703` token right adjusted → Sysmon `10`).
  - `SeImpersonatePrivilege` (Potato privesc), `SeBackupPrivilege` (read locked hives/`NTDS.dit`), `SeLoadDriverPrivilege` (BYOVD).
- **EDR Evasion terms you'll see in reports**:
  - **User-mode unhooking / direct & indirect syscalls**: reloading clean `ntdll.dll` from disk/`KnownDlls` or invoking kernel syscalls directly to skip EDR userland hooks.
  - **AMSI / ETW patching**: patching `amsi.dll!AmsiScanBuffer` or `ntdll!EtwEventWrite` in memory (code section differs from on-disk DLL).
  - **Sleep obfuscation**: encrypting implant memory while sleeping — hunt by beacon cadence, thread stacks, and unbacked memory while active.
  - **BYOVD**: loading a signed vulnerable driver to kill EDR/PPL from kernel space (watch Sysmon `6`, `System` `7045` kernel driver installs).

## Gotchas

- **PPID can be spoofed (`T1134.004`)**: `PROC_THREAD_ATTRIBUTE_PARENT_PROCESS` lets a loader assign a fake parent PID (and PIDs get reused after exit) — always check `CreateTime` (child must start *after* parent) and EDR/ETW creator telemetry.
- **Modern Windows PE compile timestamps are NOT build dates**: Microsoft uses deterministic/reproducible builds where COFF `TimeDateStamp` is a hash-like value (e.g., Win11 `notepad.exe` shows `1979`, `kernel32.dll` shows `1973`) — never flag an old PE timestamp as suspicious by itself.
- **Memory capture caveats**: live RAM dumps suffer **smearing**, Win10+ compresses pages in memory, and paged-out data sits in `pagefile.sys` (or `hiberfil.sys` under Fast Startup).

## Related

- [Memory Forensics: Injection, Hollowing & Unlinked Artifacts](knowledge.html#advanced-memory-injection)
- [Memory Forensics Triage Workflow](knowledge.html#memory-triage-workflow)
- [ClickFix to CLR RAT Delivery Chain](writeups.html#clickfix-clr-rat)
