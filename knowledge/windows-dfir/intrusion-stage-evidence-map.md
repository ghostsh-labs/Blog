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

| Stage | Primary Artifacts / Logs | Red-Flag Clues |
|---|---|---|
| **Initial Access** | Email/VPN/Entra logs, browser history, `Zone.Identifier`, `RunMRU` | Download URL/MOTW, odd sign-in IP/UA, `w3wp`/`sqlservr` spawning shells, ClickFix/Quick Assist lures. |
| **Execution** | Prefetch, BAM/DAM, `4688`/Sysmon `1`, PowerShell `4104`, Amcache | Run count, full command line, SHA-1 hash, odd parent-child chains. |
| **Persistence** | `Run` keys, Tasks (`4698`/XML), Services (`7045`), WMI (`5861`) | Signed EXE + unsigned DLL in `AppData`/`ProgramData`, new service in temp dir, WMI subscription. |
| **Priv Esc** | `4703` (`SeDebugPrivilege`), new SYSTEM services, Sysmon `6` | Unexpected `SeDebugPrivilege`, UAC bypass (`fodhelper`/`eventvwr`), vulnerable driver (BYOVD). |
| **Discovery** | `4688`/Sysmon `1`, PowerShell `4104`, `4798`/`4799`, DC LDAP | `whoami /all`, `nltest`, `net group "Domain Admins"`, `AdFind`, `SharpHound` ZIP drops. |
| **Cred Access** | Sysmon `10` (`lsass`), DC `4662` & `4769`, ESENT `325–327` | LSASS access by non-EDR proc, `ntdsutil`/`vssadmin` hive copy, Kerberoast (`0x17`), DCSync. |
| **Lateral** | `4624` (Type `3`/`10`), `5145`, `1149`, `7045`, `WmiPrvSE`/`wsmprovhost` | Pair **source + target** host artifacts (RDP MRU, `4648`, Type `9` → target Type `3`/`10`). |
| **Staging** | `$MFT`/`$UsnJrnl`, Prefetch (`7z`/`rar`), M365 `MailItemsAccessed` | Archives staged in `%TEMP%`, `ProgramData`, or `Users\Public`; new inbox forward rules. |
| **Exfiltration** | SRUM (`SRUDB.dat`), proxy/firewall/DNS, Prefetch/Amcache | `rclone` (often renamed), `FileZilla`/`WinSCP`, `AzCopy`, large outbound HTTPS spikes. |
| **Impact** | `4688`/Sysmon `1`, `$UsnJrnl`, GPO `5136`/`5137`, Defender `5001` | `vssadmin delete shadows`, `wbadmin`, `bcdedit` recovery off, mass file rename/encryption. |
| **Cleanup** | Security `1102`, System `104`, `$SI` vs `$FN`, USN, Sysmon `2` | Cleared logs, timestomping (`BASIC_INFO_CHANGE`), `SDelete` 26-rename chain in `$J`. |

## Gotchas

- **Close the full IR loop in your tracker**: `Initial Access → Scope (hosts, accounts, data) → Containment → Eradication (persistence + creds) → Recovery → Detections added`.
- **No single artifact tells the whole story**: always corroborate across host logs, filesystem/registry, and off-box network/identity telemetry.

## Related

- [Ransomware Lifecycle: Working Backwards from Attacker TTPs](knowledge.html#ransomware-lifecycle-backwards)
- [Account Attribution & Deleted Evidence Recovery](knowledge.html#account-attribution-and-recovery)
- [Lateral Movement Forensics (Source vs Target Trails)](knowledge.html#lateral-movement-forensics)
