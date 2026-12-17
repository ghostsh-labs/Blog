---
id: windows-hardening-attack-surface
title: "Windows Logging & Hardening Baseline"
summary: "The logging GPOs and AD/Windows controls that actually shut down common intrusion paths."
category: Detection Engineering
pinned: false
date: 2026-12-17
tags: [windows, opsec]
---

# Windows Logging & Hardening Baseline

The main stuff that always comes up at the end of an incident: *what logging was missing, and what actually stops this next time?*

## 1. Fix the logging blind spots first
Out of the box, Windows misses half the stuff you need in IR:
- **Event `4688` + command lines**: turn on *Audit Process Creation* AND *"Include command line in process creation events"* in GPO. Without command lines, `4688` is half-blind.
- **PowerShell**: turn on **Script Block Logging (`4104`)** and **Module Logging (`4103`)** so decoded scripts hit the log even with `-EncodedCommand`.
- **Sysmon**: deploy with a solid config (SwiftOnSecurity or Olaf Hartong modular) for process trees + hashes (`1`), network (`3`), DLL loads (`7`), LSASS access (`10`), and DNS (`22`).
- **Log sizes & forwarding**: bump `Security.evtx` and `PowerShell Operational` way past the 20MB default (busy servers overwrite that in hours) and ship logs off-box to a SIEM so `1102`/`104` log clears don't wipe your visibility.

## 2. Make credential theft painful
- **Protect LSASS**: turn on **Credential Guard** and **RunAsPPL** (LSA Protection) plus the Defender ASR rule blocking LSASS credential stealing.
- **Windows LAPS**: unique rotated local admin password per box. Kills Pass-the-Hash sweeps across workstations.
- **Tiering & Protected Users**: never log Domain Admins into user workstations. Put human privileged accounts in **Protected Users** (`RID 525` — blocks NTLM, forces AES Kerberos, caps TGT at 4h, no cached creds).
- **Kerberos cleanup**: use **gMSA** or 25+ char random passwords with AES on service accounts with SPNs; rip out **Unconstrained Delegation**.

## 3. Cut off lateral movement & sketchy execution
- Block workstation-to-workstation SMB (`445`), RDP (`3389`), and WinRM (`5985–5986`) with host firewall rules; block outbound `445` at the perimeter.
- Disable **LLMNR**, **NBT-NS**, and **NTLMv1**; enforce **SMB Signing** and **LDAP Signing / Channel Binding** to stop relay attacks.
- Block internet Office macros, enable **ASR rules** (Office child procs, unsigned USB exec, LSASS protection), and look at **AppLocker / WDAC** for user-writable paths (`AppData`, `ProgramData`, `Public`).

## 4. Keep backups out of reach
- Offline or immutable backups with separate non-domain credentials. Alert immediately on `vssadmin`, `wbadmin`, or backup job deletions.

## Quick warning
- Always roll out SMB signing, ASR rules, and WDAC in **Audit mode** first — flipping them straight to Enforce breaks legacy apps fast.
