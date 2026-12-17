---
id: pcap-nsm-triage
title: "PCAP & Network Security Monitoring (NSM) Triage"
summary: "Fast workflow for triaging packet captures and Zeek logs to surface C2 beacons, DNS tunneling, and carved payloads."
category: DFIR
pinned: false
date: 2026-12-17
tags: [triage, methodology, linux]
---

# PCAP & Network Security Monitoring (NSM) Triage

## Why / When

Packet captures look overwhelming if you scroll packet-by-packet in Wireshark. Work top-down — protocol stats → conversations → DNS/HTTP/TLS metadata → stream inspection and file carving — so you hit the suspicious flow in minutes.

## Method

### 1. Get the Big Picture First (Stats & Top Talkers)
- Check protocol breakdown and top IP conversations to spot unusual protocols, port scans, or huge outbound transfers:

```bash
tshark -r capture.pcap -q -z io,phs
tshark -r capture.pcap -q -z conv,ip
```

### 2. Sweep DNS, HTTP, and TLS Metadata
- Extract contacted domains across DNS, cleartext HTTP, and HTTPS TLS SNI:

```bash
tshark -r capture.pcap -Y "dns.flags.response == 0" -T fields -e frame.time_utc -e ip.src -e dns.qry.name
tshark -r capture.pcap -Y "tls.handshake.extensions_server_name || http.host" -T fields -e frame.time_utc -e ip.src -e ip.dst -e tls.handshake.extensions_server_name -e http.host -e http.request.uri
```

- What to hunt for:
  - **Beaconing**: regular periodic intervals (e.g., every 60s ± small jitter) with near-identical byte sizes to the same external IP/domain.
  - **DNS anomalies**: unusually long/high-entropy subdomains (DGA or DNS tunneling), heavy `TXT`/`NULL` queries, or direct DNS queries bypassing internal resolvers.
  - **HTTP/TLS anomalies**: direct IP-only HTTP requests (no Host domain), weird or missing User-Agents, self-signed or newly minted short-lived TLS certs, non-standard ports (`443` running non-TLS or HTTP on `8443`).

### 3. Inspect Flows & Carve Transferred Objects
- Follow a suspicious TCP stream in CLI or export cleartext HTTP/SMB objects straight to disk:

```bash
tshark -r capture.pcap -q -z follow,tcp,ascii,0
tshark -r capture.pcap --export-objects http,./exported_http
tshark -r capture.pcap --export-objects smb,./exported_smb
```

### 4. Convert Large PCAPs to Zeek Logs
- When a PCAP is too big for Wireshark, run `zeek -r capture.pcap` and pivot cleanly across structured logs:
  - `conn.log` — duration, byte counts, connection states (`S0` = unanswered SYN/scan, `SF` = normal).
  - `dns.log` — queries, NXDOMAIN spikes, answers.
  - `http.log` & `ssl.log` — URIs, User-Agents, SNI, certificate subjects.
  - `files.log` — MIME types and hashes of carved files.

## Gotchas

- **Encrypted TLS hides payload, not metadata**: even without decryption keys, you still have destination IP/ASN, TLS SNI, certificate issuer/subject, JA3/JA4 fingerprints, timing intervals, and byte ratios.
- **Check byte asymmetry for exfiltration**: normal web browsing pulls far more bytes inbound than outbound; sustained outbound-heavy HTTPS/FTP/SSH flows to a single host deserve immediate inspection.
- **Don't trust port numbers alone**: verify the actual protocol dissector (`io,phs`) — C2 channels frequently run raw TCP or HTTP over `443` or `53`.

## Related

- [Commonly Exploited Ports (Triage Reference)](knowledge.html#common-exploited-ports)
- [CTI & DFIR Triage Bookmarks](knowledge.html#cti-triage-bookmarks)
