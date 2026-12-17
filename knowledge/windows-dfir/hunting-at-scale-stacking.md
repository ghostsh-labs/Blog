---
id: hunting-at-scale-stacking
title: "Threat Hunting at Scale: Stacking, Baselines & Frameworks"
summary: "How to hunt across a fleet using least-frequency-of-occurrence stacking, baseline diffs, and scope tracking."
category: DFIR
pinned: false
date: 2026-12-17
tags: [windows-dfir, methodology, workflow, triage]
---

# Threat Hunting at Scale: Stacking, Baselines & Frameworks

## Why / When

Full dead-box forensics doesn't scale to 50 or 5,000 endpoints. Use targeted triage + frequency analysis ("stacking") to surface anomalies across an entire fleet, then pull deep artifacts only from the hosts that light up.

## Method

### 1. Least Frequency of Occurrence (Stacking)
- Collect the same artifact or telemetry field across many hosts, group by value, count unique hosts, and inspect the **rarest** rows first — legitimate OS/corporate software repeats everywhere; attacker tooling is usually rare.
- **High-ROI attributes to stack**:
  - Windows Services (Name + `ImagePath`) and Scheduled Tasks (Name + Action)
  - Autoruns / `Run` keys and Startup folder items
  - Parent → Child process pairs + `FolderPath` (flag system binaries outside `System32`)
  - Loaded unsigned DLLs, listening ports, and local `Administrators` members
  - Outbound User-Agents, rare external domains/ASNs, and high-entropy filenames/service names

### 2. Four Core Hunting Triggers
1. **Hypothesis-driven**: start from a known TTP (e.g., *"attacker abuses `WmiPrvSE.exe` or renamed `rclone`"*), verify telemetry exists, then hunt the behavior.
2. **Anomaly / Stacking**: no specific IOC needed — let rare outliers across hosts expose unknown tools.
3. **Intel-led**: new threat report or actor tradecraft drops → map TTPs to ATT&CK → sweep your environment.
4. **IOC sweeps**: fast hash/IP/domain check across SIEM/EDR/Velociraptor (cheap, but perishable — always pair with behavioral hunts).

### 3. Enterprise IR Scaling Workflow
- **Triage-first**: push targeted collection (Velociraptor hunts, KAPE targets, EDR live response) instead of imaging full drives blindly.
- **Keep a live Scope Tracker**: one table with `Hostname | First/Last Malicious Activity (UTC) | Accounts | IOCs | Contained? | Eradicated?`.
- **Protect IR credentials**: never RDP into a suspected compromised box with a Tier-0/Domain Admin account (leaves reusable creds in LSASS) — use EDR live response, Velociraptor, or Restricted Admin / Remote Credential Guard.

### 4. Quick Intel Framework Map
- **MITRE ATT&CK**: shared taxonomy of adversary tactics & techniques (*what + why*).
- **Cyber Kill Chain**: linear intrusion stages (*recon → weaponization → delivery → exploitation → installation → C2 → actions*).
- **Diamond Model**: links **Adversary ↔ Capability ↔ Infrastructure ↔ Victim** for pivoting and campaign clustering.
- **Pyramid of Pain**: Hashes < IPs < Domains < Host/Network Artifacts < Tools < **TTPs** (hunt as high up as telemetry allows).

## Gotchas

- **Rare ≠ automatically malicious**: developers, IT admins, and one-off legacy servers create rare hits — combine rarity with **path**, **signature**, **parent process**, and **first-seen time**.
- **AI in IR is a lead, not evidence**: useful for summarizing large CSVs, brainstorming hypotheses, or drafting notes, but never send restricted client/PII data outside authorized boundaries, watch for prompt injection inside attacker logs/filenames, and verify every claim against raw artifacts.

## Related

- [Turning Intrusions Into High-Signal Detections](knowledge.html#detection-engineering-basics)
- [Ransomware Lifecycle: Working Backwards from Attacker TTPs](knowledge.html#ransomware-lifecycle-backwards)
- [Windows Hardening & Audit Policy Baseline](knowledge.html#windows-hardening-attack-surface)
