---
id: azure-entra-ir-fundamentals
title: "Azure & Entra ID Fundamentals for IR"
summary: "Core Azure identity, monitoring, networking, and storage concepts distilled from AZ-104 study notes for cloud triage."
category: DFIR
pinned: false
date: 2026-12-17
tags: [methodology, triage, windows]
---

# Azure & Entra ID Fundamentals for IR

## Why / When

On-prem Active Directory skills don't map 1:1 to cloud breaches. Keep these core Entra ID, Azure Monitor, networking, and storage primitives straight when scoping an Azure/M365 incident or writing KQL queries.

## Method

### Entra ID vs On-Prem AD DS
- **Tenant model**: every tenant starts with `<name>.onmicrosoft.com` (permanent) plus verified custom domains (TXT/MX DNS verification).
- **No OUs or GPOs**: Entra ID organizes users, **devices** (not AD computer objects), and groups — policy enforcement happens via **Conditional Access**, **RBAC**, and **Azure Policy**, not Group Policy.
- **Key identity controls to inspect in IR**: MFA registration methods, **Identity Protection** risk detections, **Self-Service Password Reset (SSPR)**, **SSO / Federation**, and Enterprise App / OAuth consent grants.
- **Modern Entra / M365 attack patterns**:
  - **AiTM phishing & PRT theft**: steals session cookies/tokens and bypasses MFA — check **non-interactive** sign-in logs for unfamiliar IP/User-Agent reusing an active session.
  - **Device-code & OAuth consent phishing**: grants persistent app access without needing the user's password again.
  - **Mailbox abuse**: hunt Unified Audit Log (`MailItemsAccessed`, `New-InboxRule` forwarding/auto-delete rules, `Set-Mailbox` forwarding).

### Azure Monitor & Alerting Signals
- **Two telemetry streams**:
  - **Metrics**: numeric time-series counters (CPU, network egress spikes).
  - **Logs**: structured event records queried with KQL in Log Analytics (Activity Logs, SignInLogs, AuditLogs, Diagnostic Logs).
- **Three alert rule types**:
  1. **Metric alerts** — threshold triggers (e.g., sustained high outbound bandwidth or CPU).
  2. **Activity Log alerts** — control-plane changes on Azure resources (VM created, NSG modified, backup deleted, role assigned).
  3. **Log alerts** — scheduled KQL queries over Log Analytics tables.
- **Alert anatomy**: Resource scope + Condition (signal/logic) + **Action Group** (email/SMS/webhook/automation) + Severity (`0` Critical → `4` Verbose).

### Networking & Exposure Primitives
- **NSGs (Network Security Groups)**: stateful L4 allow/deny rules attached to subnets or NICs — first place to check why RDP (`3389`), SSH (`22`), or DB ports were internet-reachable.
- **Load Balancers**:
  - *Public LB*: translates private VM IPs to public IPs and handles internet ingress/outbound SNAT (session affinity uses 2-tuple or 3-tuple hashing).
  - *Internal LB*: private VNet traffic distribution only.
- **Application Gateway + WAF**: L7 web load balancer + Web Application Firewall blocking SQLi, XSS, request smuggling, and scanner anomalies.
- **VNet Peering & VPNs**: VNet peering links VNets directly across regions (watch for lateral reachability); **Point-to-Site (P2S) VPN** connects individual client endpoints into a VNet.

### Storage & Exfiltration Surfaces
- **Blob vs Azure Files**: Blob stores unstructured objects (logs, backups, web assets via HTTP/REST); Azure Files provides SMB file shares.
- **SAS (Shared Access Signature) tokens**: time-limited URL credentials granting direct access to storage resources without an interactive logon — audit storage logs for leaked or attacker-minted SAS URLs.
- **AzCopy**: Microsoft's CLI tool for fast bulk copy to/from Azure Storage — legitimate admin utility that also shows up in cloud staging/exfil.
- **Redundancy is not backup**: LRS (3 copies, 1 datacenter), ZRS (3 availability zones), GRS / GZRS (async copy to paired region) protect against hardware failure, **not** ransomware or deletion — check **Azure Backup** and soft-delete / immutability locks instead.

## Gotchas

- **Disabling an Entra user does not immediately kill active sessions**: always revoke refresh tokens and inspect registered MFA devices, inbox rules, and OAuth app consents.
- **Storage redundancy replicates deletion**: if an attacker deletes blobs or storage containers, LRS/GRS mirrors that deletion — recovery depends on soft-delete, versioning, or immutable Azure Backup vaults.

## Related

- [Ransomware Lifecycle: Working Backwards from Attacker TTPs](knowledge.html#ransomware-lifecycle-backwards)
- [CTI & DFIR Triage Bookmarks](knowledge.html#cti-triage-bookmarks)
