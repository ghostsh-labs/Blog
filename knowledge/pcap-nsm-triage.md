---
id: pcap-nsm-triage
title: "PCAP & Network Triage Notes"
summary: "How I walk through a PCAP top-down with tshark and Zeek instead of scrolling packets one by one."
category: DFIR
pinned: false
date: 2026-12-17
tags: [triage, linux]
---

# PCAP & Network Triage Notes

Never start a PCAP by scrolling Wireshark packet-by-packet. Go top-down: stats → top talkers → DNS/HTTP/TLS metadata → follow streams & carve files.

## 1. Big picture first
Check what protocols are in the capture and who's talking the most:

```bash
tshark -r capture.pcap -q -z io,phs
tshark -r capture.pcap -q -z conv,ip
```

## 2. Pull DNS, HTTP hosts, and TLS SNI
Good way to get a quick list of every domain touched:

```bash
tshark -r capture.pcap -Y "dns.flags.response == 0" -T fields -e frame.time_utc -e ip.src -e dns.qry.name
tshark -r capture.pcap -Y "tls.handshake.extensions_server_name || http.host" -T fields -e frame.time_utc -e ip.src -e ip.dst -e tls.handshake.extensions_server_name -e http.host -e http.request.uri
```

What stands out fast:
- **Beaconing**: steady intervals (like every 60s ± jitter) with nearly identical packet sizes to one IP/domain.
- **Weird DNS**: long high-entropy subdomains (DGA or DNS tunneling), lots of `TXT`/`NULL` queries, or hosts querying external DNS directly instead of internal resolvers.
- **Weird HTTP/TLS**: raw IP in HTTP Host (no domain), odd/missing User-Agent, self-signed or brand-new TLS certs, non-TLS traffic running over port `443`.

## 3. Follow streams & carve payloads
Read a suspicious TCP conversation or dump HTTP/SMB files straight to disk:

```bash
tshark -r capture.pcap -q -z follow,tcp,ascii,0
tshark -r capture.pcap --export-objects http,./exported_http
tshark -r capture.pcap --export-objects smb,./exported_smb
```

## 4. Big PCAP? Run Zeek on it
`zeek -r capture.pcap` splits huge captures into clean tab-separated logs:
- `conn.log` - duration, bytes, connection state (`S0` = unanswered SYN/scan, `SF` = normal)
- `dns.log` - queries, NXDOMAIN bursts, answers
- `http.log` & `ssl.log` - URIs, User-Agents, TLS SNI, cert subjects
- `files.log` - MIME types and hashes of transferred files

## Reminders
- Even when HTTPS is encrypted, you still have destination IP/ASN, TLS SNI, cert issuer/subject, JA3/JA4, timing intervals, and byte counts.
- Normal browsing downloads way more than it uploads. A long outbound-heavy HTTPS/FTP/SSH stream to one host is usually exfil.
- Don't trust port numbers alone — check `io,phs` to see the actual protocol.
