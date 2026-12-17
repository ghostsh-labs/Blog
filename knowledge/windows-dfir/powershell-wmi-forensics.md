---
id: powershell-wmi-forensics
title: "Investigating PowerShell & WMI Attacks"
summary: "PowerShell logging hierarchy, UTF-16LE decoding, v2 downgrade detection, and WMI execution/persistence triage."
category: DFIR
pinned: false
date: 2026-12-17
tags: [windows-dfir, methodology, triage, powershell, windows]
---

# Investigating PowerShell & WMI Attacks

## Why / When

Fileless loaders, living-off-the-land cradles, and stealth persistence rely heavily on PowerShell and WMI. Use this reference to know which log captures what, spot downgrade tricks, and hunt permanent WMI subscriptions.

## Method

### 1. PowerShell Telemetry (Best → Worst)
1. **Script Block Logging (`4104`)** — `Microsoft-Windows-PowerShell%4Operational.evtx`: captures deobfuscated script blocks right before execution (long scripts split across multiple numbered messages).
2. **Module Logging (`4103`)** — pipeline execution details and cmdlet parameters.
3. **PowerShell Transcription** — full session text logs (when enabled via GPO).
4. **PSReadLine History** — `%APPDATA%\Microsoft\Windows\PowerShell\PSReadLine\ConsoleHost_history.txt` (interactive user sessions only; not written for non-interactive/remoted commands).
5. **Classic `Windows PowerShell.evtx` (`400`/`403`/`600`)** — engine start/stop and host version (critical for catching v2 downgrades).
6. **Process creation (`4688` / Sysmon `1`)** — raw command line (`-nop`, `-w hidden`, `-ep bypass`, `-enc`).

### 2. Decode `-EncodedCommand` Safely
- PowerShell `-enc` / `-EncodedCommand` is **Base64 of UTF-16LE** text (not UTF-8):

```powershell
[Text.Encoding]::Unicode.GetString([Convert]::FromBase64String("<BASE64>"))
```

- Common download/in-memory cradles to flag in `4104`/`4688`: `IEX` / `Invoke-Expression`, `DownloadString`, `DownloadFile`, `Invoke-WebRequest`, `[Reflection.Assembly]::Load`, `FromBase64String`.

### 3. Catch PowerShell v2 Downgrade Attacks
- Running `powershell -version 2` (or `-v 2`, `-ver 2`) loads the legacy v2 engine, which **bypasses Script Block Logging (`4104`), Module Logging (`4103`), and AMSI**.
- Requires `.NET Framework 2.0/3.5` installed on the host.
- **How I catch it**: check classic `Windows PowerShell.evtx` Event **`400`** where `EngineVersion = 2.x` while `HostVersion` is higher, plus `4688`/Sysmon `1` command lines matching `-v 2` / `-ver 2` / `-version 2`.

### 4. WMI Remote Execution & Recon
- Remote execution (`wmic /node:<host> process call create ...`, `Invoke-WmiMethod`, `Win32_Process::Create`) leaves:
  - Target `4624` **Logon Type 3** immediately before execution.
  - Target process tree with **`WmiPrvSE.exe`** as the parent of `cmd.exe`, `powershell.exe`, or `rundll32.exe`.
  - `Microsoft-Windows-WMI-Activity%4Operational.evtx` (`5857`, `5858`, `5860`, `5861`).

### 5. WMI Permanent Event Subscription Persistence
- Requires three objects in `root\subscription`: **`__EventFilter`** (WQL trigger) + **Consumer** (`CommandLineEventConsumer` or `ActiveScriptEventConsumer`) + **`__FilterToConsumerBinding`**.
- **Live check**:

```powershell
Get-CimInstance -Namespace root\subscription -ClassName __EventFilter
Get-CimInstance -Namespace root\subscription -ClassName __EventConsumer
Get-CimInstance -Namespace root\subscription -ClassName __FilterToConsumerBinding
```

- **Offline check**: parse `C:\Windows\System32\wbem\Repository\OBJECTS.DATA` (with `PyWMIPersistenceFinder` / `python-cim`) and check WMI-Activity Operational Event **`5861`**.

## Gotchas

- **Attackers disable PSReadLine history live** with `Set-PSReadLineOption -HistorySaveStyle SaveNothing` or delete `ConsoleHost_history.txt` — never treat an empty history file as proof PowerShell wasn't used.
- **Look at the launcher, not just the script**: fileless PowerShell is usually kicked off by a Run key, Scheduled Task, LNK, or WMI consumer — remove the launcher too or it comes right back.

## Related

- [Lateral Movement Forensics (Source vs Target Trails)](knowledge.html#lateral-movement-forensics)
- [ClickFix & Staged Loader Triage Checklist](knowledge.html#clickfix-loader-triage)
- [Windows Hardening & Audit Policy Baseline](knowledge.html#windows-hardening-attack-surface)
