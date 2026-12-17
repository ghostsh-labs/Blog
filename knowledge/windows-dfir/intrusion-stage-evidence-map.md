---
id: intrusion-stage-evidence-map
title: "Intrusion Stage → Evidence Quick Map"
summary: "Fast end-to-end lookup mapping every attack stage from initial access to cleanup to the exact logs and artifacts to check."
category: DFIR
pinned: false
date: 2026-12-17
tags: [windows-dfir, methodology, triage, windows]
---

# Intrusion Stage → Evidence Quick Map

## Why / When

When scoping an active intrusion or walking through a timeline, use this map to jump straight from the attacker's current phase to the highest-signal artifacts upstream and downstream.

## Method

| Intrusion Stage | Where to Look First | Typical High-Signal Clues |
|---|---|---|
| **Initial Access** | Email/web/VPN/Entra sign-ins, browser history, `Zone.Identifier` ADS, `RunMRU`, exposed server child processes (`w3wp`/`sqlservr`) | Download origin (`HostUrl`/`ReferrerUrl`), unusual sign-in IP/UA, shell spawned by web/DB service, Quick Assist / Teams / ClickFix lure. |
| **Execution** | Prefetch, BAM/DAM, `4688` / Sysmon `1`, PowerShell `4104`, Amcache, UserAssist | Run count, last-run time, full command line, SHA-1 hash, unusual parent-child chain. |
| **Persistence** | `Run`/`RunOnce`, Scheduled Tasks (`4698`/XML), Services (`7045`/`4697`), WMI (`5861`), Startup folder, DLL sideloading | Signed EXE in `AppData`/`ProgramData` + unsigned DLL, new service pointing to temp path, WMI `root\subscription` consumer. |
| **Privilege Escalation** | Token privileges (`4703`, `SeDebugPrivilege`), new SYSTEM services/tasks, UAC bypasses, vulnerable drivers (Sysmon `6`/`7045`) | Unexpected `SeDebugPrivilege` enable, `fodhelper`/`eventvwr` abuse, BYOVD driver load. |
| **Discovery / Recon** | `4688`/Sysmon `1`, PowerShell `4104`, `IdentityQueryEvents`, `4798`/`4799`, DC LDAP volume | `whoami /all`, `nltest /dclist`, `net group "Domain Admins" /domain`, `quser`, `AdFind`, `SharpHound` ZIP drops. |
| **Credential Access** | Sysmon `10` (`lsass.exe`), DC `4662` (DCSync), DC `4769` (RC4 `0x17`), `SAM`/`SYSTEM`/`NTDS.dit` copies, ESENT `325–327` | Non-EDR process accessing LSASS, `ntdsutil`/`vssadmin` hive copy, Kerberoast bursts, DCSync from non-DC account. |
| **Lateral Movement** | Target `4624` Type `3`/`10`, `5140`/`5145` (`ADMIN$`/`IPC$`), `1149`, `7045`, `WmiPrvSE.exe`, `wsmprovhost.exe` + source RDP MRU/`4648`/Type `9` | Always pair **source + target** host artifacts to map every hop. |
| **Collection & Staging** | `$MFT`/`$UsnJrnl`, Prefetch/Amcache for `7z`/`rar`/`robocopy`, M365 `MailItemsAccessed` & inbox rules | Multi-part archives staged in `%TEMP%`, `C:\ProgramData\`, or `C:\Users\Public\`. |
| **Exfiltration** | SRUM (`SRUDB.dat` bytes sent), firewall/proxy/DNS logs, cloud audit logs, Prefetch/Amcache for sync/FTP tools | `rclone` (often renamed), `FileZilla`/`WinSCP`, `AzCopy`, sustained outbound HTTPS volume spikes. |
| **Impact** | `4688`/Sysmon `1`, `$UsnJrnl`, GPO changes (`5136`/`5137`), Defender `5001` | `vssadmin delete shadows`, `wbadmin`, `bcdedit` recovery disabled, mass file rename/encryption + ransom notes. |
| **Cleanup / Evasion** | Security `1102`, System `104`, `$SI` vs `$FN` + USN `BASIC_INFO_CHANGE`, Sysmon `2`, `SDelete` 26-rename USN chain | Log clearing, timestomping, tool deletion (pivot to off-box SIEM/EDR, VSS, and secondary artifacts). |

## Gotchas

- **Close the full IR loop in your tracker**: `Initial Access → Scope (hosts, accounts, data) → Containment → Eradication (persistence + creds) → Recovery → Detections added`.
- **No single artifact tells the whole story**: always corroborate across host logs, filesystem/registry, and off-box network/identity telemetry.

## Related

- [Ransomware Lifecycle: Working Backwards from Attacker TTPs](knowledge.html#ransomware-lifecycle-backwards)
- [Account Attribution & Deleted Evidence Recovery](knowledge.html#account-attribution-and-recovery)
- [Lateral Movement Forensics (Source vs Target Trails)](knowledge.html#lateral-movement-forensics)
