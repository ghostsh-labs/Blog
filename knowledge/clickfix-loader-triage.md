---
id: clickfix-loader-triage
title: "ClickFix & Staged Loader Triage Checklist"
summary: "Repeatable triage workflow for clipboard-lure (ClickFix), LOLBin stagers, and DLL sideloading chains."
category: Malware Analysis
pinned: false
date: 2026-12-17
tags: [triage, methodology, powershell, windows]
---

# ClickFix & Staged Loader Triage Checklist

## Why / When

ClickFix lures trick users into pasting a command into `Win+R` or a terminal, chaining LOLBins (`mshta`, `powershell`, `finger`, `curl`, `msiexec`) into a staged payload or sideloaded DLL. Use this checklist to trace the chain end-to-end without missing intermediate stages.

## Method

1. **Confirm the user lure & initial command**
   - Pull `NTUSER.DAT` → `Software\Microsoft\Windows\CurrentVersion\Explorer\RunMRU` for the pasted `Win+R` command.
   - Check browser history right before the `RunMRU` timestamp for fake CAPTCHA / update / Teams verification pages.
   - Check PowerShell Operational `4104` (Script Block Logging) and `PSReadLine\ConsoleHost_history.txt` if a terminal was used.

2. **Trace the LOLBin stager → dropped archive/binary**
   - Pivot on parent-child chains (`explorer.exe` → `mshta.exe` / `powershell.exe` / `cmd.exe` / `finger.exe` / `msiexec.exe`).
   - Check `C:\Users\<user>\AppData\Local\Temp\`, `AppData\Roaming\`, and `C:\ProgramData\` for newly created `.zip`, `.msi`, `.js`, `.ps1`, or renamed runtimes (`node.exe`, `python.exe`).
   - Inspect `Zone.Identifier` ADS on any downloaded archive or installer to recover `ReferrerUrl` and `HostUrl`.

3. **Spot DLL sideloading & Electron/script hijacking**
   - Look for a **validly signed legitimate EXE** running out of an abnormal user-writable folder (`AppData`, `ProgramData`, `Public`) alongside an unsigned DLL in the same directory.
   - For Electron apps, inspect `resources\app.asar` for tampered/injected JavaScript.
   - Verify signatures on both the host binary and loaded modules (`sigcheck64 -u -e` or Volatility `dlllist`).

4. **Extract C2 & dead-drop resolvers statically**
   - Before assuming a hardcoded C2 IP, check for dead-drop lookups (Steam profiles, GitHub/Pastebin, smart contracts/RPC endpoints, Telegram) used to fetch the real C2 address.
   - Decode obfuscated PowerShell/JS/Python layers offline in CyberChef or a small script; log every decoded IOC with **Confirmed / Inferred / Open** confidence.

5. **Check persistence & post-exploitation**
   - Sweep `Run` keys, Scheduled Tasks (`C:\Windows\System32\Tasks\`), Startup folder, and newly dropped utilities (`rclone`, RMM tools).

## Gotchas

- **Signed binary ≠ clean execution**: attackers intentionally drop legitimate signed executables (or runtimes like `node.exe` / `python.exe`) to bypass basic allowlists — always inspect **path**, **command line**, and **adjacent unsigned DLLs/scripts**.
- **`RunMRU` keeps a short MRU list**: collect `NTUSER.DAT` early before normal user activity rolls the entry out.

## Related

- [ClickFix, CastleLoader, and the Second node.exe](writeups.html#castleloader-finger-hollowed-agent)
- [ClickFix to CLR RAT Delivery Chain](writeups.html#clickfix-clr-rat)
- [Teams ClickFix to a Sideloaded Backdoor and rclone Exfiltration](writeups.html#teams-clickfix-sideload-rclone)
- [CastleRat Reads Its C2 from a Steam Profile](writeups.html#castle-rat-delivery-chain)
- [The Signed flomo App and Its Backdoored app.asar](writeups.html#flomo-asar-backdoor-reuse)
