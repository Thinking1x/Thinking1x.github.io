// ==========================================
// APP.JS — Boot, routing, global events & player UI
// ==========================================

const App = (() => {
    const $ = s => document.querySelector(s);
    const $$ = s => document.querySelectorAll(s);
    const { esc, enc } = UI;

    const els = {};
    let started = false;
    let cleanup = null;
    let lastPath = null;

    // ==========================================
    // ROUTER  (#/path)
    // ==========================================
    const ROUTES = [
        [/^\/$/, 'home', Views.home],
        [/^\/search(?:\/(.*))?$/, 'search', Views.search],
        [/^\/library$/, 'library', Views.library],
        [/^\/liked$/, 'liked', Views.liked],
        [/^\/recent$/, 'recent', Views.recent],
        [/^\/all$/, 'all', Views.all],
        [/^\/playlist\/([^/]+)$/, 'playlist', Views.playlist],
        [/^\/artist\/(.+)$/, 'artist', Views.artist],
        [/^\/track\/([^/]+)$/, 'track', Views.track],
        [/^\/genre\/(.+)$/, 'genre', Views.genre],
        [/^\/queue$/, 'queue', Views.queue],
        [/^\/lyrics$/, 'lyrics', Views.lyrics],
        [/^\/upload$/, 'upload', Views.upload],
        [/^\/admin(?:\/([a-z]+))?(?:\/([^/]+))?$/, 'admin', Views.admin]
    ];

    const route = () => (location.hash.replace(/^#/, '') || '/');
    const routeName = () => document.body.dataset.route || '';

    function go(hash) {
        if (location.hash === hash || (hash === '#/' && !location.hash)) render({ keepScroll: false });
        else location.hash = hash;
    }

    function render({ keepScroll = false } = {}) {
        if (!started) return;
        const path = route();
        let match = null;
        for (const [re, name, view] of ROUTES) {
            const m = path.match(re);
            if (m) { match = { name, view, params: m.slice(1).map(p => (p ? safeDecode(p) : p)) }; break; }
        }
        if (!match) { location.replace('#/'); return; }

        if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } cleanup = null; }
        UI.closeMenu();
        UI.resetContexts();
        const scroll = els.main.scrollTop;
        document.body.dataset.route = match.name;
        // Animate real navigations only, not silent refreshes (likes, playlist edits…)
        const animate = !keepScroll && path !== lastPath;
        els.view.dataset.anim = animate ? 'on' : 'off';

        try {
            cleanup = match.view(els.view, ...match.params) || null;
        } catch (e) {
            console.error('View crashed:', e);
            els.view.innerHTML = UI.empty('fa-bug', 'Something went wrong', e.message, '<a class="btn btn-light" href="#/">Go home</a>');
        }

        els.main.scrollTop = keepScroll || path === lastPath ? scroll : 0;
        lastPath = path;
        if (animate) stagger(els.view);
        onScroll();
        syncNav(match.name, path);
        syncPlayingUI();
        renderLibrary();

        // Keep the search box in sync with the URL
        if (match.name === 'search') {
            if (document.activeElement !== els.search) els.search.value = match.params[0] || '';
            const mobileInput = $('#mobileSearchInput');
            if (mobileInput) {
                mobileInput.addEventListener('input', () => onSearchInput(mobileInput.value));
                if (window.innerWidth <= 768 && !match.params[0]) setTimeout(() => mobileInput.focus({ preventScroll: true }), 50);
            }
        } else {
            els.search.value = '';
        }
    }

    function safeDecode(s) { try { return decodeURIComponent(s); } catch { return s; } }

    /** Gives the first items of each grid/list an index so CSS can cascade them in. */
    function stagger(root) {
        root.querySelectorAll('.shelf-row, .quick-grid, .genre-grid, .track-table, .lib-list-page, .stat-row, .rec-list').forEach(group => {
            [...group.children].slice(0, 16).forEach((child, i) => {
                child.style.setProperty('--i', i);
                child.setAttribute('data-stagger', '');
            });
        });
    }

    /** Restarts a one-shot CSS animation class. */
    function replay(el, cls) {
        if (!el) return;
        el.classList.remove(cls);
        void el.offsetWidth;
        el.classList.add(cls);
        el.addEventListener('animationend', () => el.classList.remove(cls), { once: true });
    }

    const refresh = () => render({ keepScroll: true });

    function syncNav(name, path) {
        const map = { home: 'home', search: 'search', library: 'library', all: 'all', admin: 'admin' };
        $$('[data-nav]').forEach(a => a.classList.toggle('active', a.dataset.nav === map[name]));
        $$('.lib-item').forEach(a => a.classList.toggle('active', a.getAttribute('href') === `#${path}`));
        document.body.classList.toggle('route-lyrics', name === 'lyrics');
    }

    // ---------- search box ----------
    let searchTimer = null;
    function onSearchInput(value) {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => {
            const q = value.trim();
            const target = q ? `#/search/${enc(q)}` : '#/search';
            if (routeName() === 'search') {
                history.replaceState(null, '', target);
                const keepFocus = document.activeElement;
                render({ keepScroll: false });
                const mobileInput = $('#mobileSearchInput');
                if (keepFocus && keepFocus.id === 'mobileSearchInput' && mobileInput) {
                    mobileInput.value = value;
                    mobileInput.focus();
                    mobileInput.setSelectionRange(value.length, value.length);
                }
            } else {
                location.hash = target;
            }
        }, 160);
    }

    // ==========================================
    // PAGE COLOUR & TOP BAR
    // ==========================================
    function setPageColor(rgb) {
        rgb = rgb || [48, 48, 48];
        els.main.style.setProperty('--page', UI.rgbVar(rgb));
        els.main.style.setProperty('--page-dark', UI.rgbVar(rgb.map(v => Math.round(v * 0.55))));
    }

    function onScroll() {
        const a = Math.min(1, els.main.scrollTop / 220);
        els.topbar.style.setProperty('--tb-alpha', a.toFixed(3));
        els.topbar.classList.toggle('scrolled', els.main.scrollTop > 8);
    }

    // ==========================================
    // LIBRARY SIDEBAR
    // ==========================================
    let libFilter = localStorage.getItem('w41it:libFilter') || 'all';
    function renderLibrary() {
        if (!started) return;
        $$('#libraryChips .chip').forEach(c => c.classList.toggle('active', c.dataset.filter === libFilter));
        els.library.innerHTML = Views.libraryItems(libFilter, location.hash || '#/');
        UI.hydrateArtistImages(els.library);
        syncPlayingUI();
    }

    // ==========================================
    // PLAYER UI
    // ==========================================
    function syncPlayingUI() {
        const cur = Player.current();
        const cid = Player.ctxId();
        const playing = Player.isPlaying();
        $$('.tr[data-id], .card[data-id], .quick[data-id], .pick-card[data-id], .top-card-wrap[data-id]').forEach(r => {
            r.classList.toggle('is-current', !!cur && r.dataset.id === cur.id);
        });
        $$('[data-cid]').forEach(b => {
            const on = b.dataset.cid === cid;
            b.classList.toggle('is-ctx', on);
            b.classList.toggle('is-active-play', on && playing);
        });
        $$('[data-track-hero]').forEach(h => h.classList.toggle('is-current', !!cur && h.dataset.trackHero === cur.id));
    }

    function syncState() {
        const b = document.body.classList;
        b.toggle('is-playing', Player.isPlaying());
        b.toggle('is-buffering', Player.isBuffering());
        b.toggle('has-track', !!Player.current());
        const label = Player.isPlaying() ? 'Pause' : 'Play';
        $$('[data-action="toggle-play"]').forEach(btn => { btn.setAttribute('aria-label', label); btn.title = label; });
        syncPlayingUI();
    }

    function syncMode() {
        const b = document.body.classList;
        const r = Player.repeat();
        b.toggle('shuffle-on', Player.shuffle());
        b.toggle('repeat-all', r === 1);
        b.toggle('repeat-one', r === 2);
        $$('[data-action="shuffle"]').forEach(x => { x.title = Player.shuffle() ? 'Disable shuffle' : 'Enable shuffle'; });
        $$('[data-action="repeat"]').forEach(x => { x.title = ['Enable repeat', 'Enable repeat one', 'Disable repeat'][r]; });
        $$('[data-action="ctx-shuffle"]').forEach(x => x.classList.toggle('on', Player.shuffle()));
    }

    function syncVolume() {
        const v = Player.muted() ? 0 : Player.volume();
        els.volume.value = Math.round(v * 100);
        els.volume.style.setProperty('--p', `${v * 100}%`);
        const icon = v === 0 ? 'fa-volume-xmark' : v < 0.5 ? 'fa-volume-low' : 'fa-volume-high';
        els.muteIcon.className = `fas ${icon}`;
    }

    function setLike(el, id) {
        el.dataset.likeId = id;
        el.classList.toggle('liked', Store.isLiked(id));
    }

    let upNextFor = null;
    let upNextTimer = null;

    function onTrack(t) {
        const cover = t.cover;
        els.pbCover.src = cover;
        replay($('.pb-left'), 'swap');
        replay($('.full-left'), 'swap');
        els.pbTitle.textContent = t.name;
        els.pbTitle.href = `#/track/${enc(t.id)}`;
        els.pbArtist.innerHTML = UI.artistLinks(t);
        $$('[data-like-current]').forEach(el => setLike(el, t.id));

        els.fullCover.src = cover;
        els.fullBg.src = cover;
        els.fullTitle.textContent = t.name;
        els.fullTitle.href = `#/track/${enc(t.id)}`;
        els.fullArtist.innerHTML = UI.artistLinks(t);
        const ctx = Player.ctx();
        els.fullCtx.textContent = ctx ? ctx.label : 'Thinking’s Music Server';
        els.full.classList.toggle('has-lyrics', Lyrics.has());

        document.title = `${t.name} • ${t.artist}`;
        UI.coverColor(cover, t.name).then(rgb => document.documentElement.style.setProperty('--np', UI.rgbVar(rgb)));

        hideUpNext();
        upNextFor = null;
        renderPanel();
        syncState();
        if (['lyrics', 'queue'].includes(routeName())) refresh();
    }

    let lastSecond = -1;
    function onTick({ time, duration }) {
        const d = isFinite(duration) ? duration : 0;
        const pct = d ? time / d : 0;
        $$('.seek-range').forEach(r => {
            if (r._drag) return;
            r.value = Math.round(pct * 1000);
            r.style.setProperty('--p', `${pct * 100}%`);
        });
        els.mobileBar.style.width = `${pct * 100}%`;
        const sec = Math.floor(time);
        if (sec !== lastSecond) {
            lastSecond = sec;
            $$('[data-time-cur]').forEach(x => { x.textContent = UI.time(time); });
            $$('[data-time-dur]').forEach(x => { x.textContent = UI.time(d); });
        }

        const cur = Player.current();
        if (cur && d > 30 && d - time <= 10 && upNextFor !== cur.id) {
            upNextFor = cur.id;
            const nextId = Player.peekNext();
            if (nextId && nextId !== cur.id) showUpNext(Store.track(nextId));
        }
    }

    function showUpNext(t) {
        if (!t) return;
        els.upNext.innerHTML = `${UI.img(t.cover)}<span><small>Up next</small><strong>${esc(t.name)}</strong><span>${esc(t.artist)}</span></span>`;
        els.upNext.classList.add('show');
        clearTimeout(upNextTimer);
        upNextTimer = setTimeout(hideUpNext, 9000);
    }
    function hideUpNext() { els.upNext.classList.remove('show'); }

    // ==========================================
    // RIGHT PANEL (Now playing / Queue)
    // ==========================================
    let panelTab = localStorage.getItem('w41it:panelTab') || 'now';
    let panelLyricsEl = null;

    function panelOpen() { return document.body.classList.contains('panel-open'); }
    function panelVisible() { return panelOpen() && window.innerWidth > 1100; }

    function setPanel(open, tab) {
        if (tab) { panelTab = tab; localStorage.setItem('w41it:panelTab', tab); }
        document.body.classList.toggle('panel-open', open);
        localStorage.setItem('w41it:panel', open ? '1' : '0');
        renderPanel();
    }

    function renderPanel() {
        $$('[data-panel-tab]').forEach(b => b.classList.toggle('active', b.dataset.panelTab === panelTab));
        document.body.classList.toggle('panel-queue', panelOpen() && panelTab === 'queue');
        if (panelLyricsEl) { Lyrics.unmount(panelLyricsEl); panelLyricsEl = null; }
        if (!panelOpen()) return;

        const body = els.panelBody;
        if (panelTab === 'queue') {
            body.innerHTML = Views.queueHTML();
            syncPlayingUI();
            return;
        }
        const t = Player.current();
        if (!t) {
            body.innerHTML = UI.empty('fa-headphones', 'Nothing playing', 'Pick a song and it will show up here.');
            return;
        }
        const a = Store.artist(t.artists[0]);
        const nextId = Player.peekNext();
        const n = nextId && nextId !== t.id ? Store.track(nextId) : null;
        const ctx = Player.ctx();

        body.innerHTML = `
            <div class="np-panel">
                ${ctx && ctx.href ? `<a class="np-ctx" href="${esc(ctx.href)}">${esc(ctx.label)}</a>` : ''}
                <a class="np-art" href="#/track/${enc(t.id)}">${UI.img(t.cover, '', t.name)}</a>
                <div class="np-head">
                    <div class="np-titles">
                        <a class="np-title" href="#/track/${enc(t.id)}">${esc(t.name)}</a>
                        <div class="np-artist">${UI.artistLinks(t)}</div>
                    </div>
                    ${UI.likeBtn(t.id)}
                </div>
                ${Lyrics.has() ? `
                    <section class="np-card np-lyrics-card">
                        <header><span>Lyrics</span><button class="link-btn" data-action="lyrics">Show lyrics</button></header>
                        <div class="lyrics lyrics-mini" id="panelLyrics"></div>
                    </section>` : ''}
                ${a ? `
                    <section class="np-card np-artist-card">
                        <div class="np-artist-img" id="panelArtistImg" style="background-image:url('${esc(a.cover)}')"><span>About the artist</span></div>
                        <div class="np-artist-body">
                            <a class="np-artist-name" href="#/artist/${enc(a.name)}">${esc(a.name)}</a>
                            <p class="muted">${UI.num(a.plays)} plays · ${UI.plural(a.tracks.length, 'track')}${a.topGenre ? ` · ${esc(a.topGenre)}` : ''}</p>
                            <a class="btn btn-outline btn-sm" href="#/artist/${enc(a.name)}">View artist</a>
                        </div>
                    </section>` : ''}
                ${n ? `
                    <section class="np-card">
                        <header><span>Next in queue</span><button class="link-btn" data-action="panel-tab" data-tab="queue">Open queue</button></header>
                        <div class="q-row" data-action="next" role="button" tabindex="0">
                            ${UI.img(n.cover, 'q-art')}
                            <span class="q-text"><span class="q-name">${esc(n.name)}</span><span class="q-artist">${esc(n.artist)}</span></span>
                        </div>
                    </section>` : ''}
            </div>`;

        panelLyricsEl = body.querySelector('#panelLyrics');
        if (panelLyricsEl) Lyrics.mount(panelLyricsEl);
        if (a) {
            Store.artistImage(a.name).then(url => {
                const box = body.querySelector('#panelArtistImg');
                if (url && box) box.style.backgroundImage = `url('${url}')`;
            });
        }
        syncPlayingUI();
    }

    // ==========================================
    // FULL-SCREEN PLAYER (also the mobile "now playing" sheet)
    // ==========================================
    let fullLyricsPref = localStorage.getItem('w41it:fullLyrics') !== '0';

    function openFull() {
        if (!Player.current()) return;
        els.full.classList.remove('hidden');
        els.full.setAttribute('aria-hidden', 'false');
        requestAnimationFrame(() => els.full.classList.add('open'));
        document.body.classList.add('full-open');
        // Desktop shows lyrics beside the artwork by default; phones start on the artwork
        els.full.classList.toggle('show-lyrics', window.innerWidth > 768 ? fullLyricsPref : false);
        els.vizBtn.classList.toggle('on', Viz.isEnabled());
        if (Viz.isEnabled()) Viz.start(els.viz);
    }

    function closeFull() {
        els.full.classList.remove('open');
        els.full.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('full-open');
        Viz.stop();
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        setTimeout(() => { if (!els.full.classList.contains('open')) els.full.classList.add('hidden'); }, 300);
    }

    function bindFullGestures() {
        let startY = null;
        els.full.addEventListener('touchstart', e => {
            startY = e.target.closest('.full-lyrics, input') ? null : e.touches[0].clientY;
        }, { passive: true });
        els.full.addEventListener('touchend', e => {
            if (startY === null) return;
            if (e.changedTouches[0].clientY - startY > 110) closeFull();
            startY = null;
        });
    }

    // ==========================================
    // MENUS
    // ==========================================
    function playlistSubmenu(ids) {
        const mine = Store.myPlaylists();
        return [
            { label: 'New playlist', icon: 'fa-plus', onClick: () => newPlaylist(ids) },
            ...(mine.length ? [{ divider: true }] : []),
            ...mine.map(pl => ({
                label: pl.name, icon: 'fa-list',
                onClick: async () => {
                    try {
                        const n = await Store.addToPlaylist(pl.id, ids);
                        UI.toast(n ? `Added to ${pl.name}` : `Already in ${pl.name}`, { icon: n ? 'fa-circle-check' : 'fa-circle-info' });
                    } catch (e) { UI.toast(`Couldn’t add: ${e.message}`, { error: true }); }
                }
            }))
        ];
    }

    function trackMenu(id, anchor, playlistId) {
        const t = Store.track(id);
        if (!t) return;
        const pl = playlistId ? Store.playlist(playlistId) : null;
        const items = [
            { label: 'Add to queue', icon: 'fa-list', onClick: () => { Player.addToQueue(id); UI.toast('Added to queue', { icon: 'fa-list' }); } },
            { label: 'Play next', icon: 'fa-forward', onClick: () => { Player.playNext(id); UI.toast('Playing next', { icon: 'fa-forward' }); } },
            { divider: true },
            { label: 'Add to playlist', icon: 'fa-plus', submenu: () => playlistSubmenu([id]) },
            pl && Store.isOwner(pl) ? {
                label: 'Remove from this playlist', icon: 'fa-minus',
                onClick: async () => {
                    try { await Store.removeFromPlaylist(pl.id, id); UI.toast(`Removed from ${pl.name}`); }
                    catch (e) { UI.toast(e.message, { error: true }); }
                }
            } : null,
            { label: Store.isLiked(id) ? 'Remove from Liked Songs' : 'Save to Liked Songs', icon: 'fa-heart', onClick: () => toggleLike(id) },
            { divider: true },
            t.artists.length > 1
                ? { label: 'Go to artist', icon: 'fa-user', submenu: t.artists.map(a => ({ label: a, icon: 'fa-user', onClick: () => go(`#/artist/${enc(a)}`) })) }
                : { label: 'Go to artist', icon: 'fa-user', onClick: () => go(`#/artist/${enc(t.artists[0])}`) },
            { label: 'Go to song', icon: 'fa-compact-disc', onClick: () => go(`#/track/${enc(id)}`) },
            { label: 'Copy link', icon: 'fa-link', onClick: () => copyLink(`#/track/${enc(id)}`) },
            ...(Store.isAdmin() ? [
                { divider: true },
                { label: 'Edit details', icon: 'fa-pen', onClick: () => Views.editTrack(id) },
                { label: 'Edit lyrics', icon: 'fa-microphone-lines', onClick: () => go(`#/admin/lyrics/${enc(id)}`) },
                { label: 'Delete from library', icon: 'fa-trash-can', danger: true, onClick: () => deleteTrack(id) }
            ] : [])
        ].filter(Boolean);
        const header = `<div class="menu-head">${UI.img(t.cover)}<span><strong>${esc(t.name)}</strong><span>${esc(t.artist)}</span></span></div>`;
        UI.menu(items, anchor, header);
    }

    function playlistMenu(id, anchor) {
        const pl = Store.playlist(id);
        if (!pl) return;
        const canEdit = Store.isOwner(pl) || Store.isAdmin();
        const tracks = Store.playlistTracks(pl);
        UI.menu([
            { label: 'Add to queue', icon: 'fa-list', disabled: !tracks.length, onClick: () => { tracks.forEach(t => Player.addToQueue(t.id)); UI.toast(`Added ${UI.plural(tracks.length, 'song')} to queue`); } },
            canEdit ? { label: 'Rename', icon: 'fa-pen', onClick: () => renamePlaylist(pl) } : null,
            { label: 'Copy link', icon: 'fa-link', onClick: () => copyLink(`#/playlist/${enc(pl.id)}`) },
            canEdit ? { divider: true } : null,
            canEdit ? { label: 'Delete playlist', icon: 'fa-trash-can', danger: true, onClick: () => deletePlaylist(pl) } : null
        ].filter(Boolean), anchor);
    }

    function userMenu(anchor) {
        const u = Store.user();
        UI.menu([
            Store.canUpload() ? { label: 'Upload music', icon: 'fa-cloud-arrow-up', onClick: () => go('#/upload') } : null,
            Store.isAdmin() ? { label: 'Admin', icon: 'fa-shield-halved', onClick: () => go('#/admin') } : null,
            { label: 'Change password', icon: 'fa-key', onClick: () => changePassword(false) },
            { divider: true },
            { label: 'Log out', icon: 'fa-arrow-right-from-bracket', onClick: () => Store.logout() }
        ].filter(Boolean), anchor, `<div class="menu-head user"><img src="${esc(avatarUrl(u.username))}" alt=""><span><strong>${esc(u.username)}</strong><span>${u.role === 'admin' ? 'Administrator' : Store.canUpload() ? 'Uploader' : 'Listener'}</span></span></div>`);
    }

    // ==========================================
    // ACTIONS
    // ==========================================
    function toggleLike(id) {
        const liked = Store.toggleLike(id);
        UI.toast(liked ? 'Added to Liked Songs' : 'Removed from Liked Songs', { icon: liked ? 'fa-heart' : 'fa-heart-crack' });
    }

    async function newPlaylist(ids = []) {
        const n = Store.myPlaylists().length + 1;
        const name = await UI.prompt({ title: 'Create playlist', label: 'Name', value: `My Playlist #${n}`, confirmLabel: 'Create' });
        if (!name) return;
        try {
            const pl = await Store.createPlaylist(name, ids);
            UI.toast(ids.length ? `Added to ${pl.name}` : `Created ${pl.name}`);
            if (!ids.length) go(`#/playlist/${enc(pl.id)}`);
        } catch (e) {
            UI.toast(`Couldn’t create playlist: ${e.message}`, { error: true });
        }
    }

    async function renamePlaylist(pl) {
        const name = await UI.prompt({ title: 'Edit details', label: 'Name', value: pl.name });
        if (!name || name === pl.name) return;
        try { await Store.updatePlaylist(pl.id, { name }); UI.toast('Playlist renamed'); }
        catch (e) { UI.toast(e.message, { error: true }); }
    }

    async function deletePlaylist(pl) {
        const ok = await UI.confirm({ title: 'Delete from Your Library?', message: `This will delete “${pl.name}”. This can’t be undone.`, confirmLabel: 'Delete', danger: true });
        if (!ok) return;
        try {
            await Store.deletePlaylist(pl.id);
            UI.toast('Playlist deleted');
            if (routeName() === 'playlist') go('#/library');
        } catch (e) { UI.toast(e.message, { error: true }); }
    }

    async function deleteTrack(id) {
        const t = Store.track(id);
        if (!t) return;
        const ok = await UI.confirm({ title: 'Delete song?', message: `“${t.name}” will be permanently removed from the library for everyone.`, confirmLabel: 'Delete', danger: true });
        if (!ok) return;
        try { await Store.deleteTrack(id); UI.toast('Song deleted'); }
        catch (e) { UI.toast(`Delete failed: ${e.message}`, { error: true }); }
    }

    function copyLink(hash) {
        const url = `${location.origin}${location.pathname}${hash}`;
        if (navigator.clipboard) {
            navigator.clipboard.writeText(url).then(() => UI.toast('Link copied', { icon: 'fa-link' }), () => UI.toast(url));
        } else {
            UI.toast(url);
        }
    }

    function playFromCtx(key, id) {
        const c = UI.getCtx(key);
        if (!c) return;
        const cur = Player.current();
        if (cur && cur.id === id && Player.isContext(c.meta)) { Player.toggle(); return; }
        Player.playContext(c.ids, id, c.meta);
    }

    function playWhole(ids, meta, shuffle) {
        if (Player.isContext(meta) && shuffle === undefined) { Player.toggle(); return; }
        Player.playContext(ids, null, meta, shuffle === undefined ? {} : { shuffle });
    }

    function artistContext(key) {
        const a = Store.artist(key);
        return a ? { ids: a.tracks.map(t => t.id), meta: { type: 'artist', id: a.key, label: a.name, href: `#/artist/${enc(a.name)}` } } : null;
    }

    function playlistContext(id) {
        const pl = Store.playlist(id);
        return pl ? { ids: Store.playlistTracks(pl).map(t => t.id), meta: { type: 'playlist', id: pl.id, label: pl.name, href: `#/playlist/${enc(pl.id)}` } } : null;
    }

    const actions = {
        'toggle-play': () => Player.toggle(),
        'next': () => Player.next(),
        'prev': () => Player.prev(),
        'shuffle': () => Player.toggleShuffle(),
        'repeat': () => Player.cycleRepeat(),
        'mute': () => Player.toggleMute(),
        'back': () => history.back(),
        'forward': () => history.forward(),

        'row-play': el => { const r = el.closest('[data-ctx]'); if (r) playFromCtx(r.dataset.ctx, r.dataset.id); },
        'card-play': el => { const c = el.closest('[data-ctx]'); if (c) playFromCtx(c.dataset.ctx, c.dataset.id); },
        'track-play': el => {
            const cur = Player.current();
            if (cur && cur.id === el.dataset.id) Player.toggle();
            else playFromCtx(el.dataset.ctx, el.dataset.id);
        },
        'ctx-play': el => { const c = UI.getCtx(el.dataset.ctx); if (c) playWhole(c.ids, c.meta); },
        'ctx-shuffle': el => { const c = UI.getCtx(el.dataset.ctx); if (c) Player.playContext(c.ids, null, c.meta, { shuffle: true }); },
        'artist-play': el => { const c = artistContext(el.dataset.artist); if (c) playWhole(c.ids, c.meta); },
        'playlist-play': el => {
            const c = playlistContext(el.dataset.pl);
            if (!c || !c.ids.length) { UI.toast('This playlist is empty', { icon: 'fa-circle-info' }); return; }
            playWhole(c.ids, c.meta);
        },
        'liked-play': () => {
            const ids = Store.liked().map(t => t.id);
            if (ids.length) playWhole(ids, { type: 'liked', id: '', label: 'Liked Songs', href: '#/liked' });
        },

        'like': el => toggleLike(el.dataset.likeId),
        'track-menu': el => { const r = el.closest('[data-id]'); if (r) trackMenu(r.dataset.id, el, r.dataset.pl); },
        'menu-current': el => { const t = Player.current(); if (t) trackMenu(t.id, el); },
        'playlist-menu': el => playlistMenu(el.dataset.pl, el),
        'user-menu': el => userMenu(el),
        'new-playlist': () => newPlaylist(),
        'add-to-playlist': el => UI.menu(playlistSubmenu([el.dataset.id]), el),
        'queue-add': el => { Player.addToQueue(el.dataset.id); UI.toast('Added to queue', { icon: 'fa-list' }); },
        'copy-link': el => copyLink(el.dataset.href),

        'open-lyrics': el => {
            const cur = Player.current();
            if (!cur || cur.id !== el.dataset.id) playFromCtx(el.dataset.ctx, el.dataset.id);
            go('#/lyrics');
        },
        'lyrics': () => {
            if (document.body.classList.contains('full-open')) {
                const on = els.full.classList.toggle('show-lyrics');
                if (window.innerWidth > 768) { fullLyricsPref = on; localStorage.setItem('w41it:fullLyrics', on ? '1' : '0'); }
                return;
            }
            if (routeName() === 'lyrics') history.length > 1 ? history.back() : go('#/');
            else go('#/lyrics');
        },
        'queue': () => {
            if (document.body.classList.contains('full-open')) closeFull();
            if (window.innerWidth > 1100) {
                setPanel(!(panelOpen() && panelTab === 'queue'), 'queue');
            } else {
                routeName() === 'queue' ? history.back() : go('#/queue');
            }
        },
        'toggle-panel': () => setPanel(!(panelOpen() && panelTab === 'now'), 'now'),
        'close-panel': () => setPanel(false),
        'panel-tab': el => setPanel(true, el.dataset.tab || el.dataset.panelTab),
        'queue-jump': el => Player.jumpTo(el.dataset.kind, +el.dataset.i),
        'queue-remove': el => Player.removeFromQueue(+el.dataset.i),
        'clear-queue': () => Player.clearQueue(),

        'open-full': () => openFull(),
        'close-full': () => closeFull(),
        'fullscreen': () => {
            if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
            else document.documentElement.requestFullscreen().catch(() => {});
        },
        'viz': () => {
            Viz.setEnabled(!Viz.isEnabled(), els.viz);
            els.vizBtn.classList.toggle('on', Viz.isEnabled());
        },

        'home-genre': el => { Views.setHomeGenre(el.dataset.genre); refresh(); },
        'lib-filter': el => { libFilter = el.dataset.filter; localStorage.setItem('w41it:libFilter', libFilter); renderLibrary(); },
        'search-clear': () => { els.search.value = ''; onSearchInput(''); els.search.focus(); }
    };

    function onClick(e) {
        const actionEl = e.target.closest('[data-action]');
        if (actionEl && !actionEl.disabled) {
            const fn = actions[actionEl.dataset.action];
            if (fn) {
                e.preventDefault();
                // After a mouse click, drop focus so Space goes back to play/pause
                if (e.detail > 0 && actionEl.tagName === 'BUTTON') actionEl.blur();
                fn(actionEl, e);
                return;
            }
        }
        const onControl = !!e.target.closest('a, button, input, select, textarea, label');
        // Clicking anywhere on a track row (not on a link) plays it
        const row = e.target.closest('.tr[data-ctx]');
        if (row && !onControl) {
            playFromCtx(row.dataset.ctx, row.dataset.id);
            return;
        }
        // Song cards play (SoundCloud style); artist/playlist cards open their page
        const card = e.target.closest('.card');
        if (card && !onControl) {
            if (card.dataset.ctx) playFromCtx(card.dataset.ctx, card.dataset.id);
            else { const link = card.querySelector('a[href]'); if (link) go(link.getAttribute('href')); }
            return;
        }
        // Clicking a link inside the full player closes it
        if (e.target.closest('#full a[href^="#"]')) closeFull();
        // Tapping the mini player on phones opens the full player
        if (e.target.closest('.pb-left') && !e.target.closest('a, button') && window.innerWidth <= 768) openFull();
    }

    function onContextMenu(e) {
        const row = e.target.closest('.tr[data-id], .card[data-id]');
        if (!row || e.target.closest('input, textarea')) return;
        e.preventDefault();
        trackMenu(row.dataset.id, { x: e.clientX, y: e.clientY }, row.dataset.pl);
    }

    function onKey(e) {
        if (e.key === 'Escape') {
            if ($('#menuRoot').children.length) { UI.closeMenu(); return; }
            if (UI.isModalOpen()) { if (UI.modalDismissable()) UI.closeModal(); return; }
            if (document.body.classList.contains('full-open')) { closeFull(); return; }
            return;
        }
        const tag = (e.target.tagName || '').toLowerCase();
        if (['input', 'textarea', 'select'].includes(tag) || e.target.isContentEditable) return;
        if (e.ctrlKey || e.metaKey || e.altKey || UI.isModalOpen()) return;
        // Keyboard users focusing a button/link should still be able to press it with Space
        if (e.code === 'Space' && ['button', 'a', 'summary'].includes(tag)) return;
        switch (e.code) {
            case 'Space': e.preventDefault(); Player.toggle(); break;
            case 'ArrowRight': e.preventDefault(); e.shiftKey ? Player.next() : Player.seek(Player.time() + 5); break;
            case 'ArrowLeft': e.preventDefault(); e.shiftKey ? Player.prev() : Player.seek(Player.time() - 5); break;
            case 'ArrowUp': if (e.shiftKey) { e.preventDefault(); Player.setVolume(Player.volume() + 0.1); } break;
            case 'ArrowDown': if (e.shiftKey) { e.preventDefault(); Player.setVolume(Player.volume() - 0.1); } break;
            case 'KeyM': Player.toggleMute(); break;
            case 'KeyL': { const t = Player.current(); if (t) toggleLike(t.id); break; }
            case 'KeyS': Player.toggleShuffle(); break;
            case 'KeyR': Player.cycleRepeat(); break;
            case 'KeyF': document.body.classList.contains('full-open') ? closeFull() : openFull(); break;
            case 'Slash': e.preventDefault(); go(routeName() === 'search' ? location.hash : '#/search'); els.search.focus(); break;
        }
    }

    // ==========================================
    // AUTH UI
    // ==========================================
    const avatarUrl = name => `https://ui-avatars.com/api/?name=${enc(name)}&background=ff5500&color=fff&bold=true`;

    function changePassword(forced) {
        return new Promise(resolve => {
            UI.modal({
                title: forced ? 'Choose a new password' : 'Change password',
                dismissable: !forced,
                body: `
                    ${forced ? '<p class="modal-text">Your account requires a new password before you continue.</p>' : ''}
                    <label class="field"><span>New password</span><input type="password" id="pw1" autocomplete="new-password" placeholder="At least 6 characters"></label>
                    <label class="field"><span>Confirm password</span><input type="password" id="pw2" autocomplete="new-password"></label>
                    <p class="form-error" id="pwErr"></p>`,
                actions: [
                    ...(forced ? [] : [{ label: 'Cancel', onClick: api => { api.close(); resolve(false); } }]),
                    {
                        label: 'Update password', primary: true, onClick: async api => {
                            const p1 = api.el.querySelector('#pw1').value;
                            const p2 = api.el.querySelector('#pw2').value;
                            const err = api.el.querySelector('#pwErr');
                            if (p1.length < 6) { err.textContent = 'Password must be at least 6 characters.'; return; }
                            if (p1 !== p2) { err.textContent = 'Passwords don’t match.'; return; }
                            api.setBusy(true);
                            try {
                                await Store.changePassword(p1);
                                api.close();
                                UI.toast('Password updated', { icon: 'fa-key' });
                                resolve(true);
                            } catch (e) {
                                err.textContent = e.message;
                                api.setBusy(false);
                            }
                        }
                    }
                ]
            });
        });
    }

    function showLogin() {
        els.splash.classList.add('hidden');
        els.login.classList.remove('hidden');
        const form = $('#loginForm');
        const btn = $('#loginBtn');
        const errEl = $('#loginError');
        setTimeout(() => $('#loginUser').focus(), 50);
        form.onsubmit = async e => {
            e.preventDefault();
            const u = $('#loginUser').value.trim();
            const p = $('#loginPass').value;
            if (!u || !p) return;
            errEl.textContent = '';
            btn.disabled = true;
            btn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Logging in…';
            try {
                await Store.login(u, p);
                els.login.classList.add('hidden');
                await start();
            } catch (err) {
                console.error('Login failed:', err);
                errEl.textContent = err.message.includes('Incorrect') ? err.message : `Couldn’t log in: ${err.message}`;
                $('.login-card').classList.remove('shake');
                void $('.login-card').offsetWidth;
                $('.login-card').classList.add('shake');
                $('#loginPass').value = '';
                btn.disabled = false;
                btn.textContent = 'Log in';
            }
        };
    }

    function applyUser() {
        const u = Store.user();
        $('#userAvatar').src = avatarUrl(u.username);
        $('#userAvatar').alt = u.username;
        document.body.classList.toggle('can-upload', Store.canUpload());
        document.body.classList.toggle('is-admin', Store.isAdmin());
    }

    // ==========================================
    // BOOT
    // ==========================================
    async function start() {
        els.splash.classList.remove('hidden');
        await Store.ensureAppwriteSession();
        if (!(await Store.refreshUser())) { Store.logout(); return; }
        if (Store.user().forceChange) {
            els.splash.classList.add('hidden');
            await changePassword(true);
            els.splash.classList.remove('hidden');
        }
        applyUser();

        let loadError = null;
        try { await Store.loadTracks(); } catch (e) { loadError = e; console.error('Track load failed:', e); }
        try { await Store.loadPlaylists(); } catch (e) { console.error('Playlist load failed:', e); }

        started = true;
        els.splash.classList.add('hidden');
        els.app.classList.remove('hidden');

        if (loadError) {
            els.view.innerHTML = UI.empty('fa-plug-circle-xmark', 'Can’t reach the music server', loadError.message,
                '<button class="btn btn-primary" onclick="location.reload()">Try again</button>');
            return;
        }
        Player.restore();
        render();
        renderPanel();
    }

    function cacheEls() {
        Object.assign(els, {
            splash: $('#splash'), login: $('#login'), app: $('#app'),
            main: $('#main'), view: $('#view'), topbar: $('#topbar'), search: $('#searchInput'),
            library: $('#libraryList'), panelBody: $('#panelBody'),
            pbCover: $('#pbCover'), pbTitle: $('#pbTitle'), pbArtist: $('#pbArtist'),
            volume: $('#volume'), muteIcon: $('#muteIcon'), mobileBar: $('#pbMobileBar'),
            full: $('#full'), fullBg: $('#fullBg'), fullCover: $('#fullCover'), fullTitle: $('#fullTitle'),
            fullArtist: $('#fullArtist'), fullCtx: $('#fullCtx'), viz: $('#viz'), vizBtn: $('#vizBtn'),
            upNext: $('#upNext')
        });
    }

    function bind() {
        document.addEventListener('click', onClick);
        document.addEventListener('contextmenu', onContextMenu);
        document.addEventListener('keydown', onKey);
        window.addEventListener('hashchange', () => render());
        els.main.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', () => { if (window.innerWidth <= 768) UI.closeMenu(); });

        // Search
        els.search.addEventListener('input', () => onSearchInput(els.search.value));
        els.search.addEventListener('focus', () => { if (routeName() !== 'search') go('#/search'); });
        els.search.addEventListener('keydown', e => { if (e.key === 'Escape') { els.search.value = ''; onSearchInput(''); els.search.blur(); } });

        // Seek bars (player bar, full player, song page)
        document.addEventListener('input', e => {
            const r = e.target;
            if (r.classList && r.classList.contains('seek-range')) {
                r._drag = true;
                const v = r.value / 1000;
                r.style.setProperty('--p', `${v * 100}%`);
                $$('[data-time-cur]').forEach(x => { x.textContent = UI.time(v * Player.duration()); });
            } else if (r.id === 'volume') {
                Player.setVolume(r.value / 100);
            }
        });
        document.addEventListener('change', e => {
            const r = e.target;
            if (r.classList && r.classList.contains('seek-range')) {
                Player.seek((r.value / 1000) * Player.duration());
                r._drag = false;
            }
        });
        document.addEventListener('pointerup', () => setTimeout(() => $$('.seek-range').forEach(r => { r._drag = false; }), 60));

        // Library chips
        $('#libraryChips').addEventListener('click', e => {
            const c = e.target.closest('[data-filter]');
            if (c) actions['lib-filter'](c);
        });

        bindFullGestures();
        Lyrics.mount($('#fullLyrics'));

        // Player events
        Player.on('track', onTrack);
        Player.on('state', syncState);
        Player.on('mode', () => { syncMode(); if (panelTab === 'queue') renderPanel(); });
        Player.on('volume', syncVolume);
        Player.on('tick', onTick);
        Player.on('queue', () => {
            if (panelOpen()) renderPanel();
            if (routeName() === 'queue') refresh();
        });
        Player.on('error', t => UI.toast(t ? `Couldn’t play “${t.name}”. Skipping…` : 'Playback error', { error: true }));

        // Data events
        Store.on('tracks', () => { if (started) { renderLibrary(); refresh(); } });
        Store.on('playlists', () => {
            renderLibrary();
            if (['playlist', 'library', 'home'].includes(routeName())) refresh();
        });
        Store.on('likes', id => {
            $$(`[data-like-id="${CSS.escape(id)}"]`).forEach(el => {
                const on = Store.isLiked(id);
                el.classList.toggle('liked', on);
                if (on) replay(el, 'pop');
                el.setAttribute('aria-label', `${on ? 'Remove from' : 'Save to'} Liked Songs`);
                el.title = el.getAttribute('aria-label');
            });
            renderLibrary();
            if (routeName() === 'liked') refresh();
        });
        Store.on('recent', () => renderLibrary());
        // Saved lyrics show up immediately if that song is playing
        Store.on('lyrics', id => {
            const cur = Player.current();
            if (!cur || cur.id !== id) return;
            Lyrics.setTrack(cur);
            els.full.classList.toggle('has-lyrics', Lyrics.has());
            renderPanel();
        });

        document.body.classList.toggle('panel-open', localStorage.getItem('w41it:panel') !== null
            ? localStorage.getItem('w41it:panel') === '1'
            : window.innerWidth >= 1280);
    }

    function boot() {
        cacheEls();
        bind();
        syncMode();
        syncVolume();
        if (Store.restoreSession()) start().catch(e => { console.error(e); showLogin(); });
        else showLogin();
    }

    document.addEventListener('DOMContentLoaded', boot);

    return { go, refresh, route, setPageColor, syncPlayingUI, deleteTrack };
})();
