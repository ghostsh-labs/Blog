---
id: lateral-movement-forensics
title: "Lateral Movement Trails (Source vs Target)"
summary: "What to check on BOTH the pivot box and the target box for RDP, SMB/PsExec, WMI, WinRM, DCOM, and remote tasks."
category: DFIR
pinned: false
date: 2026-12-17
tags: [windows-dfir, triage, windows]
---

# Lateral Movement Trails (Source vs Target)

When you spot a bad logon on one server, don't stop there — check **both** the source pivot box and the target box so you can map every hop.

## RDP
**On the source box:**
- `NTUSER.DAT` → `Software\Microsoft\Terminal Server Client\Servers` (hostnames + `UsernameHint`) and `Default` MRU
- `%USERPROFILE%\Documents\Default.rdp`
- `%LOCALAPPDATA%\Microsoft\Terminal Server Client\Cache\bcache*.bmc` (RDP Bitmap Cache — partial screenshots via `bmc-tools`)
- `TerminalServices-RDPClient%4Operational.evtx` (`1024` target host, `1102` IP connected)

**On the target box:**
- `Security.evtx`: `4624` **Type 10** (or Type 7 on reconnect), `4648` if explicit creds used
- `TerminalServices-RemoteConnectionManager`: **`1149`** (source IP + username before interactive logon)
- `TerminalServices-LocalSessionManager`: `21` (logon), `24` (disconnect), `25` (reconnect)
- User profile created under `C:\Users\<user>\` (`NTUSER.DAT`, ShellBags, UserAssist)

## SMB / Admin shares / PsExec
- **Source**: Prefetch/Amcache/BAM for `psexec.exe` or Impacket, `NTUSER` `MountPoints2` (`##<target>#C$`)
- **Target**: `4624` **Type 3**, `5140`/`5145` (`ADMIN$`, `IPC$`, `C$`), `7045`/`4697` new service (`PSEXESVC` or random name), `C:\Windows\PSEXESVC.exe` + Prefetch

## WMI & DCOM
- **Source**: `4688` / `ConsoleHost_history.txt` showing `wmic /node:`, `Invoke-WmiMethod`, `wmiexec`, or COM objects (`MMC20.Application`, `ShellWindows`)
- **Target**: `4624` **Type 3**, then **`WmiPrvSE.exe`** (WMI) or **`mmc.exe`/`explorer.exe` with `-Embedding`** (DCOM) spawning `cmd`/`powershell`/`rundll32`; `WMI-Activity Operational` (`5857–5861`)

## WinRM / PowerShell Remoting
- **Source**: PowerShell `4104` / `ConsoleHost_history.txt` (`Enter-PSSession`, `Invoke-Command -ComputerName`), WinRM Operational `6`
- **Target**: `4624` **Type 3**, **`wsmprovhost.exe`** spawning PowerShell/child procs, WinRM Operational `91`/`169`, PowerShell `4104` / `400` (`ServerRemoteHost`)

## Remote Scheduled Tasks
- **Source**: `schtasks /s <host> /create` or Impacket `atexec`
- **Target**: `4624` **Type 3**, `4698` task created, `TaskScheduler Operational` `106`/`140`/`200`/`201`, XML in `C:\Windows\System32\Tasks\`, `svchost.exe -k netsvcs` launching the payload

## Quick tips
- `4624` Type 3 is super noisy on its own. Filter by tying the **same `Logon ID`** (`TargetLogonId`) across `4624` → `4672` (admin privs) → `5145` (share access) → `7045` / `4688` right after.
- `1149` fires at the network layer *before* full RDP logon finishes — pair it with `4624` Type 10 or LSM `21` to confirm they actually got a desktop.
- Look for `4624` **Type 9** (`NewCredentials`) on the source box — classic tell for `runas /netonly` or Pass-the-Hash right before an outbound Type 3 hit.
