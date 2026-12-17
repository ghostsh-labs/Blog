---
id: powershell-wmi-forensics
title: "PowerShell & WMI Investigation Notes"
summary: "PowerShell logs from best to worst, decoding UTF-16LE -enc, spotting v2 downgrades, and hunting WMI persistence."
category: DFIR
pinned: false
date: 2026-12-17
tags: [windows-dfir, triage, powershell, windows]
---

# PowerShell & WMI Investigation Notes

Fileless loaders and persistence love PowerShell and WMI. Here's where the evidence actually lands and the tricks attackers use to dodge logs.

## PowerShell logs (best → worst)
1. **Script Block Logging (`4104`)** (`PowerShell%4Operational.evtx`) — best source; logs the decoded script right before it runs (big scripts split across numbered messages).
2. **Module Logging (`4103`)** — cmdlet calls and pipeline details.
3. **Transcription** — full session text logs (rarely on unless GPO enables it).
4. **PSReadLine history** — `%APPDATA%\Microsoft\Windows\PowerShell\PSReadLine\ConsoleHost_history.txt` (interactive shells only — doesn't record remoted/non-interactive runs).
5. **Classic `Windows PowerShell.evtx` (`400`/`403`/`600`)** — engine start/stop and version (super useful for catching v2 downgrades).
6. **`4688` / Sysmon `1`** — raw command line (`-nop`, `-w hidden`, `-ep bypass`, `-enc`).

## Decoding `-EncodedCommand`
PowerShell `-enc` is **Base64 of UTF-16LE** (not UTF-8):

```powershell
[Text.Encoding]::Unicode.GetString([Convert]::FromBase64String("<BASE64>"))
```

Common cradles to search for in `4104` / `4688`: `IEX`, `Invoke-Expression`, `DownloadString`, `DownloadFile`, `Invoke-WebRequest`, `[Reflection.Assembly]::Load`, `FromBase64String`.

## Catching PowerShell v2 downgrades
Running `powershell -version 2` (or `-v 2`, `-ver 2`) loads the old v2 engine — **no `4104`, no `4103`, no AMSI**. It only works if `.NET Framework 2.0/3.5` is installed.
- **How to catch it**: classic `Windows PowerShell.evtx` Event **`400`** where `EngineVersion = 2.x` while `HostVersion` is higher, plus `4688`/Sysmon `1` matching `-v 2` / `-ver 2` / `-version 2`.

## WMI execution & persistence
**Remote execution** (`wmic /node:<host> process call create ...`, `Invoke-WmiMethod`, `Win32_Process::Create`):
- Target gets `4624` **Type 3** right before execution.
- New child process (`cmd`, `powershell`, `rundll32`) has **`WmiPrvSE.exe`** as its parent.
- Check `Microsoft-Windows-WMI-Activity%4Operational.evtx` (`5857`, `5858`, `5860`, `5861`).

**Permanent WMI persistence** uses three objects in `root\subscription`: `__EventFilter` (trigger) + Consumer (`CommandLineEventConsumer` or `ActiveScriptEventConsumer`) + `__FilterToConsumerBinding`.

```powershell
Get-CimInstance -Namespace root\subscription -ClassName __EventFilter
Get-CimInstance -Namespace root\subscription -ClassName __EventConsumer
Get-CimInstance -Namespace root\subscription -ClassName __FilterToConsumerBinding
```

Offline: parse `C:\Windows\System32\wbem\Repository\OBJECTS.DATA` (with `PyWMIPersistenceFinder` / `python-cim`) and check Event **`5861`**.

## Quick reminders
- Attackers can turn off PSReadLine live with `Set-PSReadLineOption -HistorySaveStyle SaveNothing` or just delete `ConsoleHost_history.txt`. Empty file doesn't mean clean.
- Always track down the **launcher** (Run key, Scheduled Task, LNK, WMI consumer) — killing the script alone doesn't remove persistence.
