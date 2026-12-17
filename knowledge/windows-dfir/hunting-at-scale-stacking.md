---
id: hunting-at-scale-stacking
title: "Hunting at Scale & Stacking Notes"
summary: "How frequency analysis (stacking) works across a fleet, plus quick notes on IR scope tracking and frameworks."
category: DFIR
pinned: false
date: 2026-12-17
tags: [windows-dfir, methodology, triage]
---

# Hunting at Scale & Stacking Notes

You can't pull full disk images off 500 boxes. Scale IR by pulling tiny high-value artifacts across the fleet, stacking them to find the weird outliers, and only going deep on the hosts that light up.

## Frequency analysis ("stacking")
Grab the same field from lots of machines, count how many hosts share each value, and read the **rarest** ones first. Windows and corporate software repeat everywhere; attacker stuff is usually rare.

Best things to stack:
- Services (Name + `ImagePath`) and Scheduled Tasks (Name + Action)
- `Run` keys, Autoruns, and Startup folder items
- Parent → child process pairs + folder path (spot system binaries outside `System32`)
- Unsigned loaded DLLs, listening ports, and local `Administrators` members
- Outbound User-Agents, rare domains/ASNs, and random-looking filenames/service names

## Four ways a hunt usually starts
1. **Hypothesis-driven**: pick a TTP (*"what if someone abused `WmiPrvSE.exe` or renamed `rclone`?"*), check if we log it, then hunt it.
2. **Stacking / anomaly**: no IOC needed — just look for rare outliers across endpoints.
3. **Intel-led**: read a threat report, map the TTPs to ATT&CK, sweep our fleet.
4. **IOC sweep**: fast hash/IP/domain search across SIEM/EDR/Velociraptor (quick, but perishable — always follow up with behavioral hunts).

## Scaling IR without shooting yourself in the foot
- **Triage first**: Velociraptor hunts, KAPE targets, or EDR live response beat full imaging every time.
- **Keep a Scope Tracker**: simple table of `Host | First/Last Bad Activity (UTC) | Accounts | IOCs | Contained? | Eradicated?`.
- **Don't burn IR creds**: never RDP into a compromised host with a Domain Admin account (drops reusable creds into LSASS). Use EDR live response, Velociraptor, or Restricted Admin / Remote Credential Guard.

## Frameworks (one-liners)
- **MITRE ATT&CK**: shared catalog of adversary tactics/techniques (*what + why*).
- **Cyber Kill Chain**: linear steps from recon → delivery → install → C2 → impact.
- **Diamond Model**: links Adversary ↔ Capability ↔ Infrastructure ↔ Victim for pivoting.
- **Pyramid of Pain**: Hashes < IPs < Domains < Artifacts < Tools < **TTPs** (detect as high up as you can).

## Reminders
- **Rare does not automatically mean evil** — devs, IT scripts, and old one-off servers show up rare too. Pair rarity with path, signature, parent process, and first-seen date.
- **AI in IR is a lead, not evidence**: handy for summarizing huge CSVs or brainstorming hunts, but keep sensitive client/PII data inside policy, watch for prompt injection inside attacker logs/filenames, and verify every finding against raw artifacts.
