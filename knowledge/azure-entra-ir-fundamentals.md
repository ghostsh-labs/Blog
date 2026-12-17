---
id: azure-entra-ir-fundamentals
title: "Azure & Entra ID Notes for IR"
summary: "The security and IR bits from my AZ-104 notes — Entra ID, Azure Monitor alerts, NSGs, storage, and backups."
category: DFIR
pinned: false
date: 2026-12-17
tags: [triage, windows]
---

# Azure & Entra ID Notes for IR

Distilled down from AZ-104 prep to the stuff that actually comes up when investigating cloud/M365 incidents.

## Entra ID vs on-prem AD
- Every tenant starts with `<name>.onmicrosoft.com` (permanent) plus verified custom domains (TXT/MX).
- No OUs and no GPOs. Entra uses users, **devices**, groups, Conditional Access, RBAC, and Azure Policy.
- Stuff to check during an incident: MFA methods, Identity Protection risk alerts, SSPR, SSO/Federation, and Enterprise App / OAuth consent grants.
- Watch out for modern M365 attacks:
  - **AiTM phishing / PRT theft**: steals session tokens past MFA. Check *non-interactive* sign-in logs for an odd IP/UA reusing an active session.
  - **Device-code / OAuth consent phishing**: gives persistent app access without needing the password again.
  - **Mailbox abuse**: Unified Audit Log for `MailItemsAccessed`, sneaky inbox rules (`New-InboxRule`), and `Set-Mailbox` forwarding.

## Azure Monitor & alerts
Two kinds of data:
- **Metrics**: numeric time-series counters (CPU, network egress spikes).
- **Logs**: structured records you query with KQL in Log Analytics (Activity Logs, SignInLogs, AuditLogs).

Three alert types:
1. **Metric alerts** — threshold hits (e.g., high CPU or outbound traffic).
2. **Activity Log alerts** — resource changes (VM created, NSG opened up, backup deleted, role changed).
3. **Log alerts** — scheduled KQL queries.

Every alert rule is just: Target Resource + Condition + Action Group (email/SMS/webhook) + Severity (`0` Critical down to `4` Verbose).

## Networking & exposure
- **NSGs**: stateful L4 firewall rules on subnets or NICs. First place to check if RDP (`3389`), SSH (`22`), or a DB port got left open to the internet.
- **Public Load Balancer**: translates private VM IPs to public IPs and handles outbound SNAT (session affinity uses 2-tuple or 3-tuple hashing). **Internal LB** is private VNet traffic only.
- **App Gateway + WAF**: L7 web load balancer + firewall blocking SQLi, XSS, request smuggling, and scanner noise.
- **VNet Peering** links VNets directly across regions (check for lateral reachability). **Point-to-Site VPN** connects a single user machine into a VNet.

## Storage, SAS tokens & backups
- **Blob** = unstructured files over HTTP/REST (logs, backups, assets). **Azure Files** = SMB file shares.
- **SAS (Shared Access Signature)**: time-limited URL token that grants direct storage access without a normal login. Audit storage logs for leaked or newly minted SAS URLs.
- **AzCopy**: Microsoft's fast CLI copy tool for blobs/files. Admins use it, attackers use it for bulk exfil too.
- **Redundancy is NOT backup**: LRS (3 copies, 1 site), ZRS (3 zones), GRS/GZRS (async copy to 2nd region) only protect against hardware failure. If ransomware deletes blobs, redundancy mirrors the delete — you need soft-delete, versioning, or immutable **Azure Backup**.

## Good to remember
- Disabling an Entra account doesn't instantly kill live sessions. Always revoke refresh tokens and check MFA methods, OAuth apps, and inbox rules too.
