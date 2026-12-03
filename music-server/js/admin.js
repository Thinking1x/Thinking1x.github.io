// ==========================================
// ADMIN.JS — Admin area: overview, R2 storage, lyrics editor,
// users, tracks and maintenance tools.  Route: #/admin/<section>/<id>
// ==========================================

const Admin = (() => {
    const { esc, enc, num, plural, img } = UI;

    const SECTIONS = [
        ['overview', 'Overview', 'fa-gauge-high'],
        ['storage', 'Storage', 'fa-hard-drive'],
        ['lyrics', 'Lyrics', 'fa-microphone-lines'],
        ['import', 'Add songs', 'fa-square-plus'],
        ['users', 'Users', 'fa-users'],
        ['tracks', 'Tracks', 'fa-compact-disc'],
        ['tools', 'Tools', 'fa-screwdriver-wrench']
    ];

    // ---------- shared helpers ----------
    function bytes(n) {
        if (!n) return '0 B';
        const units = [['TB', 1e12], ['GB', 1e9], ['MB', 1e6], ['KB', 1e3]];
        for (const [u, v] of units) if (n >= v) return `${(n / v).toFixed(n / v >= 100 ? 0 : n / v >= 10 ? 1 : 2)} ${u}`;
        return `${n} B`;
    }

    // Status always pairs colour with an icon and a word
    function status(pct) {
        if (pct >= 100) return { cls: 'critical', icon: 'fa-circle-exclamation', label: 'Over free tier' };
        if (pct >= 90) return { cls: 'critical', icon: 'fa-circle-exclamation', label: 'Almost full' };
        if (pct >= 70) return { cls: 'warning', icon: 'fa-triangle-exclamation', label: 'Getting full' };
        return { cls: 'good', icon: 'fa-circle-check', label: 'Healthy' };
    }

    function meter(value, max, label, text) {
        const pct = max ? Math.min(100, (value / max) * 100) : 0;
        return `<div class="meter" role="meter" aria-label="${esc(label)}" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${value}" aria-valuetext="${esc(text)}">
                    <div class="meter-fill" style="width:${pct}%"></div>
                </div>`;
    }

    /** Scrolls only `box` (not the whole page) so `el` sits in its middle. */
    function scrollWithin(box, el, { onlyIfHidden = false, smooth = true } = {}) {
        if (!box || !el) return;
        const b = box.getBoundingClientRect();
        const r = el.getBoundingClientRect();
        if (onlyIfHidden && r.top >= b.top && r.bottom <= b.bottom) return;
        box.scrollBy({ top: r.top - b.top - (box.clientHeight - r.height) / 2, behavior: smooth ? 'smooth' : 'auto' });
    }

    function lyricStatus(t) {
        if (!t.lrc || !t.lrc.trim()) return 'none';
        return Lyrics.parse(t.lrc).synced ? 'synced' : 'plain';
    }

    // ==========================================
    // ENTRY
    // ==========================================
    function view(el, section = 'overview', id = null) {
        App.setPageColor([80, 24, 30]);
        if (!Store.isAdmin()) {
            el.innerHTML = `<div class="page">${UI.empty('fa-shield-halved', 'Admins only', 'You don’t have access to this page.')}</div>`;
            return;
        }
        if (!SECTIONS.some(s => s[0] === section)) section = 'overview';

        el.innerHTML = `
            <div class="page">
                <div class="page-pad admin-page">
                    <header class="page-head"><h1><i class="fas fa-shield-halved"></i> Admin</h1></header>
                    <nav class="chips admin-nav" aria-label="Admin sections">
                        ${SECTIONS.map(([k, l, ic]) => `<a class="chip${k === section ? ' active' : ''}" href="#/admin/${k}"${k === section ? ' aria-current="page"' : ''}><i class="fas ${ic}"></i>${l}</a>`).join('')}
                    </nav>
                    <div id="adminBody" class="admin-body admin-${section}"></div>
                </div>
            </div>`;
        const root = el.firstElementChild;
        const body = root.querySelector('#adminBody');
        root.addEventListener('click', e => onClick(e, body));

        switch (section) {
            case 'overview': overview(body); break;
            case 'storage': storage(body); break;
            case 'lyrics': return lyrics(body, id);
            case 'import': return importer(body);
            case 'users': users(body); break;
            case 'tracks': tracks(body); break;
            default: tools(body);
        }
    }

    async function onClick(e, body) {
        const grant = e.target.closest('[data-grant]');
        if (grant) {
            grant.disabled = true;
            try {
                await Store.setUploadAccess(grant.dataset.grant, Date.now() + (+grant.dataset.hours) * 3600 * 1000);
                UI.toast('Upload access granted');
                users(body);
            } catch (err) { UI.toast(err.message, { error: true }); grant.disabled = false; }
            return;
        }
        const revoke = e.target.closest('[data-revoke]');
        if (revoke) {
            revoke.disabled = true;
            try {
                await Store.setUploadAccess(revoke.dataset.revoke, null);
                UI.toast('Upload access revoked');
                users(body);
            } catch (err) { UI.toast(err.message, { error: true }); revoke.disabled = false; }
            return;
        }
        const edit = e.target.closest('[data-edit-track]');
        if (edit) { editTrack(edit.dataset.editTrack); return; }
        const del = e.target.closest('[data-del-track]');
        if (del) { App.deleteTrack(del.dataset.delTrack); return; }
        if (e.target.closest('[data-patch]')) { runPatcher(body); return; }
        const pick = e.target.closest('[data-imp-artist]');
        if (pick) {
            imp.term = pick.dataset.impArtist;
            if (pick.dataset.genre) imp.genre = pick.dataset.genre;
            const t = body.querySelector('#impTerm'); if (t) t.value = imp.term;
            const g = body.querySelector('#impGenre'); if (g) g.value = imp.genre;
            body.querySelectorAll('[data-imp-artist]').forEach(c => c.classList.toggle('active', c === pick));
            runSearch();
            return;
        }
        const aud = e.target.closest('[data-imp-play]');
        if (aud) { toggleAudition(aud.dataset.impPlay); return; }
        const source = e.target.closest('[data-imp-source]');
        if (source) { chooseSource(source.dataset.impSource); return; }
        if (e.target.closest('[data-imp-add]')) { runImport(); return; }
        if (e.target.closest('[data-storage-refresh]')) runStorageCheck();
    }

    // ==========================================
    // OVERVIEW
    // ==========================================
    function overview(body) {
        const list = Store.tracks();
        const plays = list.reduce((s, t) => s + t.plays, 0);
        const counts = { synced: 0, plain: 0, none: 0 };
        list.forEach(t => counts[lyricStatus(t)]++);
        const withLyrics = counts.synced + counts.plain;
        const report = Store.cachedStorageReport();
        const quota = CONFIG.r2.quotaGB * 1e9;

        body.innerHTML = `
            <div class="stat-row">
                <div class="stat"><strong>${num(list.length)}</strong><span>Songs</span></div>
                <div class="stat"><strong>${num(Store.artists().length)}</strong><span>Artists</span></div>
                <div class="stat"><strong>${num(Store.playlists().length)}</strong><span>Playlists</span></div>
                <div class="stat"><strong>${num(plays)}</strong><span>Total plays</span></div>
            </div>
            <div class="admin-cards">
                <a class="admin-card" href="#/admin/storage">
                    <header><span><i class="fas fa-hard-drive"></i> R2 storage</span><i class="fas fa-chevron-right"></i></header>
                    ${report ? `
                        <div class="card-figure"><strong>${bytes(report.bytes)}</strong><span class="muted">of ${CONFIG.r2.quotaGB} GB</span></div>
                        ${meter(report.bytes, quota, 'R2 storage used', `${bytes(report.bytes)} of ${CONFIG.r2.quotaGB} GB`)}
                        <p class="muted small">${statusPill(status(report.bytes / quota * 100))} · checked ${esc(UI.ago(new Date(report.at).toISOString()))}</p>`
                        : '<p class="muted">Not checked yet. Open to measure how much space your songs use.</p>'}
                </a>
                <a class="admin-card" href="#/admin/lyrics">
                    <header><span><i class="fas fa-microphone-lines"></i> Lyrics coverage</span><i class="fas fa-chevron-right"></i></header>
                    <div class="card-figure"><strong>${num(withLyrics)}</strong><span class="muted">of ${plural(list.length, 'song')} have lyrics</span></div>
                    ${meter(withLyrics, list.length, 'Songs with lyrics', `${withLyrics} of ${list.length}`)}
                    <p class="muted small">${num(counts.synced)} synced · ${num(counts.plain)} plain · ${num(counts.none)} missing</p>
                </a>
            </div>`;
    }

    const statusPill = st => `<span class="status-pill ${st.cls}"><i class="fas ${st.icon}"></i> ${st.label}</span>`;

    // ==========================================
    // STORAGE
    // ==========================================
    const check = { running: false, done: 0, total: 0 };
    const storageBody = () => document.querySelector('#adminBody.admin-storage');

    function storage(body) {
        const report = Store.cachedStorageReport();
        body.innerHTML = `
            <div class="section-row">
                <div>
                    <h2 class="section-title">R2 storage</h2>
                    <p class="muted small">${report
                        ? `Checked ${esc(UI.ago(new Date(report.at).toISOString()))} · ${report.source === 'worker' ? 'exact bucket total from your Worker' : 'estimated from the songs in your library'}`
                        : 'Not checked yet'}</p>
                </div>
                <button class="btn btn-light btn-sm" data-storage-refresh ${check.running ? 'disabled' : ''}>
                    ${check.running ? '<i class="fas fa-circle-notch fa-spin"></i> Checking…' : `<i class="fas fa-rotate"></i> ${report ? 'Check again' : 'Check now'}`}
                </button>
            </div>
            ${check.running ? `
                <div class="scan-progress">
                    <div class="meter"><div class="meter-fill" id="scanFill" style="width:${check.total ? check.done / check.total * 100 : 0}%"></div></div>
                    <p class="muted small" id="scanText">Measuring song files… ${check.done} of ${check.total}</p>
                </div>` : ''}
            ${report ? storageReportHTML(report) : (check.running ? '' : UI.empty('fa-hard-drive', 'See how much space you’ve used',
                'Measures every song file in R2. Only file headers are read, so it’s quick and uses almost no data.'))}`;
        if (!report && !check.running) runStorageCheck();
    }

    async function runStorageCheck() {
        if (check.running) return;
        Object.assign(check, { running: true, done: 0, total: Store.tracks().length });
        const b = storageBody();
        if (b) storage(b);
        try {
            const r = await Store.storageReport((done, total) => {
                check.done = done; check.total = total;
                const fill = document.getElementById('scanFill');
                const text = document.getElementById('scanText');
                if (fill) fill.style.width = `${(done / total) * 100}%`;
                if (text) text.textContent = `Measuring song files… ${done} of ${total}`;
            });
            UI.toast(`Storage checked: ${bytes(r.bytes)} used`, { icon: 'fa-hard-drive' });
        } catch (e) {
            UI.toast(`Storage check failed: ${e.message}`, { error: true });
        }
        check.running = false;
        const after = storageBody();
        if (after) storage(after);
    }

    function storageReportHTML(r) {
        const quota = CONFIG.r2.quotaGB * 1e9;
        const pct = (r.bytes / quota) * 100;
        const st = status(pct);
        const left = Math.max(0, quota - r.bytes);
        const avg = r.trackedFiles ? r.trackedBytes / r.trackedFiles : 0;
        const fit = avg ? Math.floor(left / avg) : null;
        const orphan = r.source === 'worker' ? Math.max(0, r.bytes - r.trackedBytes) : 0;
        const types = Object.entries(r.byType || {}).sort((a, b) => b[1].bytes - a[1].bytes);
        const maxType = types.length ? types[0][1].bytes : 1;
        const largest = (r.largest || []).map(x => ({ t: Store.track(x.id), bytes: x.bytes })).filter(x => x.t);
        const maxFile = largest.length ? largest[0].bytes : 1;
        const unreachable = (r.unreachable || []).map(id => Store.track(id)).filter(Boolean);
        const allFailed = r.trackedFiles === 0 && unreachable.length > 0;

        return `
            <section class="storage-hero">
                <div class="storage-figure">
                    <strong class="hero-number">${bytes(r.bytes)}</strong>
                    <span class="muted">used of your ${CONFIG.r2.quotaGB} GB free tier</span>
                    ${statusPill(st)}
                </div>
                ${meter(r.bytes, quota, 'R2 storage used', `${bytes(r.bytes)} of ${CONFIG.r2.quotaGB} GB`)}
                <div class="meter-scale">
                    <span>${pct.toFixed(1)}% used</span>
                    <span>${pct > 100 ? `${bytes(r.bytes - quota)} over · billed at Cloudflare’s R2 rate` : `${bytes(left)} left`}</span>
                </div>
            </section>

            <div class="stat-row">
                <div class="stat"><strong>${num(r.objects || 0)}</strong><span>${r.source === 'worker' ? 'Files in bucket' : 'Song files measured'}</span></div>
                <div class="stat"><strong>${avg ? bytes(avg) : '—'}</strong><span>Average song</span></div>
                <div class="stat"><strong>${bytes(left)}</strong><span>Space left</span></div>
                <div class="stat"><strong>${fit !== null ? '≈ ' + num(fit) : '—'}</strong><span>More songs that fit</span></div>
            </div>

            ${allFailed ? callout('critical', 'fa-circle-exclamation', 'Couldn’t read any file sizes',
                'Your R2 bucket’s CORS policy probably blocks size checks. In Cloudflare → R2 → your bucket → Settings → CORS policy, allow the methods GET and HEAD from this site, and expose the headers Content-Length and Content-Range.') : ''}

            <div class="storage-grid">
                <section class="admin-panel">
                    <h3>Space by file type</h3>
                    ${types.length ? `<div class="rank-bars">${types.map(([ext, v]) => `
                        <div class="rank-row" title="${esc(ext.toUpperCase())}: ${bytes(v.bytes)} in ${plural(v.count, 'file')}">
                            <span class="rank-name">${esc(ext.toUpperCase())}</span>
                            <span class="rank-track"><span class="rank-fill" style="width:${(v.bytes / maxType) * 100}%"></span></span>
                            <span class="rank-val">${bytes(v.bytes)}<small> · ${num(v.count)}</small></span>
                        </div>`).join('')}</div>` : '<p class="muted">No files measured.</p>'}
                </section>
                <section class="admin-panel">
                    <h3>Largest songs</h3>
                    ${largest.length ? `<div class="size-list">${largest.map(({ t, bytes: b }) => `
                        <a class="size-row" href="#/track/${enc(t.id)}" title="${esc(t.name)} · ${bytes(b)}">
                            ${img(t.cover, 'size-art')}
                            <span class="size-text"><strong>${esc(t.name)}</strong><small>${esc(t.artist)}</small>
                                <span class="size-bar"><span style="width:${(b / maxFile) * 100}%"></span></span></span>
                            <span class="size-val">${bytes(b)}</span>
                        </a>`).join('')}</div>` : '<p class="muted">No files measured.</p>'}
                </section>
            </div>

            ${orphan > 1e6 ? callout('warning', 'fa-triangle-exclamation', `${bytes(orphan)} in R2 isn’t used by any song`,
                'Deleting a song removes it from the database but leaves its audio file in R2. Remove leftover files in Cloudflare → R2 → your bucket to free this space.') : ''}

            ${unreachable.length && !allFailed ? `
                <section class="admin-panel">
                    <h3>${statusPill({ cls: 'critical', icon: 'fa-link-slash', label: `${plural(unreachable.length, 'song')} won’t load` })}</h3>
                    <p class="muted small">These songs’ audio files couldn’t be reached, so they can’t play. Fix the file or delete the song.</p>
                    <div class="admin-table">${unreachable.map(t => `
                        <div class="at-row">
                            <span class="at-user">${img(t.cover)}<span><strong>${esc(t.name)}</strong><small class="muted">${esc(t.artist)}</small></span></span>
                            <span class="muted small" title="${esc(t.file)}">${esc(t.file.replace(/^https?:\/\//, '').slice(0, 48))}…</span>
                            <span></span>
                            <span class="at-actions">
                                <button class="icon-btn" data-edit-track="${esc(t.id)}" title="Edit" aria-label="Edit ${esc(t.name)}"><i class="fas fa-pen"></i></button>
                                <button class="icon-btn danger" data-del-track="${esc(t.id)}" title="Delete" aria-label="Delete ${esc(t.name)}"><i class="fas fa-trash-can"></i></button>
                            </span>
                        </div>`).join('')}</div>
                </section>` : ''}

            ${r.source !== 'worker' ? callout('info', 'fa-circle-info', 'These numbers are an estimate',
                `They only count songs in your library. Files left behind by deleted songs aren’t included. For the exact bucket total, add the stats route from <code>cloudflare/r2-stats.js</code> to your upload Worker.${r.workerError ? ` <span class="muted">(Worker: ${esc(r.workerError)})</span>` : ''}`, true) : ''}`;
    }

    function callout(kind, icon, title, text, html = false) {
        return `<div class="callout ${kind}"><i class="fas ${icon}"></i><div><strong>${esc(title)}</strong><p>${html ? text : esc(text)}</p></div></div>`;
    }

    // ==========================================
    // LYRICS EDITOR
    // ==========================================
    const TAG = /\[(\d{1,2}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g;
    const ed = { id: null, text: '', saved: '', tab: 'edit', lines: [], syncIdx: 0, query: '', filter: 'all', results: null, searching: false };
    const draftKey = id => `w41it:lyrDraft:${id}`;

    function toLines(text) {
        const out = [];
        String(text || '').split(/\r?\n/).forEach(raw => {
            const tags = [...raw.matchAll(TAG)];
            if (!tags.length && /^\s*\[[a-z]+:.*\]\s*$/i.test(raw)) return; // [ar:…] metadata
            const words = raw.replace(TAG, '').trim();
            if (!words && !tags.length) return;
            const m = tags[0];
            out.push({ time: m ? +m[1] * 60 + +m[2] + (m[3] ? +m[3].padEnd(3, '0') / 1000 : 0) : null, text: words || '♪' });
        });
        return out;
    }

    function stamp(t) {
        const cs = Math.max(0, Math.round(t * 100));
        return `${String(Math.floor(cs / 6000)).padStart(2, '0')}:${((cs % 6000) / 100).toFixed(2).padStart(5, '0')}`;
    }

    const fromLines = lines => lines.map(l => (l.time != null ? `[${stamp(l.time)}]` : '') + l.text).join('\n');
    const dirty = () => ed.text !== ed.saved;
    const isThisPlaying = () => { const c = Player.current(); return !!c && c.id === ed.id; };

    function loadSong(id) {
        const t = Store.track(id);
        if (!t) { ed.id = null; return; }
        if (ed.id === id && dirty()) return; // keep in-progress edits across re-renders
        ed.id = id;
        ed.saved = t.lrc || '';
        const draft = localStorage.getItem(draftKey(id));
        ed.text = draft !== null ? draft : ed.saved;
        ed.results = null;
        ed.lines = toLines(ed.text);
        ed.syncIdx = firstUnstamped();
        if (draft !== null && draft !== ed.saved) setTimeout(() => UI.toast('Restored your unsaved draft', { icon: 'fa-clock-rotate-left' }), 300);
    }

    function firstUnstamped() {
        const i = ed.lines.findIndex(l => l.time == null);
        return i === -1 ? ed.lines.length : i;
    }

    let draftTimer = null;
    function changed() {
        clearTimeout(draftTimer);
        const id = ed.id, text = ed.text, isDirty = dirty();
        draftTimer = setTimeout(() => {
            if (isDirty) localStorage.setItem(draftKey(id), text);
            else localStorage.removeItem(draftKey(id));
        }, 400);
        const flag = document.getElementById('lyrDirty');
        if (flag) flag.classList.toggle('hidden', !isDirty);
        const info = document.getElementById('lyrInfo');
        if (info) info.textContent = infoText();
    }

    function infoText() {
        const lines = toLines(ed.text);
        const timed = lines.filter(l => l.time != null).length;
        return `${plural(lines.length, 'line')} · ${num(timed)} timed · ${num(ed.text.length)} characters`;
    }

    function listItems() {
        const q = ed.query.trim().toLowerCase();
        return Store.tracks()
            .filter(t => !q || `${t.name} ${t.artist}`.toLowerCase().includes(q))
            .map(t => ({ t, st: lyricStatus(t), draft: localStorage.getItem(draftKey(t.id)) !== null }))
            .filter(x => ed.filter === 'all' || (ed.filter === 'missing' ? x.st === 'none' : x.st === ed.filter))
            .sort((a, b) => a.t.name.localeCompare(b.t.name));
    }

    const BADGE = { synced: ['Synced', 'fa-clock'], plain: ['Plain', 'fa-align-left'], none: ['Missing', 'fa-minus'] };

    function renderList(box) {
        const items = listItems();
        box.innerHTML = items.length ? items.map(({ t, st, draft }) => `
            <a class="lyr-item${t.id === ed.id ? ' active' : ''}" href="#/admin/lyrics/${enc(t.id)}">
                ${img(t.cover, 'lyr-item-art')}
                <span class="lyr-item-text"><strong>${esc(t.name)}</strong><small>${esc(t.artist)}</small></span>
                ${draft ? '<span class="badge draft" title="Unsaved draft"><i class="fas fa-pen"></i></span>' : ''}
                <span class="badge ${st}"><i class="fas ${BADGE[st][1]}"></i>${BADGE[st][0]}</span>
            </a>`).join('') : '<p class="muted lyr-none">No songs match.</p>';
    }

    function lyrics(body, id) {
        if (id) loadSong(id); else ed.id = null;
        const t = ed.id ? Store.track(ed.id) : null;
        const counts = { all: 0, missing: 0, plain: 0, synced: 0 };
        Store.tracks().forEach(x => { counts.all++; const s = lyricStatus(x); counts[s === 'none' ? 'missing' : s]++; });

        body.innerHTML = `
            <div class="lyr-layout${t ? ' has-song' : ''}">
                <aside class="lyr-list">
                    <label class="searchbox"><i class="fas fa-magnifying-glass"></i><input id="lyrSearch" type="search" placeholder="Find a song" value="${esc(ed.query)}" autocomplete="off"></label>
                    <div class="chips chips-sm">${[['all', 'All'], ['missing', 'Missing'], ['plain', 'Plain'], ['synced', 'Synced']].map(([k, l]) =>
                        `<button class="chip${ed.filter === k ? ' active' : ''}" data-lyr-filter="${k}">${l} <span class="chip-count">${num(counts[k])}</span></button>`).join('')}</div>
                    <div class="lyr-items" id="lyrItems"></div>
                </aside>
                <section class="lyr-editor">${t ? editorHTML(t) : UI.empty('fa-microphone-lines', 'Choose a song', 'Pick a song to add or edit its lyrics. Synced lyrics highlight line by line while the song plays.')}</section>
            </div>`;

        const listBox = body.querySelector('#lyrItems');
        renderList(listBox);
        scrollWithin(listBox, listBox.querySelector('.lyr-item.active'), { onlyIfHidden: true, smooth: false });

        body.querySelector('#lyrSearch').addEventListener('input', e => { ed.query = e.target.value; renderList(listBox); });
        body.addEventListener('click', e => onLyricsClick(e, body, listBox));
        body.addEventListener('input', e => {
            if (e.target.id !== 'lyrText') return;
            ed.text = e.target.value;
            changed();
        });
        body.addEventListener('change', async e => {
            if (e.target.id !== 'lyrFile' || !e.target.files[0]) return;
            ed.text = await e.target.files[0].text();
            changed();
            renderPane(body);
            UI.toast('Lyrics file imported', { icon: 'fa-file-import' });
        });

        // Space / Enter stamps a line and Backspace undoes, while on the Sync tab.
        // Captured on window so it runs before the global play/pause shortcut.
        const onKey = e => {
            if (ed.tab !== 'sync' || !ed.id || UI.isModalOpen()) return;
            const tag = (e.target.tagName || '').toLowerCase();
            if (['input', 'textarea', 'select'].includes(tag)) return;
            if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); e.stopPropagation(); tap(body); }
            else if (e.code === 'Backspace') { e.preventDefault(); e.stopPropagation(); undo(body); }
        };
        window.addEventListener('keydown', onKey, true);

        // Live clock + highlighting for the Sync and Preview tabs
        let raf = null, lastActive = -2;
        let parsedFor = null, parsedLines = [];
        const previewLines = () => {
            if (parsedFor !== ed.text) { parsedFor = ed.text; parsedLines = Lyrics.parse(ed.text).lines; }
            return parsedLines;
        };
        const frame = () => {
            raf = requestAnimationFrame(frame);
            if (!ed.id || ed.tab === 'edit') return;
            const playing = isThisPlaying();
            const time = playing ? Player.time() : 0;
            const clock = document.getElementById('syncTime');
            if (clock) clock.textContent = playing ? stamp(time) : '--:--.--';
            const rows = body.querySelectorAll(ed.tab === 'sync' ? '.sync-line' : '.lyr-preview .lyric');
            let idx = -1;
            if (playing) {
                const lines = ed.tab === 'sync' ? ed.lines : previewLines();
                lines.forEach((l, i) => { if (l.time != null && l.time <= time + 0.05) idx = i; });
            }
            // Skip unless the line changed or the rows were re-rendered (tab switch)
            if (idx === lastActive && (idx < 0 || (rows[idx] && rows[idx].classList.contains('playing')))) return;
            lastActive = idx;
            rows.forEach((r, i) => r.classList.toggle('playing', i === idx));
            if (ed.tab === 'preview' && rows[idx]) scrollWithin(body.querySelector('.lyr-preview'), rows[idx]);
        };
        frame();

        return () => {
            window.removeEventListener('keydown', onKey, true);
            cancelAnimationFrame(raf);
        };
    }

    function editorHTML(t) {
        return `
            <a class="link-btn lyr-back" href="#/admin/lyrics"><i class="fas fa-chevron-left"></i> All songs</a>
            <header class="lyr-head">
                ${img(t.cover, 'lyr-cover')}
                <div class="lyr-titles"><strong>${esc(t.name)}</strong><span class="muted">${esc(t.artist)}</span></div>
                <span class="badge draft${dirty() ? '' : ' hidden'}" id="lyrDirty"><i class="fas fa-pen"></i>Unsaved</span>
                <button class="play-xl lyr-play" data-lyr="play" data-cid="lyrics-edit:${esc(t.id)}" aria-label="Play ${esc(t.name)}">${UI.playIcons()}</button>
            </header>
            <nav class="lyr-tabs" role="tablist">
                ${[['edit', 'Edit', 'fa-pen'], ['sync', 'Sync', 'fa-hand-pointer'], ['preview', 'Preview', 'fa-eye']].map(([k, l, ic]) =>
                    `<button role="tab" aria-selected="${ed.tab === k}" class="${ed.tab === k ? 'active' : ''}" data-lyr-tab="${k}"><i class="fas ${ic}"></i>${l}</button>`).join('')}
            </nav>
            <div class="lyr-pane" id="lyrPane">${paneHTML()}</div>
            <footer class="lyr-foot">
                <span class="muted small" id="lyrInfo">${infoText()}</span>
                <span class="spacer"></span>
                <button class="btn btn-ghost btn-sm" data-lyr="revert">Revert</button>
                <button class="btn btn-primary btn-sm" data-lyr="save"><i class="fas fa-check"></i> Save lyrics</button>
            </footer>`;
    }

    function paneHTML() {
        if (ed.tab === 'sync') return syncHTML();
        if (ed.tab === 'preview') {
            const p = Lyrics.parse(ed.text);
            if (!p.lines.length) return UI.empty('fa-eye', 'Nothing to preview', 'Add lyrics in the Edit tab first.');
            return `${p.synced ? '' : '<p class="muted small">These lyrics have no timestamps, so they won’t highlight. Use the Sync tab to time them.</p>'}
                <div class="lyrics lyr-preview${p.synced ? ' synced' : ''}"><div class="lyrics-lines${p.synced ? ' synced' : ''}">${p.lines.map(l =>
                    `<p class="lyric"${p.synced ? ` data-t="${l.time}"` : ''}>${esc(l.text)}</p>`).join('')}</div></div>
                <p class="muted small">Press play above to watch the lines light up. Click a line to jump there.</p>`;
        }
        return `
            <div class="lyr-tools">
                <button class="pill-btn" data-lyr="lrclib"><i class="fas fa-magnifying-glass"></i><span>Find on LRCLIB</span></button>
                <label class="pill-btn"><i class="fas fa-file-import"></i><span>Import .lrc</span><input type="file" id="lyrFile" accept=".lrc,.txt" hidden></label>
                <button class="pill-btn" data-lyr="strip"><i class="fas fa-eraser"></i><span>Remove timestamps</span></button>
                <button class="pill-btn" data-lyr="clear"><i class="fas fa-trash-can"></i><span>Clear</span></button>
            </div>
            <div id="lyrResults">${resultsHTML()}</div>
            <textarea id="lyrText" class="lyr-text" spellcheck="false" placeholder="Paste lyrics here: plain text, one line per lyric line, or LRC such as&#10;[00:12.50] First line&#10;[00:17.20] Second line">${esc(ed.text)}</textarea>
            <p class="muted small">Tip: paste plain lyrics, then use <strong>Sync</strong> to tap along with the song and add the timings.</p>`;
    }

    function resultsHTML() {
        if (ed.searching) return '<p class="muted small"><i class="fas fa-circle-notch fa-spin"></i> Searching LRCLIB…</p>';
        if (!ed.results) return '';
        if (!ed.results.length) return '<p class="muted small lyr-results-empty">No matches on LRCLIB. Try pasting lyrics instead.</p>';
        const dur = isThisPlaying() ? Player.duration() : null;
        return `<div class="lyr-results">${ed.results.map((r, i) => {
            const close = dur && r.duration && Math.abs(dur - r.duration) <= 3;
            return `
            <div class="lyr-result">
                <div class="lyr-result-text">
                    <strong>${esc(r.track)}</strong>
                    <span class="muted small">${esc(r.artist)}${r.album ? ` · ${esc(r.album)}` : ''}${r.duration ? ` · ${UI.time(r.duration)}` : ''}${close ? ' · <span class="ok"><i class="fas fa-check"></i> length matches</span>' : ''}</span>
                </div>
                ${r.synced ? `<button class="btn btn-light btn-sm" data-lyr-use="${i}" data-kind="synced">Use synced</button>` : ''}
                ${r.plain ? `<button class="btn btn-ghost btn-sm" data-lyr-use="${i}" data-kind="plain">Use plain</button>` : ''}
            </div>`;
        }).join('')}</div>`;
    }

    function syncHTML() {
        if (!ed.lines.length) return UI.empty('fa-hand-pointer', 'Nothing to sync yet', 'Paste the lyrics in the Edit tab first, one line per lyric line.');
        const doneAll = ed.syncIdx >= ed.lines.length;
        return `
            <div class="sync-bar">
                <div class="sync-clock"><strong id="syncTime">--:--.--</strong><span class="muted small">${doneAll ? 'Every line has a time' : `Next: line ${ed.syncIdx + 1} of ${ed.lines.length}`}</span></div>
                <button class="btn btn-primary sync-tap" data-lyr="tap" ${doneAll ? 'disabled' : ''}><i class="fas fa-hand-pointer"></i> Tap <kbd>Space</kbd></button>
                <button class="icon-btn icon-lg" data-lyr="undo" title="Undo last tap (Backspace)" aria-label="Undo last tap"><i class="fas fa-rotate-left"></i></button>
                <div class="sync-nudge" title="Shift every timestamp">
                    <button class="pill-btn" data-lyr="nudge" data-d="-0.2">−0.2s</button>
                    <button class="pill-btn" data-lyr="nudge" data-d="0.2">+0.2s</button>
                </div>
                <button class="link-btn" data-lyr="restart">Start over</button>
            </div>
            <p class="muted small sync-help">
                <span class="hint-keys">Press play, then tap <kbd>Space</kbd> the moment each highlighted line starts. <kbd>Backspace</kbd> undoes.</span>
                <span class="hint-touch">Press play, then press Tap the moment each highlighted line starts. <i class="fas fa-rotate-left"></i> undoes.</span>
                Click a line to re-time from there.</p>
            <ol class="sync-lines">${ed.lines.map((l, i) => `
                <li class="sync-line${i === ed.syncIdx ? ' next' : ''}${l.time != null ? ' done' : ''}" data-i="${i}">
                    <span class="sync-stamp">${l.time != null ? stamp(l.time) : '--:--.--'}</span>
                    <span class="sync-text">${esc(l.text)}</span>
                </li>`).join('')}</ol>`;
    }

    function renderPane(body) {
        const pane = body.querySelector('#lyrPane');
        if (!pane) return;
        pane.innerHTML = paneHTML();
        body.querySelectorAll('[data-lyr-tab]').forEach(b => {
            const on = b.dataset.lyrTab === ed.tab;
            b.classList.toggle('active', on);
            b.setAttribute('aria-selected', on);
        });
        const info = body.querySelector('#lyrInfo');
        if (info) info.textContent = infoText();
        App.syncPlayingUI();
    }

    function playSong() {
        const t = Store.track(ed.id);
        if (!t) return;
        if (isThisPlaying()) { if (!Player.isPlaying()) Player.play(); return; }
        Player.playContext([t.id], t.id, { type: 'lyrics-edit', id: t.id, label: 'Lyrics editor', href: `#/admin/lyrics/${enc(t.id)}` });
    }

    function tap(body) {
        if (ed.syncIdx >= ed.lines.length) return;
        if (!isThisPlaying() || !Player.isPlaying()) {
            playSong();
            UI.toast('Song started. Tap when the highlighted line begins.', { icon: 'fa-play' });
            return;
        }
        ed.lines[ed.syncIdx].time = Player.time();
        ed.syncIdx = ed.syncIdx + 1;
        ed.text = fromLines(ed.lines);
        changed();
        updateSyncRows(body);
    }

    function undo(body) {
        if (ed.syncIdx === 0) return;
        ed.syncIdx--;
        ed.lines[ed.syncIdx].time = null;
        ed.text = fromLines(ed.lines);
        changed();
        const prev = ed.lines[ed.syncIdx - 1];
        if (isThisPlaying()) Player.seek(prev && prev.time != null ? Math.max(0, prev.time - 1) : 0);
        updateSyncRows(body);
    }

    function updateSyncRows(body) {
        const rows = body.querySelectorAll('.sync-line');
        rows.forEach((r, i) => {
            const l = ed.lines[i];
            r.classList.toggle('next', i === ed.syncIdx);
            r.classList.toggle('done', l.time != null);
            r.querySelector('.sync-stamp').textContent = l.time != null ? stamp(l.time) : '--:--.--';
        });
        scrollWithin(body.querySelector('.sync-lines'), rows[ed.syncIdx]);
        const doneAll = ed.syncIdx >= ed.lines.length;
        const tapBtn = body.querySelector('[data-lyr="tap"]');
        if (tapBtn) tapBtn.disabled = doneAll;
        const hint = body.querySelector('.sync-clock .muted');
        if (hint) hint.textContent = doneAll ? 'Every line has a time' : `Next: line ${ed.syncIdx + 1} of ${ed.lines.length}`;
        if (doneAll) UI.toast('All lines timed. Check them in Preview, then save.', { icon: 'fa-check' });
    }

    async function onLyricsClick(e, body, listBox) {
        const filter = e.target.closest('[data-lyr-filter]');
        if (filter) {
            ed.filter = filter.dataset.lyrFilter;
            body.querySelectorAll('[data-lyr-filter]').forEach(c => c.classList.toggle('active', c === filter));
            renderList(listBox);
            return;
        }
        const tab = e.target.closest('[data-lyr-tab]');
        if (tab) {
            ed.tab = tab.dataset.lyrTab;
            if (ed.tab === 'sync') { ed.lines = toLines(ed.text); ed.syncIdx = firstUnstamped(); }
            renderPane(body);
            return;
        }
        const use = e.target.closest('[data-lyr-use]');
        if (use) {
            const r = ed.results[+use.dataset.lyrUse];
            ed.text = use.dataset.kind === 'synced' ? r.synced : r.plain;
            ed.results = null;
            changed();
            renderPane(body);
            UI.toast(use.dataset.kind === 'synced' ? 'Synced lyrics added. Check them in Preview.' : 'Lyrics added. Use Sync to time them.', { icon: 'fa-microphone-lines' });
            return;
        }
        const line = e.target.closest('.sync-line');
        if (line) {
            ed.syncIdx = +line.dataset.i;
            const prev = ed.lines[ed.syncIdx - 1];
            if (isThisPlaying()) Player.seek(prev && prev.time != null ? Math.max(0, prev.time - 0.5) : Math.max(0, (ed.lines[ed.syncIdx].time || 1) - 1));
            updateSyncRows(body);
            return;
        }
        const lyric = e.target.closest('.lyr-preview .lyric[data-t]');
        if (lyric) { if (!isThisPlaying()) playSong(); else Player.seek(+lyric.dataset.t); return; }

        const btn = e.target.closest('[data-lyr]');
        if (!btn) return;
        const t = Store.track(ed.id);
        switch (btn.dataset.lyr) {
            case 'play':
                if (isThisPlaying()) Player.toggle(); else playSong();
                break;
            case 'tap': tap(body); break;
            case 'undo': undo(body); break;
            case 'nudge': {
                const d = +btn.dataset.d;
                ed.lines.forEach(l => { if (l.time != null) l.time = Math.max(0, l.time + d); });
                ed.text = fromLines(ed.lines);
                changed();
                updateSyncRows(body);
                break;
            }
            case 'restart':
                ed.lines.forEach(l => { l.time = null; });
                ed.syncIdx = 0;
                ed.text = fromLines(ed.lines);
                changed();
                renderPane(body);
                if (isThisPlaying()) Player.seek(0);
                break;
            case 'lrclib':
                ed.searching = true;
                body.querySelector('#lyrResults').innerHTML = resultsHTML();
                try { ed.results = await Store.searchLyrics(t.name, t.artist); }
                catch (err) { ed.results = []; UI.toast(`LRCLIB: ${err.message}`, { error: true }); }
                ed.searching = false;
                if (body.querySelector('#lyrResults')) body.querySelector('#lyrResults').innerHTML = resultsHTML();
                break;
            case 'strip':
                ed.text = toLines(ed.text).map(l => l.text).join('\n');
                changed();
                renderPane(body);
                break;
            case 'clear':
                if (!ed.text || await UI.confirm({ title: 'Clear lyrics?', message: 'This empties the editor. Nothing is saved until you press Save.', confirmLabel: 'Clear', danger: true })) {
                    ed.text = '';
                    changed();
                    renderPane(body);
                }
                break;
            case 'revert':
                ed.text = ed.saved;
                ed.lines = toLines(ed.text);
                ed.syncIdx = firstUnstamped();
                changed();
                renderPane(body);
                break;
            case 'save': {
                btn.disabled = true;
                const text = ed.text.trim();
                try {
                    ed.text = text;
                    ed.saved = text;               // set first: saving re-renders the page
                    localStorage.removeItem(draftKey(ed.id));
                    await Store.saveLyrics(ed.id, text);
                    UI.toast(text ? 'Lyrics saved' : 'Lyrics removed', { icon: 'fa-check' });
                } catch (err) {
                    ed.saved = (Store.track(ed.id) || {}).lrc || '';
                    localStorage.setItem(draftKey(ed.id), text);
                    UI.toast(`Couldn’t save: ${err.message}`, { error: true, ms: 5000 });
                    btn.disabled = false;
                    changed();
                }
                break;
            }
        }
    }

    // ==========================================
    // USERS / TRACKS / TOOLS
    // ==========================================
    async function users(body) {
        body.innerHTML = '<p class="muted"><i class="fas fa-circle-notch fa-spin"></i> Loading users…</p>';
        try {
            const list = await Store.listUsers();
            const now = Date.now();
            body.innerHTML = `
                <div class="admin-table">
                    <div class="at-head"><span>User</span><span>Role</span><span>Upload access</span><span></span></div>
                    ${list.map(u => {
                        const active = u.role === 'admin' || (u.uploadAccessUntil && u.uploadAccessUntil > now);
                        const left = u.uploadAccessUntil > now ? Math.ceil((u.uploadAccessUntil - now) / 3600000) : 0;
                        return `
                        <div class="at-row">
                            <span class="at-user"><img src="https://ui-avatars.com/api/?name=${enc(u.username)}&background=ff5500&color=fff&bold=true" alt="">${esc(u.username)}</span>
                            <span><span class="pill${u.role === 'admin' ? ' pill-accent' : ''}">${esc(u.role || 'user')}</span></span>
                            <span>${u.role === 'admin' ? '<span class="ok">Always</span>' : active ? `<span class="ok"><i class="fas fa-circle-check"></i> ${left}h left</span>` : '<span class="muted"><i class="fas fa-lock"></i> Locked</span>'}</span>
                            <span class="at-actions">${u.role === 'admin' ? '' : `
                                <button class="btn btn-light btn-sm" data-grant="${esc(u.$id)}" data-hours="12">+12h</button>
                                <button class="btn btn-ghost btn-sm" data-grant="${esc(u.$id)}" data-hours="168">+7d</button>
                                ${active ? `<button class="btn btn-danger btn-sm" data-revoke="${esc(u.$id)}">Revoke</button>` : ''}`}
                            </span>
                        </div>`;
                    }).join('')}
                </div>`;
        } catch (e) {
            body.innerHTML = `<p class="err">Couldn’t load users: ${esc(e.message)}</p>`;
        }
    }

    function tracks(body) {
        const list = [...Store.tracks()].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
        body.innerHTML = `
            <label class="searchbox"><i class="fas fa-magnifying-glass"></i><input id="adminTrackFilter" type="search" placeholder="Filter tracks"></label>
            <div class="admin-table" id="adminTracks">
                <div class="at-head"><span>Track</span><span>Genre</span><span>Plays</span><span></span></div>
                ${list.map(t => `
                    <div class="at-row" data-search="${esc((t.name + ' ' + t.artist + ' ' + t.genre).toLowerCase())}">
                        <span class="at-user">${img(t.cover)}<span><strong>${esc(t.name)}</strong><small class="muted">${esc(t.artist)} · ${t.preview ? 'Apple preview' : t.file ? 'Stored audio' : 'No audio'}</small></span></span>
                        <span>${esc(t.genre)}</span>
                        <span>${num(t.plays)}</span>
                        <span class="at-actions">
                            <a class="icon-btn" href="#/admin/lyrics/${enc(t.id)}" title="Edit lyrics" aria-label="Edit lyrics for ${esc(t.name)}"><i class="fas fa-microphone-lines"></i></a>
                            <button class="icon-btn" data-edit-track="${esc(t.id)}" title="Edit details" aria-label="Edit ${esc(t.name)}"><i class="fas fa-pen"></i></button>
                            <button class="icon-btn danger" data-del-track="${esc(t.id)}" title="Delete" aria-label="Delete ${esc(t.name)}"><i class="fas fa-trash-can"></i></button>
                        </span>
                    </div>`).join('')}
            </div>`;
        body.querySelector('#adminTrackFilter').addEventListener('input', e => {
            const q = e.target.value.toLowerCase().trim();
            body.querySelectorAll('.at-row[data-search]').forEach(r => { r.hidden = q && !r.dataset.search.includes(q); });
        });
    }

    // ==========================================
    // ADD SONGS (Apple catalogue → Appwrite)
    // ==========================================
    // Lives outside the DOM so a re-render (e.g. after tracks change) keeps it.
    const imp = { term: '', country: 'us', genre: '', results: [], selected: new Set(), sources: new Map(), report: '', loading: false, searched: false, adding: false, progress: '', error: '' };
    const audition = { audio: null, key: null };

    function stopAudition() {
        const a = audition.audio;
        audition.audio = null; // cleared first so the error handler ignores the unload below
        if (a) { a.pause(); a.removeAttribute('src'); a.load(); }
        audition.key = null;
        document.querySelectorAll('.imp-row.auditioning').forEach(r => r.classList.remove('auditioning'));
    }

    function libraryIndex() {
        const index = new Map();
        Store.tracks().forEach(t => { const key = Store.songKey(t.name, t.artist); if (!index.has(key) || (t.file && !t.preview)) index.set(key, t.id); });
        return index;
    }

    function canImport(r, have = libraryIndex()) {
        const t = Store.track(have.get(r.key));
        return !t || !t.file || t.preview;
    }
    function assignSource(key, source) {
        imp.sources.set(key, source);
        imp.selected.add(key);
    }
    function chooseSource(key) {
        if (imp.adding) return;
        const r = imp.results.find(t => t.key === key);
        if (!r || !canImport(r)) return;
        const current = imp.sources.get(key);
        UI.modal({ title: `Audio source — ${r.name}`, dismissable: false,
            body: `<p class="muted">Supply audio you are authorized to host. Apple is used for metadata only.</p>
                <label class="field"><span>Local audio file (up to 50 MB)</span><input id="impOneFile" type="file" accept="audio/*,.mp3,.flac,.m4a,.wav,.ogg,.opus,.aac"></label>
                <label class="field"><span>Or direct HTTPS audio URL (CORS required)</span><input id="impOneUrl" type="url" placeholder="https://…" value="${typeof current === 'string' ? esc(current) : ''}"></label>
                <p class="muted small">${current instanceof File ? `Current file: ${esc(current.name)}` : ''}</p>`,
            actions: [{ label: 'Cancel' }, { label: 'Clear source', onClick: api => { imp.sources.delete(key); imp.selected.delete(key); api.close(); renderResults(); } },
                { label: 'Use source', primary: true, onClick: api => {
                    const file = api.el.querySelector('#impOneFile').files[0];
                    const url = api.el.querySelector('#impOneUrl').value.trim();
                    if (!file && !url && !(current instanceof File)) { UI.toast('Choose a file or enter a direct audio URL.', { error: true }); return; }
                    if (!file && url) { try { if (new URL(url).protocol !== 'https:') throw new Error(); } catch { UI.toast('Enter a valid HTTPS URL.', { error: true }); return; } }
                    assignSource(key, file || url || current); api.close(); renderResults();
                } }]
        });
    }
    function matchFiles(files) {
        const normalize = s => String(s).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
        const have = libraryIndex();
        const unmatched = []; let matched = 0;
        for (const f of files) {
            const filename = normalize(f.name.replace(/\.[^.]+$/, '').replace(/^\d{1,3}[ ._-]+/, ''));
            const matches = imp.results.filter(r => {
                const title = normalize(r.name), artist = normalize(r.artist);
                return canImport(r, have) && [title, artist + title, title + artist].includes(filename);
            });
            if (matches.length === 1 && !imp.sources.has(matches[0].key)) { assignSource(matches[0].key, f); matched++; }
            else unmatched.push(f.name);
        }
        imp.report = `${matched} file(s) matched. Review assignments before importing.` + (unmatched.length ? ` Unmatched or already assigned: ${unmatched.join(', ')}. Use Set audio on the correct song.` : '');
        renderResults();
    }

    function importer(body) {
        const countries = [['us', 'United States'], ['gb', 'United Kingdom'], ['jp', 'Japan'], ['vn', 'Vietnam']];
        body.innerHTML = `
            <div class="callout info imp-note"><i class="fas fa-circle-info"></i><div>
                <strong>Import full songs to R2</strong><p>Search Apple for title, artist, genre and artwork. Assign your authorized full audio files or direct HTTPS URLs, then import. Existing preview tracks are upgraded in place. Apple previews are for audition only.</p>
            </div></div>
            <form class="imp-form" id="impForm">
                <label class="searchbox"><i class="fas fa-magnifying-glass"></i><input id="impTerm" type="search" placeholder="Song or artist name" value="${esc(imp.term)}" autocomplete="off" aria-label="Song or artist"></label>
                <label class="field imp-select"><span>Store</span><select id="impCountry">${countries.map(([v,l]) => `<option value="${v}"${v === imp.country ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
                <label class="field imp-select"><span>Save under genre</span><select id="impGenre"><option value="">Apple’s genre</option>${CONFIG.quickGenres.map(g => `<option${g === imp.genre ? ' selected' : ''}>${esc(g)}</option>`).join('')}</select></label>
                <button class="btn btn-primary" type="submit">Search</button>
            </form>
            <div class="chips imp-quick" role="group" aria-label="Quick picks">${(CONFIG.importArtists || []).map(a => `<button type="button" class="chip${a.name.toLowerCase() === imp.term.toLowerCase() ? ' active' : ''}" data-imp-artist="${esc(a.name)}" data-genre="${esc(a.genre || '')}">${esc(a.name)}</button>`).join('')}</div>
            <div id="impResults" aria-live="polite"></div>`;
        const term = body.querySelector('#impTerm');
        term.addEventListener('input', () => { imp.term = term.value; });
        body.querySelector('#impCountry').addEventListener('change', e => { imp.country = e.target.value; if (imp.term.trim()) runSearch(); });
        body.querySelector('#impGenre').addEventListener('change', e => { imp.genre = e.target.value; renderResults(); });
        body.querySelector('#impForm').addEventListener('submit', e => { e.preventDefault(); runSearch(); });
        body.addEventListener('change', e => {
            if (imp.adding) return;
            if (e.target.id === 'impBulk') { matchFiles([...e.target.files]); return; }
            const box = e.target.closest('[data-imp-key]');
            if (box) { box.checked ? imp.selected.add(box.dataset.impKey) : imp.selected.delete(box.dataset.impKey); syncImportBar(); return; }
            if (e.target.id === 'impAll') {
                const have = libraryIndex();
                imp.results.forEach(r => { if (canImport(r, have) && imp.sources.has(r.key)) e.target.checked ? imp.selected.add(r.key) : imp.selected.delete(r.key); });
                renderResults();
            }
        });
        renderResults();
        return stopAudition;
    }
    function renderResults() {
        const box = document.getElementById('impResults');
        if (!box) return;
        const body = box.closest('.admin-body');
        body?.querySelectorAll('#impForm input, #impForm select, #impForm button, [data-imp-artist]').forEach(el => { el.disabled = imp.adding; });
        if (imp.loading) { box.innerHTML = `<p class="muted imp-status"><i class="fas fa-spinner fa-spin"></i> Searching Apple Music…</p>`; return; }
        if (imp.error) { box.innerHTML = `<p class="err imp-status">${esc(imp.error)}</p>`; return; }
        if (!imp.results.length) { box.innerHTML = `<p class="muted imp-status">${imp.searched ? 'No matching songs found.' : 'Search for a song or artist above.'}</p>`; return; }
        const have = libraryIndex();
        const ready = imp.results.filter(r => canImport(r, have) && imp.sources.has(r.key));
        box.innerHTML = `
            <div class="imp-bar"><label class="btn btn-light btn-sm"><i class="fas fa-folder-open"></i> Match local files <input id="impBulk" type="file" multiple accept="audio/*,.mp3,.flac,.m4a,.wav,.ogg,.opus,.aac" hidden ${imp.adding ? 'disabled' : ''}></label>
                <label class="imp-check"><input type="checkbox" id="impAll"${ready.length && ready.every(r => imp.selected.has(r.key)) ? ' checked' : ''}${!ready.length || imp.adding ? ' disabled' : ''}> Select ready (${ready.length})</label>
                <span class="spacer"></span><button class="btn btn-primary" data-imp-add></button></div>
            <p class="muted small">${esc(imp.report || 'Match files named Title.mp3 or Artist - Title.mp3, or use Set audio for each track.')}</p>
            <div class="imp-list">${imp.results.map(r => {
                const id = have.get(r.key), t = Store.track(id), eligible = canImport(r, have), source = imp.sources.get(r.key);
                const label = source instanceof File ? `${source.name} · ${bytes(source.size)}` : source ? 'Direct URL assigned' : '';
                return `<div class="imp-row${!eligible ? ' in-lib' : ''}${audition.key === r.key ? ' auditioning' : ''}" data-row="${esc(r.key)}">
                    <label class="imp-check"><input type="checkbox" data-imp-key="${esc(r.key)}"${eligible && source && imp.selected.has(r.key) ? ' checked' : ''}${!eligible || !source || imp.adding ? ' disabled' : ''}><span class="sr-only">Select ${esc(r.name)}</span></label>
                    <button class="imp-art" type="button" data-imp-play="${esc(r.key)}" ${!r.preview || imp.adding ? 'disabled' : ''} aria-label="Audition preview of ${esc(r.name)}"><img src="${esc(r.thumb)}" alt="" loading="lazy"><span class="imp-art-icon"><i class="fas fa-play"></i><i class="fas fa-pause"></i></span></button>
                    <span class="imp-text"><strong>${esc(r.name)}</strong><small class="muted">${esc(r.artist)}${r.album ? ` · ${esc(r.album)}` : ''}</small><small class="muted" title="${esc(label)}">${esc(label)}</small></span>
                    <span class="imp-genre muted">${esc(imp.genre || r.genre)}</span><span class="imp-year muted">${esc(r.year)}</span><span class="imp-dur muted" title="Expected full duration">${UI.time(r.duration)}</span>
                    <span class="imp-state">${eligible ? `<button type="button" class="btn btn-light btn-sm" data-imp-source="${esc(r.key)}" ${imp.adding ? 'disabled' : ''}>${source ? 'Change audio' : t ? 'Upgrade' : 'Set audio'}</button>` : `<a class="badge synced" href="#/track/${enc(id)}">Stored audio</a>`}</span></div>`;
            }).join('')}</div>`;
        syncImportBar();
    }
    function syncImportBar() {
        const btn = document.querySelector('[data-imp-add]');
        if (!btn) return;
        const have = libraryIndex();
        const ready = imp.results.filter(r => canImport(r, have) && imp.sources.has(r.key));
        const n = ready.filter(r => imp.selected.has(r.key)).length;
        btn.disabled = imp.adding || !n;
        btn.textContent = imp.adding ? imp.progress : `Import ${plural(n, 'full song')} to R2`;
        const all = document.getElementById('impAll');
        if (all) all.checked = ready.length > 0 && ready.every(r => imp.selected.has(r.key));
    }
    let searchSequence = 0;
    async function runSearch() {
        const term = imp.term.trim();
        if (!term || imp.adding) return;
        const seq = ++searchSequence;
        stopAudition(); imp.loading = true; imp.error = ''; imp.report = '';
        renderResults();
        try {
            const results = await Store.searchCatalog(term, { country: imp.country, artistOnly: false });
            if (seq !== searchSequence) return;
            imp.results = results;
            imp.selected = new Set(); imp.sources.clear();
        } catch (e) { if (seq !== searchSequence) return; imp.results = []; imp.error = e.message; }
        imp.loading = false; imp.searched = true; renderResults();
    }
    async function runImport() {
        if (imp.adding || !Store.isAdmin()) return;
        const have = libraryIndex();
        const items = imp.results.filter(r => canImport(r, have) && imp.selected.has(r.key) && imp.sources.has(r.key)).map(r => ({ ...r, genre: imp.genre || r.genre, source: imp.sources.get(r.key) }));
        if (!items.length) return;
        stopAudition(); imp.adding = true; imp.progress = `Importing 0/${items.length}`; renderResults();
        try {
            const res = await Store.importCatalog(items, (d, n, status) => { imp.progress = `${d}/${n} · ${status || 'Processed'}`; syncImportBar(); });
            res.completed.forEach(key => { imp.selected.delete(key); imp.sources.delete(key); });
            imp.report = `Added ${res.added}, upgraded ${res.upgraded}, skipped ${res.skipped}, failed ${res.failed.length}.` + res.failed.map(f => ` ${f.name}: ${f.error}`).join('');
            UI.toast(imp.report.slice(0, 240), { error: !!res.failed.length });
        } catch (e) { imp.report = e.message; UI.toast(e.message, { error: true }); }
        finally { imp.adding = false; renderResults(); }
    }

    function toggleAudition(key) {
        const r = imp.results.find(x => x.key === key);
        if (!r || !r.preview || imp.adding) return;
        if (audition.key === key) { stopAudition(); return; }
        stopAudition();
        if (Player.isPlaying()) Player.pause();
        const a = new Audio(r.preview);
        a.volume = Player.volume();
        a.addEventListener('ended', () => { if (audition.audio === a) stopAudition(); });
        a.addEventListener('error', () => {
            if (audition.audio !== a) return; // we stopped it ourselves
            stopAudition();
            UI.toast('This preview couldn’t be played', { error: true });
        });
        audition.audio = a;
        audition.key = key;
        a.play().catch(() => {});
        const row = document.querySelector(`.imp-row[data-row="${CSS.escape(key)}"]`);
        if (row) row.classList.add('auditioning');
    }

    // Each fixed cover re-renders the page, so the log lives outside the DOM.
    let patching = false;
    let patchLog = '';

    function tools(body) {
        const missing = Store.tracks().filter(t => !t.hasCover || !t.cover.includes('mzstatic.com')).length;
        body.innerHTML = `
            <div class="tool-card">
                <div>
                    <h3>Fix missing artwork</h3>
                    <p class="muted">${plural(missing, 'track')} without official artwork. Searches iTunes for each one (about 3 seconds per track).</p>
                </div>
                <button class="btn btn-primary" data-patch ${missing && !patching ? '' : 'disabled'}>${patching ? 'Running…' : 'Run'}</button>
            </div>
            <pre class="log${patchLog ? '' : ' hidden'}" id="patchLog">${esc(patchLog)}</pre>`;
        const log = body.querySelector('#patchLog');
        log.scrollTop = log.scrollHeight;
    }

    async function runPatcher(body) {
        if (patching) return;
        patching = true;
        patchLog = '';
        tools(body);
        const write = line => {
            patchLog += line + '\n';
            const log = document.getElementById('patchLog');
            if (log) { log.textContent = patchLog; log.classList.remove('hidden'); log.scrollTop = log.scrollHeight; }
        };
        try {
            const r = await Store.patchMissingCovers(write);
            write(`\nDone. Fixed ${r.fixed} of ${r.total}.`);
            UI.toast(`Artwork fixed for ${plural(r.fixed, 'track')}`);
        } catch (e) {
            write(`Error: ${e.message}`);
        }
        patching = false;
        const btn = document.querySelector('[data-patch]');
        if (btn) { btn.textContent = 'Run'; btn.disabled = false; }
    }

    function editTrack(id) {
        const t = Store.track(id);
        if (!t) return;
        UI.modal({
            title: 'Edit song details',
            className: 'modal-wide',
            body: `
                <div class="edit-grid">
                    <div class="edit-art">${img(t.cover, '', '')}<button class="btn btn-ghost btn-sm" id="rematch" type="button"><i class="fas fa-wand-magic-sparkles"></i> Re-match artwork</button></div>
                    <div class="edit-fields">
                        <label class="field"><span>Title</span><input id="etName" value="${esc(t.name)}"></label>
                        <label class="field"><span>Artist</span><input id="etArtist" value="${esc(t.artist)}"></label>
                        <label class="field"><span>Genre</span><input id="etGenre" value="${esc(t.genre)}"></label>
                        <label class="field"><span>Cover URL</span><input id="etCover" value="${esc(t.hasCover ? t.cover : '')}"></label>
                        <div class="field"><span>Audio</span>
                            <p class="muted small et-audio">${t.preview ? '<i class="fas fa-clock"></i> Apple 30-second preview. Upload the full song to replace it.' : t.file ? '<i class="fas fa-hard-drive"></i> Full song file in R2' : 'No audio file'}</p>
                            <label class="btn btn-light btn-sm et-file"><i class="fas fa-upload"></i> <span id="etFileName">${t.preview ? 'Upload full song' : 'Replace audio file'}</span><input id="etFile" type="file" accept="audio/*" hidden></label>
                        </div>
                        <a class="btn btn-ghost btn-sm" href="#/admin/lyrics/${enc(t.id)}" data-modal-close><i class="fas fa-microphone-lines"></i> Edit lyrics in the lyrics editor</a>
                    </div>
                </div>`,
            actions: [
                { label: 'Cancel' },
                {
                    label: 'Save', primary: true, onClick: async api => {
                        const q = s => api.el.querySelector(s).value.trim();
                        if (!q('#etName')) return;
                        api.setBusy(true);
                        try {
                            const patch = {
                                name: q('#etName'),
                                artist: q('#etArtist') || 'Unknown Artist',
                                genre: (q('#etGenre') || 'UNCATEGORIZED').toUpperCase(),
                                coverUrl: q('#etCover') || CONFIG.defaultCover
                            };
                            const file = api.el.querySelector('#etFile').files[0];
                            if (file) {
                                const label = api.el.querySelector('#etFileName');
                                const uploaded = await Store.uploadFullAudio(file, t.name, 0, status => { label.textContent = status; });
                                patch.fileUrl = uploaded.fileUrl;
                            }
                            await Store.updateTrack(id, patch);
                            api.close();
                            UI.toast('Song updated');
                        } catch (e) {
                            api.setBusy(false);
                            UI.toast(e.message, { error: true });
                        }
                    }
                }
            ],
            onOpen: api => {
                const coverInput = api.el.querySelector('#etCover');
                const preview = api.el.querySelector('.edit-art img');
                coverInput.addEventListener('change', () => { preview.src = coverInput.value || CONFIG.defaultCover; });
                const fileInput = api.el.querySelector('#etFile');
                fileInput.addEventListener('change', () => {
                    const f = fileInput.files[0];
                    if (f) api.el.querySelector('#etFileName').textContent = f.name;
                });
                api.el.querySelector('#rematch').addEventListener('click', async e => {
                    e.target.disabled = true;
                    const url = await Store.fetchCoverArt(api.el.querySelector('#etName').value, api.el.querySelector('#etArtist').value);
                    e.target.disabled = false;
                    if (url) { coverInput.value = url; preview.src = url; } else UI.toast('No artwork found on iTunes', { error: true });
                });
            }
        });
    }

    return { view, editTrack };
})();
