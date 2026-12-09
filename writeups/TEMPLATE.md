<!--
  Writeup template. Not published: build_writeups.py skips this file.
  Copy it to a new lowercase-name.md (e.g. mynewpost.md) to start a post.
-->

# Style

Short, narrative, human. Tell it in the order it happened, in plain
sentences. Every sentence should be something only someone who worked the
case could write. Target a 4-5 minute read.

- Prose carries the explanation, code blocks carry evidence. Don't restate a code block in prose.
- Go deeper only on what's actually interesting. Everything else gets a sentence.
- No API-by-API walkthroughs, no pasted scripts, no background ("what is ClickFix"), no generic advice.
- Hedge once, where the evidence is thin. Label unknowns in a clause ("unconfirmed", "didn't recover"). Don't invent.
- No filler ("it's worth noting", "furthermore", "in summary").

# Confidentiality (do this first)

These are sanitized from real cases. Remove client or org names, hostnames,
usernames, domain or tenant names, internal IPs, ticket numbers, and
absolute incident dates and times (use T+ relative times). Generalize
weaknesses in the victim's environment ("an over-privileged service
account"). Attacker infrastructure and hashes stay.

# Skeleton

Same order every post. Drop a section if it doesn't apply; don't rename it.

1. `# Title`, then the line: *Sanitized: no client-identifying details. IOCs shared for defensive use.*
2. `## TL;DR`: 3-5 short bullets, then the quick-reference block:
   ```
   CLASS   :
   VECTOR  :
   IMPLANT :
   C2      :
   IMPACT  :
   ```
   Optional `TTC` line only with real timestamps.
3. `## Attack Chain`: the line `<!-- chain -->`, then the arrow diagram, kept tight.
   The site build replaces the marker with the visual chain (one row per tactic, top to bottom, one blob per step, arrows between them; click a step to trace its path and see the evidence) and folds the arrow diagram under "Text version". On GitHub only the arrow diagram shows.
   Chain data is `chains/<id>.json` (`<id>` is the frontmatter id). Copy `chains/castleloader-finger-hollowed-agent.json`, fill it in, run `python pipeline.py build`, and fix any `CHAIN WARNING` it prints.
   - Same facts as the post, nothing new. IOCs and ATT&CK IDs are copied from the post, defanged.
   - `nodes` are in attack order; that order is the step number. `phases` are ATT&CK tactics and become the section labels.
   - `edges` are the arrows: `[from, to]`, or `[from, to, "suspected"]` to override the colour. Keep them pointing right or down, to the same row or the next one; an arrow that skips a row or goes back up draws badly.
   - Three steps per tactic is the most that fits in a row. On phones the blobs stack and the arrows are hidden, so the step numbers must read in order.
   - `confirmed` needs evidence in the post. Anything unproven is `suspected`, with a note saying what would confirm it. `impact` is the damage, `detected` is where a detection fired.
   - `label` under 25 characters, `sub` under 60. `icon` is a Font Awesome 6 solid name.
4. `## Analysis`: the technical breakdown in 2-3 numbered `###` stages (e.g., `### 1. Initial access`, `### 2. Loader`, `### 3. Payload and C2`). Weave proof and tools inline where each finding happens, and include 1-2 short artifact/command blocks to anchor the prose.
5. `## Timeline`: only with real timestamps, in a code block, as `T+7 min` / `T+6 h 20 min`. Say what T is.
6. `## Open Questions`: optional, 1-3 short bullets for what couldn't be confirmed or remains open. Drop if none.
7. `## Detection`: 3-5 bullets with bold signal headers (`**Signal:** ...`). Each is a behavior from this case a defender could hunt or alert on, specific enough to act on (process, path, command line, port). No generic advice. No KQL unless it has been run against real data; then one query, commented, marked `Status: tested against case data`.
8. `## ATT&CK`: `| ID | Technique | Where |`. Verify every ID on attack.mitre.org; IDs get merged (T1574.002 is now T1574.001).
9. `## IOCs`: `### Network`, `### Hashes`, `### Host`, in code blocks. Defang everywhere, including prose and the attack chain: `hxxp://`, `1.2.3[.]4`, `example[.]com`. Leave hashes as-is.

# Frontmatter

```
---
id: short-url-slug
title: "Post Title"
summary: "One sentence for the card."
category: DFIR
date: YYYY-MM-DD
tags: [clickfix, rat, windows]
---
```

`date` is the publish date, not the incident date.

# Tags

`clickfix, vishing, quick-assist, dll-sideload, process-injection, rat,
ransomware, domain-compromise, delivery-chain, credential-access,
social-engineering, windows, malware`

Proper-noun tags (`donut`, `ditto`, `castle-rat`) are fine in addition to
these, not instead of them.
