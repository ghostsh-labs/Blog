---
id: ad-kerberos-forensics
title: "Active Directory & Kerberos Intrusion Forensics"
summary: "How I hunt Kerberoasting, AS-REP Roasting, Pass-the-Hash, Golden/Silver Tickets, DCSync, and NTDS.dit theft in DC and host logs."
category: DFIR
pinned: false
date: 2026-12-17
tags: [windows-dfir, methodology, triage, windows]
---

# Active Directory & Kerberos Intrusion Forensics

## Why / When

Once an attacker lands on a domain-joined box, Active Directory is the fastest path to total compromise. Keeping the exact Kerberos ticket flow and Domain Controller event IDs straight lets me separate normal domain chatter from credential-theft attacks.

## Method

### 1. Normal Kerberos Flow (Baseline)
1. **TGT request (`4768`)**: user authenticates to KDC (Domain Controller) → gets Ticket Granting Ticket signed with `krbtgt` key.
2. **Service Ticket request (`4769`)**: user presents TGT to KDC for a specific SPN (e.g., `cifs/fileserver`) → gets TGS encrypted with that service account's key.
3. **Service access (`4624` on target)**: user presents TGS directly to the target server (KDC isn't contacted again).

### 2. High-Signal AD Attacks & How I Hunt Them
| Attack | What the Attacker Does | What I Look For |
|---|---|---|
| **Kerberoasting** | Requests TGS tickets for user accounts with SPNs and cracks them offline | DC `4769` with **Ticket Encryption Type `0x17` (RC4)**, `Status 0x0`, targeting non-computer SPNs (no trailing `$`) — especially bursts from one workstation. |
| **AS-REP Roasting** | Targets users with *"Do not require Kerberos preauthentication"* set | DC `4768` with `PreAuthType = 0` and RC4 (`0x17`) from unusual hosts. |
| **Pass-the-Hash (PtH)** | Authenticates over NTLM using stolen NT hash without knowing plaintext password | Source: `4624` **Type 9** (`NewCredentials` + `LogonProcess=seclogo`). Target: `4624` **Type 3** with `AuthPackage=NTLM`, `KeyLength=0`, odd workstation name. |
| **Overpass-the-Hash** | Uses stolen NT hash to request a real Kerberos TGT (`sekurlsa::pth` / `Rubeus asktgt`) | Source `4624` Type 9 + DC `4768` with **RC4 (`0x17`)** where AES (`0x12`) is the domain norm. |
| **Golden Ticket** | Forges a TGT offline using stolen `krbtgt` hash — any user, any group, long lifetime | DC `4769` with **no matching prior `4768`**, impossible/blank usernames, abnormal ticket lifetimes (>10h), or `4624` with a SID/group combo that doesn't exist in AD. |
| **Silver Ticket** | Forges a TGS directly using a service/machine hash — bypasses KDC completely | Target host `4624`/`4672` (Kerberos) with **zero corresponding `4769` on any DC**, or blank/mismatched `Account Domain` / PAC anomalies. |
| **DCSync** | Impersonates a DC to replicate password hashes (including `krbtgt`) over DRSUAPI | DC **`4662`** with Object Type `domainDNS` and replication GUIDs (`1131f6aa...`, `1131f6ad...`, `89e95b76...`) where `SubjectUserName` is **not** a Domain Controller machine account (`DC$`). |
| **`NTDS.dit` Theft** | Uses `ntdsutil` / VSS / `vssadmin` on a DC to copy `NTDS.dit` + `SYSTEM` hive | DC `Application.evtx` ESENT **`325`/`326`/`327`** (new/detached database instance) + `4688` for `ntdsutil` / `vssadmin` + `C:\Windows\Temp\` staging. |
| **AD CS Abuse (ESC1 / ESC8)** | Requests/forges a client auth certificate to impersonate another user — survives password resets | CA Security **`4886`** (cert request received) and **`4887`** (cert issued) — requires *Audit Certification Services* + CA audit filter enabled. |

### 3. Containment, Hardening & Recovery Notes
- **If `krbtgt` or a DC was compromised**: perform a **double `krbtgt` password reset** spaced by at least the max TGT lifetime (typically 10+ hours) — AD retains the current and one previous `krbtgt` key, so a single reset leaves forged Golden Tickets working.
- **Protected Users group (`RID 525`)**: blocks NTLM auth, enforces AES-only Kerberos, disables delegation, caps TGTs at **4 hours** with no renewal, and blocks cached/offline creds (never put computer/service accounts in it; note built-in RID `500` Admin is exempt from these auth restrictions).
- **Audit persistence inside AD itself**: check `AdminSDHolder` ACLs, rogue GPOs (`5136`/`5137`), unexpected `DCSync` permissions on the domain root, AD CS templates, and SIDHistory additions (`4738`/`4765`).

## Gotchas

- **DC `Security.evtx` rolls fast**: grab DC logs early (or query SIEM) — on busy domains, local Security logs can overwrite in hours.
- **RC4 (`0x17`) isn't 100% malicious on old networks**: baseline which legacy apps still use RC4 before alerting, and prioritize accounts requesting **multiple distinct SPNs in a short window**.
- **Silver Tickets leave zero trace on the Domain Controller**: if you suspect service-account compromise, you must correlate target-host `4624` events against DC `4769` logs to spot the missing KDC step.

## Related

- [Ransomware Lifecycle: Working Backwards from Attacker TTPs](knowledge.html#ransomware-lifecycle-backwards)
- [Lateral Movement Forensics (Source vs Target Trails)](knowledge.html#lateral-movement-forensics)
- [Windows Hardening & Audit Policy Baseline](knowledge.html#windows-hardening-attack-surface)
