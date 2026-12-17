---
id: intrusion-stage-evidence-map
title: "Intrusion Stage → Where to Look"
summary: "One-page lookup from initial access through cleanup showing the main logs and artifacts for each stage."
category: DFIR
pinned: false
date: 2026-12-17
tags: [windows-dfir, triage, windows]
---

# Intrusion Stage → Where to Look

Quick cheat chart when I'm in the middle of a case and want to jump straight to what to pull next.

| Stage | Where to look | Stuff that stands out |
|---|---|---|
| **Initial access** | Email/VPN/Entra logs, browser history, `Zone.Identifier`, `RunMRU` | Download URL/MOTW, odd sign-in IP/UA, `w3wp`/`sqlservr` spawning shells, ClickFix/Teams lures |
| **Execution** | Prefetch, BAM/DAM, `4688`/Sysmon `1`, PowerShell `4104`, Amcache | Run count, full cmdline, SHA-1 hash, weird parent-child chains |
| **Persistence** | `Run` keys, Tasks (`4698`/XML), Services (`7045`), WMI (`5861`) | Signed exe + unsigned DLL in `AppData`/`ProgramData`, new service in temp folder, WMI subscription |
| **Priv esc** | `4703` (`SeDebugPrivilege`), new SYSTEM services, Sysmon `6` | Unexpected `SeDebugPrivilege`, UAC bypass (`fodhelper`/`eventvwr`), vulnerable driver (BYOVD) |
| **Discovery** | `4688`/Sysmon `1`, PowerShell `4104`, `4798`/`4799`, DC LDAP | `whoami /all`, `nltest`, `net group "Domain Admins"`, `AdFind`, `SharpHound` zips |
| **Cred access** | Sysmon `10` (`lsass`), DC `4662` & `4769`, ESENT `325–327` | Non-EDR proc touching LSASS, `ntdsutil`/`vssadmin` hive copy, Kerberoast (`0x17`), DCSync |
| **Lateral** | `4624` (Type `3`/`10`), `5145`, `1149`, `7045`, `WmiPrvSE`/`wsmprovhost` | Always pair **source + target** host artifacts (RDP MRU, `4648`, Type `9` → target Type `3`/`10`) |
| **Staging** | `$MFT`/`$UsnJrnl`, Prefetch (`7z`/`rar`), M365 `MailItemsAccessed` | Archives staged in `%TEMP%`, `ProgramData`, or `Users\Public`; sneaky inbox forward rules |
| **Exfil** | SRUM (`SRUDB.dat`), proxy/firewall/DNS, Prefetch/Amcache | `rclone` (often renamed), `FileZilla`/`WinSCP`, `AzCopy`, big outbound HTTPS spikes |
| **Impact** | `4688`/Sysmon `1`, `$UsnJrnl`, GPO `5136`/`5137`, Defender `5001` | `vssadmin delete shadows`, `wbadmin`, `bcdedit` recovery off, mass file renames/encryption |
| **Cleanup** | Security `1102`, System `104`, `$SI` vs `$FN`, USN, Sysmon `2` | Cleared logs, timestomping (`BASIC_INFO_CHANGE`), `SDelete` 26-rename chain in `$J` |

## Closing the loop
Keep the full chain in your tracker so nothing gets missed:
`Initial access → Scope (hosts, accounts, data) → Containment → Eradication (persistence + creds) → Recovery → Detections added`
