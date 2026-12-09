---
id: ditto-delivery-chain
title: "Ditto DLL Side-Loading and Domain Compromise"
summary: "A vishing call led to Quick Assist, a side-loaded RAT, and DCSync observed 30 minutes after the session began."
category: DFIR
date: 2026-10-02
tags: [vishing, quick-assist, ditto, dll-sideload, rat, domain-compromise, delivery-chain, credential-access, social-engineering, windows, malware]
---

# Ditto DLL Side-Loading and Domain Compromise

*Sanitized: no client-identifying details. IOCs shared for defensive use.*

## TL;DR

- A vishing call talked a user into accepting a Quick Assist session, handing the operator interactive keyboard access.
- Defender blocked the first MSI side-load (`pdf24.exe` + `userenv.dll`), but a second MSI landed three minutes later—side-loading the same Botan 3 RAT via a fake `vcruntime140.dll` beside `Ditto.exe`.
- The implant beaconed to `45.55.94[.]174` over raw UDP/53; PetitPotam coercion hit a DC at T+18 min, and DCSync from the workstation followed at T+30 min (KRBTGT treated as exposed).
- By T+48 min the operator had RDP'd to two more servers with an over-privileged service account and installed GetScreen and DWAgent—no ransomware deployed, pointing to access brokering.

```
CLASS   : Vishing / RMM -> DLL side-load -> domain compromise
VECTOR  : Vishing call -> Quick Assist -> MSI installers
IMPLANT : Botan 3 AES-GCM RAT (fake vcruntime140.dll in Ditto)
C2      : 45.55.94[.]174 (UDP/53 non-DNS)
IMPACT  : DCSync (KRBTGT exposed), 3 persistent footholds (GetScreen + DWAgent)
TTC     : 30 min (Quick Assist to DCSync)
```

## Attack Chain

<!-- chain -->

```
Vishing call → Quick Assist session → recon
  → pd_53updates.msi → pdf24.exe + userenv.dll (blocked)
  → dt_53updates.msi → Ditto.exe + fake vcruntime140.dll
  → Botan RAT beacon (UDP/53)
  → PetitPotam → suspected NTLM relay → observed DCSync
  → RDP with an over-privileged service account → GetScreen + DWAgent
```

## Analysis

### 1. Vishing, Quick Assist, and rapid payload swap

The operator called the user and coached them into accepting a Quick Assist session. After two minutes of `whoami`, `ipconfig`, and `net user /domain`, they downloaded `pd_53updates.msi` from `45.61.163[.]226` to side-load a malicious `userenv.dll` under `pdf24.exe`. Defender blocked it (`Potential Side-Loaded Behavior Was Blocked`), costing the operator roughly 90 seconds.

