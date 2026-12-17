(function () {
    'use strict';

    const { escapeHtml, formatDate } = window.GhostCommon;
    let activeCategory = '';
    let activeTag = '';
    let activeFolder = '';
    const searchCache = new Map();

    const folderDescriptions = {
        'windows-dfir': 'NTFS, Registry, lateral movement, AD/Kerberos, timestamps, PowerShell/WMI, memory internals, stacking',
    };

    function getSearchText(note) {
        if (searchCache.has(note.id)) return searchCache.get(note.id);
        const tpl = document.createElement('template');
        tpl.innerHTML = note.content;
        const text = [
            note.title,
            note.file,
            note.path,
            note.folder,
            note.category,
            note.summary,
            ...(note.tags || []),
            tpl.content.textContent,
        ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
        searchCache.set(note.id, text);
        return text;
    }

    function renderPinned() {
        const bar = document.querySelector('.notes-pinned-bar');
        const wrap = document.querySelector('.notes-pinned-links');
        const pinned = (window.GHOST_KNOWLEDGE || []).filter((n) => n.pinned);
        if (!pinned.length) {
            bar.hidden = true;
            return;
        }
        wrap.innerHTML = pinned
            .map(
                (note) =>
                    `<a href="knowledge.html#${escapeHtml(note.id)}" class="notes-pin-link">${escapeHtml(note.file || note.title)}</a>`
            )
            .join('');
    }

    function renderFilters(id, options, select) {
        const group = document.getElementById(id);
        group.innerHTML = '';
        group.hidden = !options.length;
        for (const [value, label] of options) {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'notes-chip';
            button.textContent = label;
            button.classList.toggle('active', !value);
            button.setAttribute('aria-pressed', String(!value));
            button.addEventListener('click', () => {
                select(value);
                for (const other of group.children) {
                    other.classList.toggle('active', other === button);
                    other.setAttribute('aria-pressed', String(other === button));
                }
                renderBrowser();
            });
            group.appendChild(button);
        }
    }

    function setupFilters() {
        const notes = window.GHOST_KNOWLEDGE || [];
        const cats = window.FIELD_CATEGORIES || [];
        const categories = ['', ...cats]
            .map((category) => {
                const count = notes.filter((n) => !category || n.category === category).length;
                return [category, count];
            })
            .filter(([category, count]) => !category || count > 0)
            .map(([category, count]) => [category, `${category || 'All'} (${count})`]);

        renderFilters('category-filters', categories, (value) => {
            activeCategory = value;
        });

        const tags = [...new Set(notes.flatMap((n) => n.tags || []))].sort();
        if (tags.length) {
            renderFilters(
                'tag-filters',
                [['', 'all tags'], ...tags.map((tag) => [tag, '#' + tag])],
                (value) => {
                    activeTag = value;
                }
            );
        }
    }

    function renderCrumb(isFiltering, shownCount) {
        const crumb = document.getElementById('repo-crumb');
        const meta = document.getElementById('repo-meta');

        if (isFiltering) {
            crumb.innerHTML = `<button type="button" class="crumb-btn" data-folder="">field-notes</button><span class="crumb-sep">/</span><span class="crumb-current">search results</span>`;
            meta.textContent = `${shownCount} match${shownCount === 1 ? '' : 'es'}`;
        } else if (activeFolder) {
            crumb.innerHTML = `<button type="button" class="crumb-btn" data-folder="">field-notes</button><span class="crumb-sep">/</span><span class="crumb-current">${escapeHtml(activeFolder)}/</span>`;
            meta.textContent = `${shownCount} file${shownCount === 1 ? '' : 's'}`;
        } else {
            crumb.innerHTML = `<span class="crumb-current">field-notes /</span>`;
            const total = (window.GHOST_KNOWLEDGE || []).length;
            meta.textContent = `${total} file${total === 1 ? '' : 's'}`;
        }

        crumb.querySelectorAll('.crumb-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                activeFolder = btn.dataset.folder || '';
                renderBrowser();
            });
        });
    }

    function renderFileRow(note, showFolderPrefix) {
        const fileName = note.file || `${note.id}.md`;
        const prefix =
            showFolderPrefix && note.folder
                ? `<span class="repo-dir-prefix">${escapeHtml(note.folder)}/</span>`
                : '';
        return `
            <a href="knowledge.html#${escapeHtml(note.id)}" class="repo-row repo-file">
                <span class="repo-name">
                    <i class="far fa-file-lines repo-icon" aria-hidden="true"></i>
                    <span class="repo-filename">${prefix}${escapeHtml(fileName)}</span>
                </span>
                <span class="repo-summary">${escapeHtml(note.title)} — ${escapeHtml(note.summary)}</span>
                <span class="repo-cat">${escapeHtml(note.category)}</span>
                <span class="repo-date">${formatDate(note.date)}</span>
            </a>`;
    }

    function renderBrowser() {
        const notes = window.GHOST_KNOWLEDGE || [];
        const query = document.getElementById('search-input').value.toLowerCase().trim();
        const isFiltering = Boolean(query || activeCategory || activeTag);
        const grid = document.getElementById('knowledge-grid');
        const status = document.getElementById('no-knowledge');

        const pinnedBar = document.querySelector('.notes-pinned-bar');
        const hasPins = Boolean(pinnedBar.querySelector('.notes-pin-link'));
        pinnedBar.hidden = Boolean(isFiltering || activeFolder || !hasPins);

        const rows = [];
        let shownCount = 0;

        if (isFiltering) {
            const matched = notes.filter((note) => {
                return (
                    (!activeCategory || note.category === activeCategory) &&
                    (!activeTag || (note.tags || []).includes(activeTag)) &&
                    (!query || getSearchText(note).includes(query))
                );
            });
            shownCount = matched.length;
            for (const note of matched) {
                rows.push(renderFileRow(note, true));
            }
        } else if (activeFolder) {
            rows.push(`
                <button type="button" class="repo-row repo-folder repo-up" data-open-folder="">
                    <span class="repo-name">
                        <i class="fas fa-level-up-alt repo-icon" aria-hidden="true"></i>
                        <span class="repo-filename">..</span>
                    </span>
                    <span class="repo-summary">back to field-notes/</span>
                    <span class="repo-cat"></span>
                    <span class="repo-date"></span>
                </button>`);
            const inFolder = notes
                .filter((n) => (n.folder || '') === activeFolder)
                .sort((a, b) => (a.file || a.id).localeCompare(b.file || b.id));
            shownCount = inFolder.length;
            for (const note of inFolder) {
                rows.push(renderFileRow(note, false));
            }
        } else {
            const folderMap = new Map();
            const rootNotes = [];
            for (const note of notes) {
                if (note.folder) {
                    if (!folderMap.has(note.folder)) folderMap.set(note.folder, []);
                    folderMap.get(note.folder).push(note);
                } else {
                    rootNotes.push(note);
                }
            }

            const sortedFolders = [...folderMap.keys()].sort();
            for (const dir of sortedFolders) {
                const items = folderMap.get(dir);
                const desc = folderDescriptions[dir] || `${items.length} markdown notes`;
                const latest = items.map((i) => i.date).filter(Boolean).sort().reverse()[0] || '';
                rows.push(`
                    <button type="button" class="repo-row repo-folder" data-open-folder="${escapeHtml(dir)}">
                        <span class="repo-name">
                            <i class="fas fa-folder repo-icon folder-icon" aria-hidden="true"></i>
                            <span class="repo-filename">${escapeHtml(dir)}/</span>
                        </span>
                        <span class="repo-summary">${escapeHtml(desc)}</span>
                        <span class="repo-cat">${items.length} files</span>
                        <span class="repo-date">${formatDate(latest)}</span>
                    </button>`);
            }

            rootNotes.sort((a, b) => {
                if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
                return (a.file || a.id).localeCompare(b.file || b.id);
            });
            for (const note of rootNotes) {
                rows.push(renderFileRow(note, false));
            }
            shownCount = notes.length;
        }

        renderCrumb(isFiltering, shownCount);
        grid.innerHTML = rows.join('');

        grid.querySelectorAll('[data-open-folder]').forEach((btn) => {
            btn.addEventListener('click', () => {
                activeFolder = btn.dataset.openFolder || '';
                renderBrowser();
            });
        });

        status.classList.toggle('repo-empty', shownCount === 0);
        status.textContent = shownCount
            ? ''
            : isFiltering
                ? 'No notes match your filter.'
                : 'No field notes yet.';
    }

    function renderDetail(id) {
        const entry = (window.GHOST_KNOWLEDGE || []).find((w) => w.id === id);
        const listView = document.getElementById('knowledge-list-view');
        const detailView = document.getElementById('knowledge-detail-view');
        const header = document.getElementById('notes-header');

        if (!entry) {
            showList();
            return;
        }

        header.style.display = 'none';
        listView.style.display = 'none';
        detailView.style.display = 'block';

        const fileLabel = entry.file || `${entry.id}.md`;
        const folderCrumb = entry.folder
            ? `<button type="button" class="crumb-btn" data-jump-folder="${escapeHtml(entry.folder)}">${escapeHtml(entry.folder)}</button><span class="crumb-sep">/</span>`
            : '';
        const tagsHtml = (entry.tags || [])
            .map((t) => `<span class="obs-tag">#${escapeHtml(t)}</span>`)
            .join('');

        // Pull H1 from content if present so title sits cleanly above Obsidian-style properties
        const tmp = document.createElement('div');
        tmp.innerHTML = entry.content;
        const firstH1 = tmp.querySelector('h1');
        const headingText = firstH1 ? firstH1.textContent.trim() : entry.title;
        if (firstH1) firstH1.remove();

        // Wrap tables for smooth horizontal scroll on narrow screens
        tmp.querySelectorAll('table').forEach((table) => {
            const wrap = document.createElement('div');
            wrap.className = 'obs-table-wrap';
            table.parentNode.insertBefore(wrap, table);
            wrap.appendChild(table);
        });

        detailView.innerHTML = `
            <div class="repo-viewer obs-viewer">
                <div class="repo-viewer-bar">
                    <div class="repo-viewer-left">
                        <a href="knowledge.html" class="repo-back" id="back-to-list">
                            <i class="fas fa-arrow-left" aria-hidden="true"></i> back
                        </a>
                        <span class="repo-viewer-crumb">
                            <button type="button" class="crumb-btn" data-jump-folder="">field-notes</button>
                            <span class="crumb-sep">/</span>
                            ${folderCrumb}
                            <span class="crumb-current">${escapeHtml(fileLabel)}</span>
                        </span>
                    </div>
                    <div class="repo-viewer-meta">
                        <span>${escapeHtml(entry.readTime || '')}</span>
                    </div>
                </div>
                <article class="obsidian-note">
                    <h1 class="obs-title">${escapeHtml(headingText)}</h1>
                    <div class="obs-props" aria-label="Note properties">
                        <div class="obs-prop"><span class="obs-prop-k">category</span><span class="obs-prop-v">${escapeHtml(entry.category)}</span></div>
                        <div class="obs-prop"><span class="obs-prop-k">updated</span><span class="obs-prop-v">${formatDate(entry.date)}</span></div>
                        ${tagsHtml ? `<div class="obs-prop obs-prop-tags"><span class="obs-prop-k">tags</span><span class="obs-prop-v">${tagsHtml}</span></div>` : ''}
                    </div>
                    <div class="obs-body">${tmp.innerHTML}</div>
                </article>
            </div>`;

        // Add subtle copy button to each code block
        detailView.querySelectorAll('.obs-body pre').forEach((pre) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'obs-copy-btn';
            btn.textContent = 'copy';
            btn.addEventListener('click', async () => {
                const code = pre.querySelector('code')?.textContent || pre.textContent;
                try {
                    await navigator.clipboard.writeText(code.trim());
                    btn.textContent = 'copied';
                    btn.classList.add('copied');
                    setTimeout(() => {
                        btn.textContent = 'copy';
                        btn.classList.remove('copied');
                    }, 1200);
                } catch {
                    btn.textContent = 'failed';
                }
            });
            pre.appendChild(btn);
        });

        document.getElementById('back-to-list').addEventListener('click', (e) => {
            e.preventDefault();
            history.pushState('', '', 'knowledge.html');
            showList();
        });

        detailView.querySelectorAll('[data-jump-folder]').forEach((btn) => {
            btn.addEventListener('click', () => {
                activeFolder = btn.dataset.jumpFolder || '';
                history.pushState('', '', 'knowledge.html');
                showList();
                renderBrowser();
            });
        });

        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function showList() {
        document.getElementById('notes-header').style.display = '';
        document.getElementById('knowledge-list-view').style.display = '';
        document.getElementById('knowledge-detail-view').style.display = 'none';
    }

    function handleRoute() {
        const hash = location.hash.replace('#', '');
        if (hash) {
            renderDetail(hash);
        } else {
            showList();
        }
    }

    document.addEventListener('DOMContentLoaded', () => {
        setupFilters();
        renderPinned();
        renderBrowser();
        handleRoute();

        document.getElementById('search-input').addEventListener('input', renderBrowser);
        window.addEventListener('hashchange', handleRoute);
    });
})();
