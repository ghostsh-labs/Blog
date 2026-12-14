(function () {
    'use strict';

    let offsecData = [];
    let dfirData = [];
    let kqlData = [];
    let cheatsheetsData = [];
    let commandTemplates = {};
    let activeTab = 'offsec';
    let searchQuery = '';

    function sortCategories(data) {
        return [...data].sort((a, b) => {
            const orderA = a.order ?? 999;
            const orderB = b.order ?? 999;
            if (orderA !== orderB) return orderA - orderB;
            return a.title.localeCompare(b.title);
        });
    }

    const iconMap = {
        nmap: 'fa-network-wired',
        nuclei: 'fa-radiation',
        'web-recon': 'fa-spider',
        'full-scans': 'fa-layer-group',
        gobuster: 'fa-folder-open',
        subdomain: 'fa-sitemap',
        urls: 'fa-link',
        sensitive: 'fa-eye',
        xss: 'fa-code',
        lfi: 'fa-file-code',
        cors: 'fa-globe',
        ffuf: 'fa-bolt',
        wordpress: 'fa-wordpress',
        parameters: 'fa-cogs',
        javascript: 'fa-js',
        shodan: 'fa-search',
        device: 'fa-desktop',
        identity: 'fa-user-shield',
        email: 'fa-envelope',
        hunting: 'fa-crosshairs',
        kape: 'fa-box-archive',
        velociraptor: 'fa-feather',
        'live-triage': 'fa-bolt',
        eztools: 'fa-wrench',
        'evtx-triage': 'fa-magnifying-glass-chart',
        'plaso-tsk': 'fa-clock-rotate-left',
        winpmem: 'fa-memory',
        volatility: 'fa-microchip',
        memprocfs: 'fa-folder-tree',
        dd: 'fa-hard-drive',
        'linux-net': 'fa-network-wired',
    };

    const toolsRef = [
        { name: 'KAPE', desc: 'Targeted Windows artifact collection and modular parsing', url: 'https://www.kroll.com/en/services/cyber-risk/incident-response-litigation-support/kroll-artifact-parser-extractor-kape' },
        { name: 'Velociraptor', desc: 'Endpoint visibility, VQL hunting, and offline triage collection', url: 'https://github.com/Velocidex/velociraptor' },
        { name: 'EZTools', desc: 'Eric Zimmerman parsers - EvtxECmd, PECmd, MFTECmd, RECmd, Timeline Explorer', url: 'https://ericzimmerman.github.io/' },
        { name: 'Chainsaw', desc: 'Fast EVTX threat hunting with Sigma and built-in detection rules', url: 'https://github.com/WithSecureLabs/chainsaw' },
        { name: 'Hayabusa', desc: 'Sigma-based Windows event log fast forensics timeline generator', url: 'https://github.com/Yamato-Security/hayabusa' },
        { name: 'Volatility 3', desc: 'Memory forensics framework for Windows, Linux, and macOS', url: 'https://github.com/volatilityfoundation/volatility3' },
        { name: 'MemProcFS', desc: 'Mount memory dumps as a virtual filesystem with FindEvil & timelines', url: 'https://github.com/ufrisk/MemProcFS' },
        { name: 'WinPmem', desc: 'Windows physical memory acquisition', url: 'https://github.com/Velocidex/WinPmem' },
        { name: 'AVML', desc: 'Microsoft portable Linux volatile memory acquisition tool', url: 'https://github.com/microsoft/avml' },
        { name: 'Plaso (log2timeline)', desc: 'Super timeline creation and filtering across disk images & artifacts', url: 'https://github.com/log2timeline/plaso' },
        { name: 'The Sleuth Kit', desc: 'Disk image partition inspection, file carving, and MACB timelines', url: 'https://github.com/sleuthkit/sleuthkit' },
        { name: 'Sysinternals Suite', desc: 'Autoruns, ProcMon, Process Explorer, Sigcheck, TCPView, ProcDump', url: 'https://learn.microsoft.com/en-us/sysinternals/' },
        { name: 'Hindsight', desc: 'Chromium/Chrome/Edge browser forensics parser', url: 'https://github.com/obsidianforensics/hindsight' },
        { name: 'UAC', desc: 'Unix-like Artifacts Collector for Linux/macOS live triage', url: 'https://github.com/tclahr/uac' },
        { name: 'CyberChef', desc: 'Browser-based decoding, deobfuscation, hashing, and data carving', url: 'https://gchq.github.io/CyberChef/' },
        { name: 'Wireshark / tshark', desc: 'Packet capture analysis and CLI traffic extraction', url: 'https://www.wireshark.org/' },
        { name: 'CAPA & FLOSS', desc: 'Mandiant capability detection and obfuscated string extraction', url: 'https://github.com/mandiant/capa' },
        { name: 'YARA', desc: 'Pattern matching rules for hunting malware across disk and memory', url: 'https://github.com/VirusTotal/yara' },
        { name: 'SANS DFIR Posters', desc: 'Free quick-reference posters for Windows, Hunt Evil, Memory & Linux', url: 'https://www.sans.org/posters/' },
        { name: 'Kusto / KQL', desc: 'Microsoft Sentinel & Defender query language', url: 'https://learn.microsoft.com/en-us/kusto/query/' },
        { name: 'Nuclei', desc: 'Template-based vulnerability scanner', url: 'https://github.com/projectdiscovery/nuclei' },
        { name: 'Nmap', desc: 'Network discovery and security auditing', url: 'https://nmap.org/' },
    ];

    async function loadData() {
        if (window.GHOST_DATA) {
            offsecData = window.GHOST_DATA.offsec;
            dfirData = window.GHOST_DATA.dfir;
            kqlData = window.GHOST_DATA.kql || [];
            cheatsheetsData = window.GHOST_DATA.cheatsheets || [];
            return;
        }
        const [offsecRes, dfirRes, kqlRes, csRes] = await Promise.all([
            fetch('js/offsec-commands.json'),
            fetch('js/dfir-commands.json'),
            fetch('js/kql-commands.json'),
            fetch('js/dfir-cheatsheets.json'),
        ]);
        offsecData = await offsecRes.json();
        dfirData = await dfirRes.json();
        kqlData = await kqlRes.json();
        cheatsheetsData = await csRes.json();
    }

    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    function renderCommandCard(cmd, section) {
        const id = `${section}-${cmd.id}`;
        commandTemplates[id] = cmd.command;
        const isKql = section.startsWith('kql');
        const boxClass = isKql ? 'terminal-box kql-box' : 'terminal-box';
        const promptClass = isKql ? 'prompt kql-prompt' : 'prompt';
        return `
            <div class="tool-card" data-search="${escapeHtml((cmd.title + ' ' + cmd.description + ' ' + cmd.command).toLowerCase())}">
                <div class="tool-header">
                    <h3>${escapeHtml(cmd.title)}</h3>
                    <button class="copy-btn" data-copy="${id}" aria-label="Copy command">
                        <i class="fas fa-copy"></i>
                    </button>
                </div>
                <div class="tool-description">${escapeHtml(cmd.description)}</div>
                <div class="${boxClass}">
                    <span class="${promptClass}" aria-hidden="true"></span>
                    <span class="command" id="${id}">${escapeHtml(cmd.command)}</span>
                </div>
            </div>`;
    }

    function renderSection(category, section) {
        const icon = category.icon || iconMap[category.id] || 'fa-terminal';
        const cards = category.commands.map((c) => renderCommandCard(c, section)).join('');
        const sectionId = `${section}-${category.id}`;
        const isOpen = category.defaultOpen ? 'open' : '';
        const expanded = category.defaultOpen ? 'true' : 'false';

        return `
            <section class="tool-section ${isOpen}" id="${sectionId}" data-section="${sectionId}">
                <button class="tool-section-toggle" aria-expanded="${expanded}" aria-controls="${sectionId}-body">
                    <span class="tool-section-chevron" aria-hidden="true"><i class="fas fa-chevron-right"></i></span>
                    <span class="tool-section-icon"><i class="fas ${icon}"></i></span>
                    <span class="tool-section-title">${escapeHtml(category.title)}</span>
                    <span class="tool-section-count">${category.commands.length}</span>
                </button>
                <div class="tool-section-body" id="${sectionId}-body">
                    <div class="tools-container">
                        ${cards}
                    </div>
                </div>
            </section>`;
    }

    function renderCheatsheetSection(sheet) {
        const icon = sheet.icon || 'fa-book-open';
        const sectionId = `cheatsheets-${sheet.id}`;
        const isOpen = sheet.defaultOpen ? 'open' : '';
        const expanded = sheet.defaultOpen ? 'true' : 'false';
        const headers = sheet.columns.map((col) => `<th>${escapeHtml(col)}</th>`).join('');
        const rows = sheet.rows
            .map((row) => {
                const searchVal = (sheet.title + ' ' + row.join(' ')).toLowerCase();
                const cells = row
                    .map((cell, idx) =>
                        idx === 0
                            ? `<td class="cs-key">${escapeHtml(cell)}</td>`
                            : `<td>${escapeHtml(cell)}</td>`
                    )
                    .join('');
                return `<tr class="cs-row" data-search="${escapeHtml(searchVal)}">${cells}</tr>`;
            })
            .join('');

        return `
            <section class="tool-section cheatsheet-section ${isOpen}" id="${sectionId}" data-section="${sectionId}">
                <button class="tool-section-toggle" aria-expanded="${expanded}" aria-controls="${sectionId}-body">
                    <span class="tool-section-chevron" aria-hidden="true"><i class="fas fa-chevron-right"></i></span>
                    <span class="tool-section-icon"><i class="fas ${icon}"></i></span>
                    <span class="tool-section-title">${escapeHtml(sheet.title)}</span>
                    <span class="tool-section-count">${sheet.rows.length}</span>
                </button>
                <div class="tool-section-body" id="${sectionId}-body">
                    ${sheet.summary ? `<p class="cheatsheet-summary">${escapeHtml(sheet.summary)}</p>` : ''}
                    <div class="cheatsheet-table-wrap">
                        <table class="cheatsheet-table">
                            <thead><tr>${headers}</tr></thead>
                            <tbody>${rows}</tbody>
                        </table>
                    </div>
                </div>
            </section>`;
    }

    function renderPanels() {
        document.getElementById('offsec-panel').innerHTML = sortCategories(offsecData)
            .map((c) => renderSection(c, 'offsec'))
            .join('');
        document.getElementById('dfir-panel').innerHTML = sortCategories(dfirData)
            .map((c) => renderSection(c, 'dfir'))
            .join('');
        document.getElementById('kql-panel').innerHTML = sortCategories(kqlData)
            .map((c) => renderSection(c, 'kql'))
            .join('');
        document.getElementById('cheatsheets-panel').innerHTML = sortCategories(cheatsheetsData)
            .map((s) => renderCheatsheetSection(s))
            .join('');

        renderSectionNav();
        renderToolsRef();
        bindCopyButtons();
        bindSectionToggles();
        applySearch();
    }

    function bindSectionToggles() {
        document.querySelectorAll('.tool-section-toggle').forEach((btn) => {
            btn.addEventListener('click', () => {
                const section = btn.closest('.tool-section');
                const isOpen = section.classList.toggle('open');
                btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
            });
        });
    }

    function getActiveData() {
        if (activeTab === 'offsec') return sortCategories(offsecData);
        if (activeTab === 'dfir') return sortCategories(dfirData);
        if (activeTab === 'kql') return sortCategories(kqlData);
        if (activeTab === 'cheatsheets') return sortCategories(cheatsheetsData);
        return [];
    }

    function renderSectionNav() {
        const nav = document.getElementById('section-nav');
        const data = getActiveData();
        nav.innerHTML = data
            .map(
                (c) =>
                    `<a href="#${activeTab}-${c.id}" class="section-pill" data-section-target="${activeTab}-${c.id}">${escapeHtml(c.title)}</a>`
            )
            .join('');

        nav.querySelectorAll('.section-pill').forEach((pill) => {
            pill.addEventListener('click', (e) => {
                e.preventDefault();
                const target = document.getElementById(pill.dataset.sectionTarget);
                if (!target) return;
                target.classList.add('open');
                target.querySelector('.tool-section-toggle')?.setAttribute('aria-expanded', 'true');
                target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            });
        });
    }

    function renderToolsRef() {
        const grid = document.getElementById('tools-ref-grid');
        grid.innerHTML = toolsRef
            .map(
                (t) => `
            <div class="tool-ref-card" data-search="${escapeHtml((t.name + ' ' + t.desc).toLowerCase())}">
                <h3>${escapeHtml(t.name)}</h3>
                <p>${escapeHtml(t.desc)}</p>
                <a href="${t.url}" target="_blank" rel="noopener noreferrer">
                    <i class="fas fa-external-link-alt"></i> View
                </a>
            </div>`
            )
            .join('');
    }

    function bindCopyButtons() {
        document.querySelectorAll('.copy-btn[data-copy]').forEach((btn) => {
            btn.addEventListener('click', () => copyCommand(btn.dataset.copy, btn));
        });
    }

    function fixCommandSpacing(text) {
        return text
            .replace(/\s{2,}/g, ' ')
            .replace(/([^\s\n])(cat|echo|grep|sed|awk|cut|sort|uniq|tee|xargs|curl)\s/g, '$1 $2 ')
            .replace(/([^\s\n])\|([^\s\n])/g, '$1 | $2')
            .replace(/([^\s\n])(\>|\>\>)/g, '$1 $2')
            .trim();
    }

    async function copyCommand(id, btn) {
        const el = document.getElementById(id);
        if (!el) return;
        const text = id.startsWith('kql-') ? el.textContent : fixCommandSpacing(el.textContent);
        try {
            await navigator.clipboard.writeText(text);
            if (btn) {
                btn.classList.add('copied');
                setTimeout(() => btn.classList.remove('copied'), 500);
            }
            showNotification('Copied to clipboard');
        } catch {
            showNotification('Failed to copy', true);
        }
    }

    function showNotification(message, isError = false) {
        const n = document.getElementById('notification');
        n.querySelector('span').textContent = message;
        n.classList.toggle('error', isError);
        n.classList.add('show');
        setTimeout(() => n.classList.remove('show'), 2000);
    }

    function updateDomain(domain) {
        document.querySelectorAll('#offsec-panel .command').forEach((el) => {
            const template = commandTemplates[el.id];
            if (!template) return;
            el.textContent = template.replace(/example\.com/g, domain);
        });
        showNotification(`OffSec commands updated for: ${domain}`);
    }

    function applySearch() {
        const q = searchQuery.toLowerCase().trim();
        const panel = document.getElementById(`${activeTab}-panel`);
        if (!panel) return;

        let visible = 0;

        if (activeTab === 'tools') {
            panel.querySelectorAll('.tool-ref-card').forEach((card) => {
                const match = !q || card.dataset.search.includes(q);
                card.classList.toggle('hidden', !match);
                if (match) visible++;
            });
        } else if (activeTab === 'cheatsheets') {
            panel.querySelectorAll('.cheatsheet-section').forEach((section) => {
                let sectionVisible = 0;
                section.querySelectorAll('.cs-row').forEach((row) => {
                    const match = !q || row.dataset.search.includes(q);
                    row.classList.toggle('hidden', !match);
                    if (match) {
                        visible++;
                        sectionVisible++;
                    }
                });

                if (q && sectionVisible > 0) {
                    section.classList.add('open');
                    section.querySelector('.tool-section-toggle')?.setAttribute('aria-expanded', 'true');
                }

                section.classList.toggle('section-hidden', sectionVisible === 0 && !!q);
            });
        } else {
            panel.querySelectorAll('.tool-section').forEach((section) => {
                let sectionVisible = 0;
                section.querySelectorAll('.tool-card').forEach((card) => {
                    const match = !q || card.dataset.search.includes(q);
                    card.classList.toggle('hidden', !match);
                    if (match) {
                        visible++;
                        sectionVisible++;
                    }
                });

                if (q && sectionVisible > 0) {
                    section.classList.add('open');
                    section.querySelector('.tool-section-toggle')?.setAttribute('aria-expanded', 'true');
                }

                section.classList.toggle('section-hidden', sectionVisible === 0 && !!q);
            });
        }

        let noResults = panel.querySelector('.no-results');
        if (visible === 0 && q) {
            if (!noResults) {
                noResults = document.createElement('div');
                noResults.className = 'no-results';
                noResults.innerHTML = '<i class="fas fa-search"></i> No matches found';
                panel.appendChild(noResults);
            }
        } else if (noResults) {
            noResults.remove();
        }
    }

    function switchTab(tab) {
        activeTab = tab;
        document.querySelectorAll('.tab-btn').forEach((b) => {
            b.classList.toggle('active', b.dataset.tab === tab);
        });
        document.querySelectorAll('.panel').forEach((p) => {
            p.classList.toggle('active', p.id === `${tab}-panel`);
        });
        document.getElementById('domain-form').style.display = tab === 'offsec' ? '' : 'none';
        document.getElementById('section-nav').style.display = tab === 'tools' ? 'none' : '';
        renderSectionNav();
        applySearch();
    }

    document.addEventListener('DOMContentLoaded', async () => {
        try {
            await loadData();
            renderPanels();
        } catch (err) {
            console.error(err);
            document.getElementById('offsec-panel').innerHTML =
                '<div class="no-results">Failed to load command data. Serve via a local web server or check js/data.js.</div>';
        }

        document.getElementById('domain-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const domain = document.getElementById('domain-input').value.trim();
            if (domain) updateDomain(domain);
        });

        document.getElementById('search-input').addEventListener('input', (e) => {
            searchQuery = e.target.value;
            applySearch();
        });

        document.querySelectorAll('.tab-btn').forEach((btn) => {
            btn.addEventListener('click', () => switchTab(btn.dataset.tab));
        });
    });
})();
