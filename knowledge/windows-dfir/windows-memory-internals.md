---
id: windows-memory-internals
title: "Windows Memory Internals (EPROCESS, PEB, VAD & Evasion)"
summary: "Under-the-hood structures Volatility reads, injection cheat chart, token privs, EDR evasion terms, and PE timestamp caveats."
category: DFIR
pinned: false
date: 2026-12-17
tags: [windows-dfir, triage, windows]
---

# Windows Memory Internals (EPROCESS, PEB, VAD & Evasion)

Understanding what Volatility and EDRs actually read keeps you from falling for spoofed command lines, fake PPIDs, or weird PE compile dates.

## Kernel structures Volatility reads
- **`EPROCESS`**: one per process. Holds PID, PPID, `CreateTime`/`ExitTime` (UTC FILETIME), `ImageFileName` (truncated at 15 chars!), `Token`, `Peb` pointer, `VadRoot`, `ObjectTable` (handles/mutexes), and `ActiveProcessLinks` (the linked list `pslist` walks).
- **Pool tags**: `psscan`/`netscan`/`filescan` scan kernel pool memory for 4-byte tags (`Proc`, `Thre`, `File`, `TcpE`/`TcpL`, `Muta`), so they find unlinked or recently exited objects.
- **`ETHREAD`**: if a thread's start address points into **private/unbacked** memory (not a loaded module), that's a strong injection clue.
- **VAD Tree (`VadRoot`)**: tracks every virtual memory region (Private vs Mapped vs Image, permissions, backing file). Legit code is almost always **Image**-backed; **Private + `PAGE_EXECUTE_READWRITE`** is what `malfind` flags.

## The PEB (user-mode, per process)
Lives at `gs:[0x60]` on x64 (`fs:[0x30]` on x86); `EPROCESS.Peb` points to it.
- `+0x02` `BeingDebugged` & `+0xBC` `NtGlobalFlag` (`0x70` under debugger) — common anti-debug checks.
- `+0x18` `Ldr` → three module lists (`InLoadOrder`, `InMemoryOrder`, `InInitializationOrder`). If malware unlinks a DLL here to hide from `dlllist`, **`windows.ldrmodules`** catches it (present in VAD, `False` in all three `Ldr` lists).
- `+0x20` `ProcessParameters` → `ImagePathName` (`+0x60`) & `CommandLine` (`+0x70`). Because the PEB is **user-writable**, malware can overwrite its own `CommandLine` after launch — always compare `windows.cmdline` against `4688` / Sysmon `1`.

## Injection & hollowing quick chart
| Technique | How it works | What gives it away |
|---|---|---|
| **Classic DLL injection** (`T1055.001`) | Writes DLL path + `CreateRemoteThread(LoadLibrary)` | Shows up in `dlllist` (unsigned DLL in `AppData`/`Temp`), Sysmon `8`/`10` |
| **Process hollowing** (`T1055.012`) | Spawns legit exe suspended, unmaps it, maps evil PE, resumes | PEB path/cmdline disagrees with VAD mapped file; `malfind` hit in system proc |
| **APC / Early Bird** (`T1055.004`) | Queues APC onto a suspended thread before it starts | Unbacked executable VAD (`malfind`) + thread start in private memory |
| **Thread hijacking** (`T1055.003`) | Suspends live thread, redirects RIP (`SetThreadContext`), resumes | Thread running in unbacked private memory without `CreateRemoteThread` |
| **Reflective / in-memory PE** (`T1620`) | Manually maps PE straight into memory (no disk file) | Missing from `dlllist`; private RWX VAD (`malfind`) with PE/shellcode |
| **Module stomping** (`T1055`) | Overwrites a legit loaded DLL's code section in RAM | Looks image-backed, but in-memory DLL bytes don't match disk |
| **In-memory `.NET`** (`T1620`) | Runs .NET assembly in RAM (`execute-assembly`) | `clr.dll` / `clrjit.dll` loaded inside a **non-.NET** host (Sysmon `7`) |

## Tokens, privs & EDR evasion vocab
- **Juicy privileges** (`windows.privileges`, `windows.getsids`): `SeDebugPrivilege` (open `lsass.exe` — watch `4703` → Sysmon `10`), `SeImpersonatePrivilege` (Potato privesc), `SeBackupPrivilege` (read locked hives/`NTDS.dit`), `SeLoadDriverPrivilege` (BYOVD).
- **Unhooking / direct syscalls**: reloading clean `ntdll.dll` from disk or calling syscalls directly to skip EDR user-mode hooks.
- **AMSI / ETW patching**: patching `amsi.dll!AmsiScanBuffer` or `ntdll!EtwEventWrite` in RAM (code region differs from disk copy).
- **Sleep obfuscation**: implant encrypts itself in RAM while sleeping — hunt by beacon timing, thread stacks, and active-state scans.
- **BYOVD**: loading a signed vulnerable driver to kill EDR/PPL from kernel mode (watch Sysmon `6`, `System` `7045` kernel drivers).

## Caveats to remember
- **PPID can be spoofed (`T1134.004`)** and PIDs get reused after exit — always check `CreateTime` (child must start *after* parent).
- **Modern Windows PE compile dates are fake**: Win11 uses deterministic builds where `TimeDateStamp` is basically a hash (`notepad.exe` shows `1979`, `kernel32.dll` shows `1973`). Don't flag an old compile timestamp by itself.
- Live RAM captures can **smear**, Win10+ compresses RAM pages, and paged-out memory sits in `pagefile.sys` (or `hiberfil.sys` under Fast Startup).
