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
| Attack | What They Do | Key Event ID / Tell |
|---|---|---|
| **Kerberoasting** | Requests service tickets (TGS) to crack offline | DC `4769` with **RC4 (`0x17`)** against non-machine SPNs (no `$`), especially bursts from one box. |
| **AS-REP Roasting** | Targets accounts with pre-auth disabled | DC `4768` with `PreAuthType = 0` + RC4 (`0x17`). |
| **Pass-the-Hash (PtH)** | Logs in with stolen NT hash over NTLM | Source: `4624` **Type 9** (`seclogo`). Target: `4624` **Type 3** NTLM, `KeyLength=0`. |
| **Overpass-the-Hash** | Uses NT hash to request a real Kerberos TGT | Source `4624` Type 9 + DC `4768` using **RC4 (`0x17`)** where AES (`0x12`) is normal. |
| **Golden Ticket** | Forges any TGT offline using `krbtgt` hash | DC `4769` with **no prior `4768`**, >10h ticket lifetime, or impossible user/group combo. |
| **Silver Ticket** | Forges one service TGS (skips DC completely) | Target `4624`/`4672` Kerberos with **zero matching `4769` on any DC**. |
| **DCSync** | Replicates hashes from a DC over DRSUAPI | DC **`4662`** replication GUIDs (`DS-Replication-Get-Changes*`) from a **non-DC** account. |
| **`NTDS.dit` Theft** | Copies `NTDS.dit` + `SYSTEM` via `ntdsutil`/VSS | DC `Application` ESENT **`325`/`326`/`327`** + `4688` for `ntdsutil`/`vssadmin`. |
| **AD CS (ESC1 / ESC8)** | Forges auth cert (survives password resets) | CA **`4886`** (request) & **`4887`** (issued) — needs CA auditing enabled. |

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
