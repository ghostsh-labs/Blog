---
id: ransomware-lifecycle-backwards
title: "Ransomware Playbook (Learning Backwards)"
summary: "Walking through a typical human-operated ransomware chain from the attacker's side to see what defenders catch."
category: DFIR
pinned: true
date: 2026-12-17
tags: [methodology, triage, windows]
---

# Ransomware Playbook (Learning Backwards)

I like working backwards from how ransomware crews actually operate. Once you know what step they're on, you immediately know what happened right before and what they're about to do next.

## 1. Initial access
Most crews either phish (attachments, fake logins, ClickFix, vishing/Teams), hit exposed VPN/RDP/Exchange bugs, stuff leaked creds, or just buy access from an Initial Access Broker (IAB). Domain Controller access sells for way more than a random user box.

What to check first:
- Browser history, `Zone.Identifier` (Mark of the Web), `RunMRU`
- VPN / firewall / Entra `SigninLogs` for weird ASNs or password sprays
- Freshly installed RMM tools (ScreenConnect, AnyDesk, TeamViewer) right after a sketchy login

## 2. AD discovery
Once they land, they want a map of Active Directory — Domain Admins, Domain Controllers, file shares, trusts. Usually LDAP queries via BloodHound/SharpHound, AdFind, PowerView, or built-in `nltest` / `net group`.

What shows up:
- Heavy LDAP queries from a normal user workstation
- `4688` / `4104` / Sysmon `1` showing `AdFind`, `nltest /domain_trusts`, `net group "Domain Admins" /domain`
- SharpHound `.zip` files dropped in `$MFT` / `$UsnJrnl`

## 3. Priv esc & Kerberos / creds
Goal is local admin → Domain Admin.
- **Kerberoasting**: grab service tickets for accounts with SPNs (`Rubeus`, `GetUserSPNs.py`) and crack them offline. Look for DC `4769` with RC4 (`0x17`) on non-machine SPNs. *(Note: this is a Kerberos TGS, not an NTLMv2 hash.)*
- **Cred dumping**: LSASS dumps (Sysmon `10` touching `lsass.exe`), SAM/SYSTEM/`NTDS.dit`.
- **DCSync**: replicate hashes straight from a DC (`4662` replication GUIDs from a non-DC account).
- **Tickets & hashes**: Pass-the-Hash (`4624` Type 9 + Type 3 NTLM), Golden Ticket (`krbtgt` hash), Silver Ticket (service hash, skips DC), unconstrained delegation, weak AD ACLs.

## 4. Lateral movement to the DC
They reuse admin hashes/creds to hop over SMB/PsExec, WMI, RDP, or WinRM until they own a Domain Controller.
- SMB/PsExec: target `4624` Type 3, `5140`/`5145` (`ADMIN$`/`IPC$`), `7045` new service
- WMI / WinRM: `WmiPrvSE.exe` or `wsmprovhost.exe` spawning `cmd`/`powershell`
- RDP: `4624` Type 10 + `1149` + source box `Servers` MRU
- Once on the DC, they can push payloads everywhere with a GPO (`5136`/`5137` or SYSVOL edits)

## 5. Staging & exfil (double extortion)
Before encrypting, they zip up valuable shares/DBs (7-Zip/WinRAR in `C:\Temp` or `ProgramData`) and push them out with Rclone (often renamed), FileZilla/WinSCP, StealBit/Exmatter, or even P2P/Tox.

Where to spot it:
- `SRUDB.dat` (SRUM) showing massive outbound bytes from an unusual binary
- Prefetch / Amcache for `rclone`, `7z`, `winscp`, or renamed exes in `ProgramData` / `Users\Public`
- Big sustained HTTPS uploads to Mega, cloud buckets, or random VPS IPs

## 6. Encryption & killing recovery
Right before locking everything, they kill backups and shadow copies (`vssadmin delete shadows`, `wmic shadowcopy delete`, `wbadmin`), turn off Defender (`5001`), and run fast hybrid/intermittent encryption (ChaCha20 + RSA, or partial file encryption for speed).

## Things to remember
- If you see AD recon or Rclone on a live case, assume encryption is hours away. Move fast on containment and protect the DCs.
- Fixing a Golden Ticket takes a **double** `krbtgt` password reset (spaced 10+ hours apart), because AD keeps the current and previous key valid.

## Related
- [Teams ClickFix to Sideloaded Backdoor & rclone](writeups.html#teams-clickfix-sideload-rclone)
- [Ditto DLL Side-Loading and Domain Compromise](writeups.html#ditto-delivery-chain)
- [AD & Kerberos Forensics](knowledge.html#ad-kerberos-forensics)
