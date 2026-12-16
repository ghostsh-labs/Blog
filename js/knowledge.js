(function () {
    'use strict';

    const { escapeHtml, formatDate } = window.GhostCommon;
    let activeCategory = '';
    let activeTag = '';

    function renderTags(tags) {
        return tags.map(tag => `<span class="writeup-tag">#${escapeHtml(tag)}</span>`).join('');
    }

    function renderRow(entry) {
        const body = document.createElement('template');
        body.innerHTML = entry.content;
        const searchable = [entry.title, entry.category, entry.summary, ...entry.tags, body.content.textContent].join(' ').toLowerCase();
        return `
            <a href="knowledge.html#${escapeHtml(entry.id)}" class="writeup-row" data-search="${escapeHtml(searchable)}">
                <div class="writeup-card-header">
                    <span class="writeup-category">${escapeHtml(entry.category)}</span>${entry.sample ? '<small>Sample draft</small>' : ''}
                    <div class="writeup-meta">
                        <span><i class="far fa-calendar-alt"></i> ${formatDate(entry.date)}</span>
                    </div>
                </div>
                <h3>${escapeHtml(entry.title)}</h3>
                <p class="writeup-summary">${escapeHtml(entry.summary)}</p>
                <div class="writeup-tags">${renderTags(entry.tags)}</div>
            </a>`;
    }

    function renderList() {
        const grid = document.getElementById('knowledge-grid');
        const data = window.GHOST_KNOWLEDGE;

        const pins = document.querySelector('.pinned-notes ul');
        pins.innerHTML = data.filter(note => note.pinned).map(note =>
            `<li><a href="knowledge.html#${escapeHtml(note.id)}">${escapeHtml(note.title)}</a></li>`
        ).join('');

        grid.innerHTML = `<div class="writeup-list">${data.map(renderRow).join('')}</div>`;
        applyFilters();
    }

    function renderDetail(id) {
        const entry = window.GHOST_KNOWLEDGE.find((w) => w.id === id);
        const listView = document.getElementById('knowledge-list-view');
        const detailView = document.getElementById('knowledge-detail-view');

        if (!entry) {
            showList();
            return;
        }

        document.querySelector('.search-container').style.display = 'none';
        listView.style.display = 'none';
        detailView.style.display = 'block';
        detailView.innerHTML = `
            <a href="knowledge.html" class="back-link" id="back-to-list">
                <i class="fas fa-arrow-left"></i> Back to notes
            </a>
            <article class="writeup-article">
                <div class="writeup-card-header">
                    <span class="writeup-category">${escapeHtml(entry.category)}</span>${entry.sample ? '<small>Sample draft</small>' : ''}
                    <div class="writeup-meta">
                        <span><i class="far fa-calendar-alt"></i> ${formatDate(entry.date)}</span>
                    </div>
                </div>
                <h1>${escapeHtml(entry.title)}</h1>
                <div class="writeup-tags">${renderTags(entry.tags)}</div>
                <div class="writeup-body">${entry.content}</div>
            </article>`;

        document.getElementById('back-to-list').addEventListener('click', (e) => {
            e.preventDefault();
            history.pushState('', '', 'knowledge.html');
            showList();
        });

        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function showList() {
        document.querySelector(".search-container").style.display = '';
        document.getElementById('knowledge-list-view').style.display = '';
        document.getElementById('knowledge-detail-view').style.display = 'none';
    }

    function renderFilters(id, options, select) {
        const group = document.getElementById(id);
        group.hidden = !options.length;
        for (const [value, label] of options) {
            const button = document.createElement('button');
            button.className = 'filter-tag';
            button.textContent = label;
            button.classList.toggle('active', !value);
            button.setAttribute('aria-pressed', String(!value));
            button.addEventListener('click', () => {
                select(value);
                for (const other of group.children) {
                    other.classList.toggle('active', other === button);
                    other.setAttribute('aria-pressed', String(other === button));
                }
                applyFilters();
            });
            group.appendChild(button);
        }
    }

    function setupFilters() {
        const notes = window.GHOST_KNOWLEDGE;
        const categories = ['', ...window.FIELD_CATEGORIES].map(category => {
            const count = notes.filter(note => !category || note.category === category).length;
            return [category, `${category || 'All'} (${count})`];
        });
        renderFilters('category-filters', categories, value => { activeCategory = value; });

        const tags = [...new Set(notes.flatMap(note => note.tags))].sort();
        if (tags.length) {
            renderFilters('tag-filters', [['', 'All tags'], ...tags.map(tag => [tag, '#' + tag])],
                value => { activeTag = value; });
        }
    }

    function applyFilters() {
        const query = document.getElementById('search-input').value.toLowerCase().trim();
        const pins = document.querySelector('.pinned-notes');
        pins.hidden = Boolean(query || activeCategory || activeTag || !pins.querySelector('li'));
        let visible = 0;
        document.querySelectorAll('#knowledge-grid .writeup-row').forEach((card, index) => {
            const note = window.GHOST_KNOWLEDGE[index];
            const show = (!activeCategory || note.category === activeCategory)
                && (!activeTag || note.tags.includes(activeTag))
                && card.dataset.search.includes(query);
            card.classList.toggle('hidden', !show);
            if (show) visible++;
        });

        const status = document.getElementById('no-knowledge');
        status.classList.toggle('no-results', !visible);
        status.textContent = visible ? '' : query || activeTag
            ? 'No notes match these filters.'
            : activeCategory ? `No notes in ${activeCategory} yet.` : 'No field notes yet.';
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
        renderList();
        handleRoute();

        document.getElementById('search-input').addEventListener('input', applyFilters);

        window.addEventListener('hashchange', handleRoute);
    });
})();