Three minutes later, `dt_53updates.msi` succeeded. It installed Ditto (an open-source clipboard manager) into `%LOCALAPPDATA%\Ditto\` alongside a fake `vcruntime140.dll` and a Startup folder shortcut (`Ditto.lnk`). Because Windows resolves DLLs from the application directory before `System32`, `Ditto.exe` loaded the implant directly—and a clipboard manager already makes API calls that blend in well. Static strings tied the quarantined Stage 1 `userenv.dll` and the fake `vcruntime140.dll` to the exact same build:

```
Compiler : GCC: (GNU) 13-win32
Crypto   : Botan 3.0.0 (unreleased), AES-256/GCM
C2 (b64) : NDUuNTUuOTQuMTc0  ->  45.55.94[.]174 (UDP/53)
GUID     : 573d2149-b7b1-4d54-b0d4-403195f3984e
```

Traffic to `45.55.94[.]174:53/UDP` went to an external non-resolver IP with malformed (non-DNS) payloads, confirming DNS-as-transport (AES-256-GCM wrapping is inferred from the Botan strings and beacon template; traffic was not decrypted).

### 2. Coercion, DCSync, and lateral persistence

Nine minutes after Ditto landed, Advanced Hunting showed PetitPotam coercion against a domain controller over `\PIPE\efsrpc`, immediately followed by the DC connecting out to a DigitalOcean VPS (`167.172.212[.]171`)—consistent with a relayed authentication. Eleven minutes later, the workstation issued `DRSGetNCChanges` (DCSync) against that DC. Because the replication scope covered KRBTGT, we treated KRBTGT as compromised.

The operator then used an over-privileged service account to RDP to two additional servers and deployed GetScreen.me and DWAgent on both, establishing three persistent footholds within 48 minutes.

## Timeline

Relative to the Quick Assist session starting.

```
T+0        Quick Assist session established
T+7 min    Stage 1 MSI downloaded
T+9 min    Stage 1 side-load blocked
T+10 min   Stage 2 MSI downloaded, Ditto installed
T+18 min   PetitPotam against the DC
T+30 min   DCSync observed
T+40 min   RDP to second host
T+45 min   RDP to third host
T+48 min   GetScreen / DWAgent persistence on both
```

## Open Questions

- **NTLM relay target & escalation path:** The DC's outbound connection to `167.172.212[.]171` after `\PIPE\efsrpc` coercion points to a relay, but the relay target (AD CS, LDAP, etc.) and how it yielded replication rights remain unconfirmed.
- **C2 payload decryption:** UDP/53 packets were not decrypted; AES-256-GCM framing is inferred from static Botan strings.

## Detection

- **Triage blocked side-loads:** Defender blocked Stage 1 as `Potential Side-Loaded Behavior Was Blocked`, then missed Stage 2 three minutes later—route blocked side-load alerts to the SOC instead of treating them as closed.
- **`vcruntime140.dll` under `%LOCALAPPDATA%`:** Side-loaded runtimes outside `System32` can occur in portable apps, so correlate with a same-day Startup `.lnk` creation.
- **External non-DNS UDP/53:** Any host sending UDP/53 to an IP outside your configured resolvers, especially with malformed DNS structure.
- **Post-Quick Assist MSI installs:** `msiexec` launching a freshly downloaded MSI within minutes of a Quick Assist session starting.
- **Workstation DCSync:** `DRSGetNCChanges` initiated by any host that is not a domain controller.

## ATT&CK

| ID | Technique | Where |
|----|-----------|-------|
| T1566.004 | Phishing: Spearphishing Voice | The vishing call |
| T1219.002 | Remote Access Tools: Remote Desktop Software | Quick Assist, then GetScreen and DWAgent |
| T1204.002 | User Execution: Malicious File | The two MSIs |
| T1574.001 | Hijack Execution Flow: DLL | `vcruntime140.dll` side-load (formerly T1574.002) |
| T1547.001 | Boot or Logon Autostart Execution: Registry Run Keys / Startup Folder | `Ditto.lnk` |
| T1095 | Non-Application Layer Protocol | UDP/53 that isn't DNS |
| T1573.001 | Encrypted Channel: Symmetric Cryptography | AES-256-GCM beacon |
| T1187 | Forced Authentication | PetitPotam |
| T1003.006 | OS Credential Dumping: DCSync | Replication from the workstation |
| T1021.001 | Remote Services: Remote Desktop Protocol | RDP to two more servers |

## IOCs

### Network

```
45.55.94[.]174        C2 (UDP/53)
45.61.163[.]226       MSI staging
167.172.212[.]171     DC outbound connection (DigitalOcean VPS), consistent with NTLM relay
NDUuNTUuOTQuMTc0      Base64 of 45.55.94[.]174
```

### Hashes

```
dt_53updates.msi    849a2c808694426b2afb8848dcea00f9e64538a503b05543e38af1fdee9dd9f8
Ditto.exe           b120f170046b0ba5952d4957dd25e0a394ad28f743b47f2152c973e9fd94f08d
vcruntime140.dll    9d20d9f17dddedd3ea057b68e42ef2ca86ff7c776d59b045213f377ba1707291   (fake)
mfc140u.dll         27ebf5ed915a573aa10a4ec18b3626a297032f3c46afc2daf45d8bb1ffecfe66
msvcp140.dll        968bbd2a36b04cc5795c6fc99afe85e4d294ff9c28032ce0e870463827181799
vcruntime140u.dll   eb6a3a491efcc911f9dff457d42fed85c4c170139414470ea951b0dafe352829
ICU_Loader.dll      15a9c2550759eee371d57fa69e4d7d596235f2f061cd17ca123cba535a24fbcd
DittoUtil.dll       1ba47b26175855cba499ff8e951af5193e662319e96d497f4270daac440da1fd
```

### Host

```
%LOCALAPPDATA%\Ditto\                  (Ditto.exe, fake vcruntime140.dll, companion DLLs, Addins\DittoUtil.dll)
%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\Ditto.lnk
userenv.dll dropped next to pdf24.exe (Stage 1)
Implant GUID: 573d2149-b7b1-4d54-b0d4-403195f3984e
Build strings: Botan 3.0.0 (unreleased), AES-256/GCM, GCC: (GNU) 13-win32
```
