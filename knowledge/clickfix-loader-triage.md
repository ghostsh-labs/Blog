---
id: clickfix-loader-triage
title: "ClickFix & Loader Triage Checklist"
summary: "My step-by-step check when tracing ClickFix clipboard lures, LOLBin stagers, and sideloaded DLLs."
category: Malware Analysis
pinned: false
date: 2026-12-17
tags: [triage, powershell, windows]
---

# ClickFix & Loader Triage Checklist

Rough checklist I reuse across ClickFix / fake-CAPTCHA / Teams lure cases so I don't miss a stage in the chain.

## 1. Confirm the lure & pasted command
- Check `NTUSER.DAT` → `Software\Microsoft\Windows\CurrentVersion\Explorer\RunMRU` for whatever they pasted into `Win+R`.
- Look at browser history right before that timestamp for fake CAPTCHA, browser update, or Teams verification pages.
- If they pasted into a terminal instead, check PowerShell `4104` and `PSReadLine\ConsoleHost_history.txt`.

## 2. Follow the LOLBin stager
- Look for `explorer.exe` spawning `mshta.exe`, `powershell.exe`, `cmd.exe`, `finger.exe`, or `msiexec.exe`.
- Check `AppData\Local\Temp`, `AppData\Roaming`, and `C:\ProgramData` for freshly dropped `.zip`, `.msi`, `.js`, `.ps1`, or renamed runtimes (`node.exe`, `python.exe`).
- Check `Zone.Identifier` ADS on downloaded archives/installers for `ReferrerUrl` and `HostUrl`.

## 3. Check for DLL sideloading or hijacked Electron apps
- Classic sign: a **legit signed EXE** running out of `AppData`, `ProgramData`, or `Users\Public` with an unsigned DLL sitting right next to it.
- If it's an Electron app, unpack `resources\app.asar` and check for injected JS.
- Verify signatures on both the EXE and loaded modules (`sigcheck64 -u -e` or Volatility `dlllist`).

## 4. Pull the C2 (watch for dead drops)
- Don't assume the C2 IP is hardcoded. Plenty of these loaders check a dead drop first (Steam profile, GitHub, Pastebin, Ethereum/RPC, Telegram) to grab the real C2.
- Decode obfuscated PowerShell/JS/Python offline in CyberChef or a quick script.

## 5. Check persistence & follow-on tools
- Sweep `Run` keys, Scheduled Tasks (`C:\Windows\System32\Tasks\`), Startup folder, and dropped tools like `rclone` or RMM clients.

## Things that bite you
- Signed EXE does **not** mean clean. Always check the folder path, command line, and DLLs sitting beside it.
- `RunMRU` only keeps a short list of entries, so grab `NTUSER.DAT` early before normal use pushes it out.

## Writeups using this
- [ClickFix, CastleLoader, and the Second node.exe](writeups.html#castleloader-finger-hollowed-agent)
- [ClickFix to CLR RAT](writeups.html#clickfix-clr-rat)
- [Teams ClickFix to Sideloaded Backdoor & rclone](writeups.html#teams-clickfix-sideload-rclone)
- [CastleRat Steam Dead-Drop](writeups.html#castle-rat-delivery-chain)
- [Signed flomo App & Backdoored app.asar](writeups.html#flomo-asar-backdoor-reuse)
