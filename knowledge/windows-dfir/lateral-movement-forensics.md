---
id: lateral-movement-forensics
title: "Lateral Movement Forensics (Source vs Target Trails)"
summary: "How I prove both ends of a host-to-host pivot across RDP, SMB/PsExec, WMI, WinRM, DCOM, and remote scheduled tasks."
category: DFIR
pinned: false
date: 2026-12-17
tags: [windows-dfir, methodology, triage, windows]
---

# Lateral Movement Forensics (Source vs Target Trails)

## Why / When

Finding a suspicious logon on one server isn't enough — I need to trace where the attacker came *from* (pivot box) and where else they went. Checking artifacts on **both** the source and target hosts closes the loop and exposes the full blast radius.

## Method

### 1. RDP (Interactive Pivot)
- **Source host**:
  - `NTUSER.DAT` → `Software\Microsoft\Terminal Server Client\Servers` (target hostnames + `UsernameHint`).
  - `NTUSER.DAT` → `Terminal Server Client\Default` (MRU list) and `%USERPROFILE%\Documents\Default.rdp`.
  - `%LOCALAPPDATA%\Microsoft\Terminal Server Client\Cache\bcache*.bmc` (RDP Bitmap Cache — partial screen tiles parsed with `bmc-tools`).
  - `Microsoft-Windows-TerminalServices-RDPClient%4Operational.evtx` (`1024` destination host, `1102` IP connected).
- **Target host**:
  - `Security.evtx`: `4624` **Logon Type 10** (or Type 7 on reconnect), `4648` if explicit creds used.
  - `TerminalServices-RemoteConnectionManager%4Operational.evtx`: **`1149`** (network-layer auth with source IP + username).
  - `TerminalServices-LocalSessionManager%4Operational.evtx`: `21` (logon), `24` (disconnect), `25` (reconnect).
  - New user profile under `C:\Users\<user>\` (`NTUSER.DAT`, ShellBags, UserAssist, Prefetch).

### 2. SMB, Admin Shares & PsExec / SMBExec
- **Source host**:
  - Prefetch / Amcache / ShimCache / BAM for `psexec.exe`, `paexec.exe`, or Python/Impacket scripts.
  - `NTUSER.DAT` → `MountPoints2` for mapped UNC shares (`##<target>#C$`).
- **Target host**:
  - `Security.evtx`: `4624` **Logon Type 3**, `5140` (share accessed) and `5145` (detailed file share object — `ADMIN$`, `IPC$`, `C$`).
  - `System.evtx`: **`7045`** (new service installed — `PSEXESVC` or random service name) + `Security.evtx` `4697`.
  - Filesystem: `C:\Windows\PSEXESVC.exe` (or dropped payload in `ADMIN$`), Prefetch for `PSEXESVC.EXE-*.pf`.

### 3. WMI & DCOM
- **Source host**:
  - Process creation (`4688`/Sysmon `1`) or `ConsoleHost_history.txt` showing `wmic /node:`, `Invoke-WmiMethod`, `wmiexec`, or COM instantiation (`MMC20.Application`, `ShellWindows`).
- **Target host**:
  - `Security.evtx`: `4624` **Logon Type 3** followed immediately by process creation.
  - Process tree: **`WmiPrvSE.exe`** (WMI) or **`mmc.exe`/`explorer.exe` with `-Embedding`** (DCOM) spawning `cmd.exe`, `powershell.exe`, or `rundll32.exe`.
  - `Microsoft-Windows-WMI-Activity%4Operational.evtx`: `5857`, `5858`, `5860`, `5861` (permanent subscriptions).

### 4. WinRM / PowerShell Remoting
- **Source host**:
  - PowerShell `4104` / `ConsoleHost_history.txt` (`Enter-PSSession`, `Invoke-Command -ComputerName`), WinRM Operational log (`6` WSMan session init).
- **Target host**:
  - `Security.evtx`: `4624` **Logon Type 3**.
  - Process tree: **`wsmprovhost.exe`** spawning PowerShell/child processes.
  - `Microsoft-Windows-WinRM%4Operational.evtx` (`91`, `169`) and `PowerShell Operational` `4104` / `Windows PowerShell` `400` (`HostName=ServerRemoteHost`).

### 5. Remote Scheduled Tasks (`schtasks /s`)
- **Source host**: `4688` / PowerShell history showing `schtasks /s <host> /create` or Impacket `atexec`.
- **Target host**: `4624` Type 3, `4698` (task created), `TaskScheduler Operational` `106`/`140`/`200`/`201`, XML file in `C:\Windows\System32\Tasks\`, and `svchost.exe -k netsvcs` launching the payload.

## Gotchas

- **Logon Type 3 noise is huge**: pivot by pairing `4624` Type 3 with the **exact same `Logon ID`** (`TargetLogonId`) on `4672` (admin privs), `5145` (share write to `ADMIN$`), and a follow-on `7045` / `4688` within seconds.
- **Event `1149` fires before full logon completes**: a `1149` without a matching `4624` Type 10 or `LSM 21` can mean NLA passed but the interactive session failed or disconnected early.
- **Watch for Logon Type 9 (`NewCredentials`) on the source box**: strong sign of `runas /netonly`, Pass-the-Hash, or token impersonation right before an outbound Type 3 logon hits the target.

## Related

- [Active Directory & Kerberos Intrusion Forensics](knowledge.html#ad-kerberos-forensics)
- [Ransomware Lifecycle: Working Backwards from Attacker TTPs](knowledge.html#ransomware-lifecycle-backwards)
- [Windows Registry Forensics Deep Dive](knowledge.html#windows-registry-deep-dive)
