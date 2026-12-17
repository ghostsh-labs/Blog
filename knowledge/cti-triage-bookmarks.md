---
id: cti-triage-bookmarks
title: "CTI & Triage Bookmarks"
summary: "My usual IP, URL, sandbox, and reference sites when triaging an alert."
category: Bookmarks
pinned: true
date: 2026-12-17
tags: [tooling, triage, opsec]
---

# CTI & Triage Bookmarks

Just the sites I keep jumping back to when an unknown IP, URL, or hash pops up. Start with the passive ones first before detonating anything.

## Basic IP lookup
- [IPinfo](https://ipinfo.io/) - ASN, hosting vs residential, quick geo
- [MaxMind](https://www.maxmind.com/) - GeoIP / VPN context
- [AbuseIPDB](https://www.abuseipdb.com/) - quick check if it's a known scanner or brute-forcer
- [VirusTotal](https://www.virustotal.com/) - passive DNS, communicating files, detections
- [Hurricane Electric BGP](https://bgp.he.net/) - ASN peers and netblocks

## Recon & pivoting
- [Censys](https://search.censys.io/) - open ports, TLS certs, JARM pivots
- [Shodan](https://www.shodan.io/) - exposed services, banners, C2 panels
- [AlienVault OTX](https://otx.alienvault.com/) - pulses and passive DNS
- [FOFA](https://en.fofa.info/) - solid for finding C2 infra Shodan misses

## URLs & phishing
- [urlscan.io](https://urlscan.io/) - safe screenshot, redirect chain, DOM, contacted IPs
- [URLVoid](https://www.urlvoid.com/) - quick multi-engine domain reputation check
- [URLhaus](https://urlhaus.abuse.ch/) - active malware download URLs

## Sandboxes & samples
- [ANY.RUN](https://any.run/) - quick interactive look at execution chains and C2 traffic
- [Hybrid Analysis](https://www.hybrid-analysis.com/) - automated behavioral reports
- [MalwareBazaar](https://bazaar.abuse.ch/) - hashes, family tags, YARA matches
- [Malpedia](https://malpedia.caad.fkie.fraunhofer.de/) - malware family summaries and writeup links

## Reference stuff
- [The DFIR Report](https://thedfirreport.com/) - full real-world intrusion breakdowns
- [LOLBAS](https://lolbas-project.github.io/) - Windows living-off-the-land binaries
- [GTFOBins](https://gtfobins.github.io/) - Linux binary abuse
- [MITRE ATT&CK](https://attack.mitre.org/) - technique IDs and data sources
- [CyberChef](https://gchq.github.io/CyberChef/) - decoding, base64, XOR, carving

## Reminders
- Always search the **hash** on VT / ANY.RUN before uploading a file. Don't upload internal docs or custom payloads to public sandboxes.
- Use Private/Unlisted scans on urlscan.io if the phish URL has a victim email or unique token in it.
- Passive DNS can be old. Double-check dates if it's a shared VPS or CDN IP.
