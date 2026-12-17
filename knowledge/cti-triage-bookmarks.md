---
id: cti-triage-bookmarks
title: "CTI & DFIR Triage Bookmarks"
summary: "Daily IP, URL, sandbox, and reference bookmarks for fast alert triage and infrastructure pivoting."
category: Bookmarks
pinned: true
date: 2026-12-17
tags: [tooling, triage, opsec]
---

# CTI & DFIR Triage Bookmarks

## Why / When

First stops when an alert drops an unknown IP, domain, URL, or file hash. Organized from passive lookup (safe) to active/sandbox detonation (watch OPSEC).

## Method

### IP & Infrastructure Lookup (Passive First)
- [IPinfo](https://ipinfo.io/) — ASN, org, geolocation, hosting vs residential check.
- [MaxMind](https://www.maxmind.com/) — GeoIP and anonymous proxy/VPN context.
- [AbuseIPDB](https://www.abuseipdb.com/) — Crowdsourced brute-force, scanning, and abuse reports.
- [VirusTotal](https://www.virustotal.com/) — Passive DNS, communicating files, detections, and graph pivots.
- [Hurricane Electric BGP](https://bgp.he.net/) — ASN peers, prefixes, and netblock ownership.

### Threat Intel & Internet-Wide Pivoting
- [Censys Search](https://search.censys.io/) — Open ports, TLS certificate pivots, and JARM fingerprints.
- [Shodan](https://www.shodan.io/) — Exposed services, banners, SSL CNs, and C2 panel hunts.
- [AlienVault OTX](https://otx.alienvault.com/) — Community pulses, passive DNS, and IOC clustering.
- [FOFA](https://en.fofa.info/) — Asset search engine; strong coverage for non-Western C2 infrastructure.

### URL & Phishing Triage
- [urlscan.io](https://urlscan.io/) — Safe screenshot, DOM, redirect chain, and contacted IPs/scripts.
- [URLVoid](https://www.urlvoid.com/) — Multi-engine domain reputation check.
- [URLhaus](https://urlhaus.abuse.ch/) — Active malware distribution URLs and payload tags.

### Sandboxes & Malware Repositories
- [ANY.RUN](https://any.run/) — Interactive sandbox for quick execution-chain and network checks.
- [Hybrid Analysis](https://www.hybrid-analysis.com/) — Automated behavioral reports and MITRE ATT&CK mapping.
- [MalwareBazaar](https://bazaar.abuse.ch/) — Sample hashes, family tags, YARA hits, and delivery context.
- [Malpedia](https://malpedia.caad.fkie.fraunhofer.de/) — Curated malware family profiles and public writeup index.

### DFIR & Detection Reference
- [The DFIR Report](https://thedfirreport.com/) — Real-world intrusion timelines (best reference for learning ransomware chains backwards).
- [LOLBAS](https://lolbas-project.github.io/) — Living-off-the-land Windows binaries and abuse flags.
- [GTFOBins](https://gtfobins.github.io/) — Unix binaries abused for shell escape, privesc, and file transfer.
- [MITRE ATT&CK](https://attack.mitre.org/) — Technique IDs, data sources, and detection ideas.
- [CyberChef](https://gchq.github.io/CyberChef/) — Local browser decoding, XOR, base64, and carving.

## Gotchas

- **Search hashes before uploading**: never upload internal documents, client files, or custom targeted payloads to public VirusTotal, ANY.RUN, or Hybrid Analysis — attackers monitor uploads for their own samples.
- **Set urlscan.io to Private/Unlisted** when checking phishing links containing unique victim tracking tokens or company-specific URLs.
- **Passive data can be stale**: confirm ASN/DNS ownership timestamps match the incident window, especially on shared VPS/CDN IPs.

## Related

- [Commonly Exploited Ports (Triage Reference)](knowledge.html#common-exploited-ports)
- [ClickFix & Staged Loader Triage Checklist](knowledge.html#clickfix-loader-triage)
