---
id: windows-hardening-attack-surface
title: "Windows Hardening & Audit Policy Baseline"
summary: "High-impact logging and hardening controls that cut off common AD, credential theft, and lateral movement paths."
category: Detection Engineering
pinned: false
date: 2026-12-17
tags: [methodology, windows, opsec]
---

# Windows Hardening & Audit Policy Baseline

## Why / When

Every IR lessons-learned phase asks the same question: *"What stops this next time and makes sure we actually see it?"* Use this baseline to close the highest-leverage Windows and Active Directory visibility and hardening gaps.

## Method

### 1. Minimum Viable Logging (Fix Blind Spots First)
- **Process Creation (`4688`) + Command Line**: enable *Audit Process Creation* AND *"Include command line in process creation events"* via GPO — without command lines, `4688` misses half the story.
- **PowerShell Visibility**: enable **Script Block Logging (`4104`)** and **Module Logging (`4103`)** via GPO so deobfuscated scripts hit disk even when `-EncodedCommand` is used.
- **Sysmon**: deploy with a maintained config (e.g., SwiftOnSecurity / Olaf Hartong modular) to capture hashes, parent-child trees (`1`), network connections (`3`), image loads (`7`), LSASS access (`10`), and DNS (`22`).
- **Size Event Logs Properly**: bump `Security.evtx` and `PowerShell Operational` max sizes (default 20MB overwrites in hours on busy servers) and forward off-box to a SIEM so `1102`/`104` log clears don't blind IR.

### 2. Cut Credential Theft & Privilege Escalation
- **Protect LSASS**: enable **Credential Guard** and **RunAsPPL** (Protected Process Light) on `lsass.exe` to block standard user-mode credential dumping.
- **Eliminate Local Admin Reuse**: deploy **Windows LAPS** so every workstation/server has a unique, rotated local administrator password — kills Pass-the-Hash lateral sweeps.
- **Protect High-Priv Accounts**: enforce **AD Tiering** (never log Domain Admins into workstations), add privileged users to the **Protected Users** group (disables NTLM caching & forces Kerberos), and require MFA/phishing-resistant auth on Tier-0 & cloud admin portals.
- **Kerberos Hygiene**: use **gMSA** (Group Managed Service Accounts) or 25+ char random passwords with AES encryption on SPN accounts to neutralize Kerberoasting; audit and remove **Unconstrained Delegation**.

### 3. Restrict Lateral Movement & Execution
- **Network Segmentation**: block workstation-to-workstation SMB (`445`), RDP (`3389`), and WinRM (`5985–5986`) via host firewall; block outbound `445` at the perimeter.
- **Disable Legacy Name Resolution & Auth**: disable **LLMNR**, **NBT-NS**, and **NTLMv1**; enforce **SMB Signing** and **LDAP Signing / Channel Binding** to stop relay attacks.
- **Constrain Execution**: block macros from the internet, enforce **Attack Surface Reduction (ASR)** rules (block Office child processes, LSASS credential stealing, unsigned USB execution), and evaluate **WDAC / AppLocker** for user-writable paths (`AppData`, `ProgramData`, `Public`).

### 4. Protect Backups Against Ransomware
- Maintain **offline or immutable** backups on separate credentials (not domain-joined) and alert immediately on `vssadmin`, `wbadmin`, or backup-job deletions.

## Gotchas

- **Default Windows logging misses the most important IR data**: out of the box, command-line logging on `4688`, PowerShell `4104`, and `5145` share-access auditing are off — verify GPOs before assuming logs exist.
- **Hardening without testing breaks legacy apps**: roll out SMB signing, ASR rules, and WDAC in **Audit mode** first, review events, then switch to Enforce.

## Related

- [Turning Intrusions Into High-Signal Detections](knowledge.html#detection-engineering-basics)
- [Ransomware Lifecycle: Working Backwards from Attacker TTPs](knowledge.html#ransomware-lifecycle-backwards)
- [Azure & Entra ID Fundamentals for IR](knowledge.html#azure-entra-ir-fundamentals)
