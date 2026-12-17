---
id: ransomware-lifecycle-backwards
title: "Ransomware Lifecycle: Working Backwards from Attacker TTPs"
summary: "End-to-end human-operated ransomware chain mapped to the artifacts, event IDs, and defender signals left at each stage."
category: DFIR
pinned: true
date: 2026-12-17
tags: [methodology, triage, windows]
---

# Ransomware Lifecycle: Working Backwards from Attacker TTPs

## Why / When

Learning backwards from how ransomware operators and Initial Access Brokers (IABs) move through Active Directory makes triage faster. Instead of chasing isolated alerts, map where the intrusion sits in the chain and hunt immediately upstream and downstream.

## Method

### 1. Initial Access (IABs & Foothold)
- **Attacker playbook**: phishing/ClickFix lures, exposed VPN/RDP/Exchange CVEs, credential stuffing, brute force, or buying pre-compromised access (user, server, or Domain Controller access) from brokers.
- **Defender signals**:
  - Browser history + `Zone.Identifier` ADS + `RunMRU` (ClickFix/phishing downloads).
  - VPN / firewall / Entra `SigninLogs` for impossible travel, password sprays, or logins from VPS/residential proxy ASNs.
  - Unexpected RMM tools installed right after initial logon (ScreenConnect, AnyDesk, TeamViewer, MeshAgent).

### 2. Active Directory Discovery
- **Attacker playbook**: map Domain Admins, Domain Controllers, shares, and trusts via LDAP (`AdFind`, `BloodHound`/`SharpHound`, `PowerView`, built-in `nltest`, `net group`, `dsquery`).
- **Defender signals**:
  - Spike in LDAP queries from a normal workstation (especially non-IT users querying all user/computer/GPO objects).
  - Process/PowerShell logs (`4688`, `4104`, Sysmon `1`) showing `AdFind`, `nltest /domain_trusts`, `net group "Domain Admins" /domain`, or SharpHound ZIP files written to disk (`$MFT`/`$UsnJrnl`).

### 3. Privilege Escalation & Kerberos / Credential Abuse
- **Attacker playbook**:
  - **Kerberoasting**: enumerate accounts with SPNs, request TGS tickets (`Rubeus`, `GetUserSPNs.py`), crack service account keys offline.
  - **Credential dumping**: LSASS dump (`procdump`, `comsvcs.dll`, Mimikatz `sekurlsa::logonpasswords`), SAM/SYSTEM/NTDS.dit extraction.
  - **DCSync**: replicate AD password hashes (including `krbtgt`) from a DC using compromised high-priv accounts.
  - **Ticket / Hash abuse**: Golden Ticket (forged TGT via `krbtgt` hash), Silver Ticket (forged service ticket), Pass-the-Ticket, Pass-the-Hash, Unconstrained Delegation, and weak AD ACLs.
- **Defender signals**:
  - **Kerberoasting**: DC Security `4769` with Ticket Encryption Type `0x17` (RC4) against multiple service SPNs from one host/user.
  - **DCSync**: DC Security `4662` with `DS-Replication-Get-Changes` / `DS-Replication-Get-Changes-All` GUIDs from a non-DC machine account.
  - **LSASS access**: Sysmon Event `10` targeting `lsass.exe` from non-EDR/non-SYSTEM processes.
  - **Pass-the-Hash / Token abuse**: `4624` Logon Type `9` (`NewCredentials`) or NTLM Type `3` logons with abnormal workstation names.

### 4. Lateral Movement → Domain Controller
- **Attacker playbook**: pivot via SMB/PsExec/SMBExec, WMI (`wmiexec`), RDP, WinRM, or Impacket using reused local/domain admin hashes; reach a DC to own authentication and Group Policy.
- **Defender signals**:
  - **SMB / PsExec**: target `4624` Type `3`, `5140`/`5145` (`ADMIN$`, `IPC$`), `7045`/`4697` service install (`PSEXESVC` or random 8-char service names).
  - **WMI / WinRM**: `WmiPrvSE.exe` or `wsmprovhost.exe` spawning `cmd.exe`/`powershell.exe`.
  - **RDP**: `4624` Type `10`, `TerminalServices-RCM` `1149`, plus source-host `Servers` MRU and RDP bitmap cache.
  - **GPO abuse**: sudden edits to SYSVOL (`\\<domain>\SYSVOL\`) or new scheduled-task/startup GPOs pushed domain-wide (`5136`/`5137`).

### 5. Staging & Exfiltration (Double Extortion)
- **Attacker playbook**: stage high-value shares/DBs in temp folders (`.7z`/`.rar`), then exfiltrate via `Rclone` (often renamed, e.g., `svchost.exe`), `FileZilla`/`WinSCP`, custom stealers (`StealBit`, `Exmatter`), or P2P (`Tox`, BitTorrent) before encrypting.
- **Defender signals**:
  - **SRUM (`SRUDB.dat`)**: huge outbound byte spikes tied to an unusual binary or user.
  - **Prefetch / Amcache / ShimCache**: execution of `rclone`, `7z`, `winrar`, `winscp`, or renamed utilities running from `C:\ProgramData\` or `C:\Users\Public\`.
  - **Network / DNS**: large sustained HTTPS uploads to MEGA, cloud storage buckets, or unknown VPS IPs.

### 6. Impact & Anti-Recovery
- **Attacker playbook**: kill backup services and Volume Shadow Copies (`vssadmin delete shadows`, `wmic shadowcopy delete`, `wbadmin`), disable Defender (`5001`), then push hybrid/intermittent encryption (e.g., ChaCha20 + RSA) via GPO or PsExec.
- **Defender signals**:
  - **Kill-switch alerts**: `vssadmin`, `wbadmin`, `bcdedit /set {default} recoveryenabled No`, Defender disabled (`5001`), Security/System log clear (`1102`/`104`).
  - **Filesystem**: sudden mass rename/extension append and ransom note drops across `$UsnJrnl` and `$MFT`.

## Gotchas

- **Kerberoasting cracks a Kerberos TGS, not an NTLMv2 hash**: you're hunting Event `4769` (especially RC4 `0x17`), not NTLM `4776`.
- **Golden Ticket recovery requires a double `krbtgt` reset**: reset `krbtgt` password twice, spaced by at least the max TGT lifetime (typically 10+ hours), because AD keeps the current and one previous `krbtgt` key valid.
- **If you find Rclone or AD recon, assume encryption is hours away**: prioritize containment and DC protection immediately while preserving volatile evidence.

## Related

- [Teams ClickFix to a Sideloaded Backdoor and rclone Exfiltration](writeups.html#teams-clickfix-sideload-rclone)
- [Ditto DLL Side-Loading and Domain Compromise](writeups.html#ditto-delivery-chain)
- [Commonly Exploited Ports (Triage Reference)](knowledge.html#common-exploited-ports)
