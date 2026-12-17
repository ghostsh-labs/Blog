---
id: ad-kerberos-forensics
title: "AD & Kerberos Intrusion Notes"
summary: "Normal Kerberos flow, quick attack-to-Event-ID chart, AD CS checks, and krbtgt / Protected Users notes."
category: DFIR
pinned: false
date: 2026-12-17
tags: [windows-dfir, triage, windows]
---

# AD & Kerberos Intrusion Notes

Keeping the normal Kerberos steps straight makes it way easier to spot forged tickets, roasting, and DCSync in Domain Controller logs.

## Normal Kerberos flow (3 steps)
1. **Get a TGT (`4768`)**: user logs in to the DC (KDC) → gets a Ticket Granting Ticket signed with the `krbtgt` key.
2. **Get a service ticket (`4769`)**: user shows the TGT to the DC for a specific service (SPN) → gets a TGS encrypted with that service account's key.
3. **Hit the server (`4624` on target)**: user hands the TGS straight to the target server (DC isn't involved anymore).

## Common AD attacks & what to hunt
| Attack | What they're doing | Key Event ID / tell |
|---|---|---|
| **Kerberoasting** | Grabs service tickets (TGS) to crack offline | DC `4769` with **RC4 (`0x17`)** on non-machine SPNs (no `$`), especially bursts from one box |
| **AS-REP Roasting** | Hits accounts with Kerberos pre-auth turned off | DC `4768` with `PreAuthType = 0` + RC4 (`0x17`) |
| **Pass-the-Hash** | Logs in with stolen NT hash over NTLM | Source `4624` **Type 9** (`seclogo`); target `4624` **Type 3** NTLM, `KeyLength=0` |
| **Overpass-the-Hash** | Uses NT hash to request a real Kerberos TGT | Source `4624` Type 9 + DC `4768` using **RC4 (`0x17`)** when AES (`0x12`) is normal |
| **Golden Ticket** | Forges any TGT offline with `krbtgt` hash | DC `4769` with **no prior `4768`**, >10h ticket lifetime, or impossible user/group combo |
| **Silver Ticket** | Forges one service TGS (skips DC completely) | Target `4624`/`4672` Kerberos with **zero matching `4769` on any DC** |
| **DCSync** | Replicates hashes from DC like a fake DC | DC **`4662`** replication GUIDs (`DS-Replication-Get-Changes*`) from a **non-DC** account |
| **`NTDS.dit` theft** | Copies `NTDS.dit` + `SYSTEM` via `ntdsutil`/VSS | DC `Application` ESENT **`325`/`326`/`327`** + `4688` for `ntdsutil`/`vssadmin` |
| **AD CS (`ESC1`/`ESC8`)** | Gets a forged auth cert (survives password resets) | CA **`4886`** (request) & **`4887`** (issued) — needs CA auditing enabled |

## Containment & hardening reminders
- **If `krbtgt` / a DC got popped**: reset `krbtgt` **twice**, spaced at least 10+ hours apart (max TGT lifetime), since AD keeps the current and one previous `krbtgt` key valid.
- **Protected Users (`RID 525`)**: blocks NTLM, forces AES-only Kerberos, disables delegation, caps TGT at 4 hours (no renewal), and disables cached offline creds. Don't put service or computer accounts in it (and built-in RID `500` Admin is exempt anyway).
- **Check AD persistence before calling it clean**: `AdminSDHolder` ACLs, rogue GPOs (`5136`/`5137`), DCSync rights on domain root, AD CS templates, and `SIDHistory` (`4738`/`4765`).

## Stuff that trips you up
- DC `Security.evtx` overwrites super fast on busy domains — pull DC logs or SIEM data first.
- Some old legacy apps still legitimately use RC4 (`0x17`). Look for **one box requesting multiple SPNs** in a short burst rather than a single RC4 hit.
- Silver Tickets never talk to the DC, so you only spot them by noticing a target `4624` with no matching DC `4769`.
