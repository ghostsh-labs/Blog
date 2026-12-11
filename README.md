# ghostinthe.sh - DFIR & Threat Research

Live site: **https://ghostsh-labs.github.io/Blog/**

> Use the `/Blog/` URL - `https://ghostsh-labs.github.io/` alone will 404.

Writeups page: **https://ghostsh-labs.github.io/Blog/writeups.html**

<!-- writeups:start -->
- [After NemesIIS, a Python EtherRAT Asks Ethereum for Its C2](https://ghostsh-labs.github.io/Blog/writeups.html#etherrat-python-nemesiis)
- [ClickFix, CastleLoader, and the Second node.exe](https://ghostsh-labs.github.io/Blog/writeups.html#castleloader-finger-hollowed-agent)
- [The Signed flomo App and Its Backdoored app.asar](https://ghostsh-labs.github.io/Blog/writeups.html#flomo-asar-backdoor-reuse)
- [Teams ClickFix to a Sideloaded Backdoor and rclone Exfiltration](https://ghostsh-labs.github.io/Blog/writeups.html#teams-clickfix-sideload-rclone)
- [CastleRat Reads Its C2 from a Steam Profile](https://ghostsh-labs.github.io/Blog/writeups.html#castle-rat-delivery-chain)
- [ClickFix to CLR RAT Delivery Chain](https://ghostsh-labs.github.io/Blog/writeups.html#clickfix-clr-rat)
- [Ditto DLL Side-Loading and Domain Compromise](https://ghostsh-labs.github.io/Blog/writeups.html#ditto-delivery-chain)
<!-- writeups:end -->

Incident writeups, IOCs and detections, plus a command toolkit and a DFIR artifact reference.

## Writeups

Source files live in [`writeups/`](writeups/). After editing a post:

```bash
python build_writeups.py
git add .
git commit -m "Add writeup"
git push
```

## Knowledge (hidden)

The Knowledge page exists but isn't linked from the nav or home page until it has a note.
To show it again, re-add the link to the `nav-links` block on each page and a card on `index.html`.
Source files live in [`knowledge/`](knowledge/). After adding or editing a note:

```bash
python build_knowledge.py
git add .
git commit -m "Add knowledge note"
git push
```

## Build

| Script | Output |
|--------|--------|
| `build_data.py` | `js/data.js` (toolkit commands) |
| `build_writeups.py` | `js/writeups-data.js` (writeups page) |
| `build_knowledge.py` | `js/knowledge-data.js` (knowledge page) |