// ==========================================
// UI.JS — Helpers, overlays & reusable components
// ==========================================
// Components return HTML strings. Every piece of user data goes
// through esc() — track names come from uploads, so never trust them.

const UI = (() => {
    // ==========================================
    // FORMATTING
    // ==========================================
    const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ESC[c]);
    const enc = s => encodeURIComponent(s);

    const num = n => (n || 0).toLocaleString('en-US');
    const compact = n => new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n || 0);
    const plural = (n, word) => `${num(n)} ${word}${n === 1 ? '' : 's'}`;

    function time(sec) {
        if (!isFinite(sec) || sec < 0) return '0:00';
        const m = Math.floor(sec / 60);
        const s = Math.floor(sec % 60);
        return `${m}:${String(s).padStart(2, '0')}`;
    }

    function ago(iso) {
        if (!iso) return '';
        const diff = (Date.now() - new Date(iso).getTime()) / 1000;
        const units = [[31536000, 'year'], [2592000, 'month'], [604800, 'week'], [86400, 'day'], [3600, 'hour'], [60, 'minute']];
        for (const [s, u] of units) {
            const v = Math.floor(diff / s);
            if (v >= 1) return `${v} ${u}${v > 1 ? 's' : ''} ago`;
        }
        return 'just now';
    }

    function greeting() {
        const h = new Date().getHours();
        if (h < 5) return 'Up late';
        if (h < 12) return 'Good morning';
        if (h < 18) return 'Good afternoon';
        return 'Good evening';
    }

    // ==========================================
    // COLOURS (header gradients from artwork)
    // ==========================================
    function hashHue(str) {
        let h = 0;
        for (const ch of String(str)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
        return h % 360;
    }

    function hslToRgb(h, s, l) {
        const k = n => (n + h / 30) % 12;
        const a = s * Math.min(l, 1 - l);
        const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
        return [Math.round(f(0) * 255), Math.round(f(8) * 255), Math.round(f(4) * 255)];
    }

    function rgbToHsl(r, g, b) {
        r /= 255; g /= 255; b /= 255;
        const max = Math.max(r, g, b), min = Math.min(r, g, b);
        let h = 0, s = 0;
        const l = (max + min) / 2;
        if (max !== min) {
            const d = max - min;
            s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
            if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
            else if (max === g) h = (b - r) / d + 2;
            else h = (r - g) / d + 4;
            h *= 60;
        }
        return [h, s, l];
    }

    const seedColor = seed => hslToRgb(hashHue(seed), 0.45, 0.32);

    // Keep colours dark enough for white text on top
    function tame([r, g, b]) {
        const [h, s, l] = rgbToHsl(r, g, b);
        return hslToRgb(h, Math.min(0.75, Math.max(0.2, s)), Math.min(0.36, Math.max(0.2, l)));
    }

    const colorCache = new Map();
    function coverColor(url, seed) {
        if (!url || url === CONFIG.defaultCover) return Promise.resolve(seedColor(seed || url || 'x'));
        if (colorCache.has(url)) return Promise.resolve(colorCache.get(url));
        return new Promise(resolve => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => {
                try {
                    const c = document.createElement('canvas');
                    c.width = c.height = 24;
                    const g = c.getContext('2d', { willReadFrequently: true });
                    g.drawImage(img, 0, 0, 24, 24);
                    const px = g.getImageData(0, 0, 24, 24).data;
                    let r = 0, gg = 0, b = 0, w = 0;
                    for (let i = 0; i < px.length; i += 4) {
                        const [, s, l] = rgbToHsl(px[i], px[i + 1], px[i + 2]);
                        const weight = 0.15 + s * (1 - Math.abs(l - 0.5) * 2); // favour vivid mid-tones
                        r += px[i] * weight; gg += px[i + 1] * weight; b += px[i + 2] * weight; w += weight;
                    }
                    const rgb = tame([r / w, gg / w, b / w]);
                    colorCache.set(url, rgb);
                    resolve(rgb);
                } catch {
                    resolve(seedColor(seed || url)); // cross-origin image without CORS
                }
            };
            img.onerror = () => resolve(seedColor(seed || url));
            img.src = url;
        });
    }

    const rgbVar = rgb => rgb.join(',');

    // ==========================================
    // PLAY CONTEXTS
    // ==========================================
    // Each rendered list registers the ids it shows plus where it came from,
    // so clicking a row plays that list in order (like Spotify).
    const contexts = new Map();
    let seq = 0;
    function ctx(ids, meta) {
        const key = `c${++seq}`;
        contexts.set(key, { ids, meta });
        return key;
    }
    const getCtx = key => contexts.get(key) || null;
    function resetContexts(keep) {
        for (const k of contexts.keys()) if (!keep || !keep.includes(k)) contexts.delete(k);
    }

    // ==========================================
    // TOASTS
    // ==========================================
    function toast(message, { icon = 'fa-circle-check', error = false, ms = 2600 } = {}) {
        const root = document.getElementById('toastRoot');
        const el = document.createElement('div');
        el.className = `toast${error ? ' toast-error' : ''}`;
        el.setAttribute('role', 'status');
        el.innerHTML = `<i class="fas ${error ? 'fa-circle-exclamation' : icon}"></i><span>${esc(message)}</span>`;
        root.appendChild(el);
        requestAnimationFrame(() => el.classList.add('show'));
        setTimeout(() => {
            el.classList.remove('show');
            setTimeout(() => el.remove(), 300);
        }, ms);
    }

    // ==========================================
    // MODALS
    // ==========================================
    let openModal = null;
    function modal({ title, body, actions = [], dismissable = true, onOpen, className = '' }) {
        closeModal();
        const root = document.getElementById('modalRoot');
        const wrap = document.createElement('div');
        wrap.className = 'modal-backdrop';
        wrap.innerHTML = `
            <div class="modal ${className}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
                <header class="modal-head">
                    <h2>${esc(title)}</h2>
                    ${dismissable ? '<button class="icon-btn" data-modal-close aria-label="Close"><i class="fas fa-xmark"></i></button>' : ''}
                </header>
                <div class="modal-body">${body}</div>
                ${actions.length ? `<footer class="modal-actions">${actions.map((a, i) =>
                    `<button class="btn ${a.primary ? 'btn-primary' : a.danger ? 'btn-danger' : 'btn-ghost'}" data-modal-action="${i}">${esc(a.label)}</button>`
                ).join('')}</footer>` : ''}
            </div>`;
        root.appendChild(wrap);

        const api = {
            el: wrap.querySelector('.modal'),
            close() {
                wrap.classList.remove('show');
                setTimeout(() => wrap.remove(), 200);
                if (openModal === api) openModal = null;
            },
            setBusy(busy) {
                wrap.querySelectorAll('[data-modal-action]').forEach(b => { b.disabled = busy; });
            }
        };
        openModal = api;
        api.dismissable = dismissable;

        wrap.addEventListener('click', e => {
            if (dismissable && (e.target === wrap || e.target.closest('[data-modal-close]'))) api.close();
            const btn = e.target.closest('[data-modal-action]');
            if (btn) {
                const action = actions[+btn.dataset.modalAction];
                if (action.onClick) action.onClick(api); else api.close();
            }
        });
        requestAnimationFrame(() => wrap.classList.add('show'));
        if (onOpen) onOpen(api);
        const first = wrap.querySelector('input, textarea, select');
        if (first) setTimeout(() => first.focus(), 50);
        return api;
    }

    function closeModal() {
        if (openModal) openModal.close();
    }

    function prompt({ title, label, value = '', placeholder = '', confirmLabel = 'Save' }) {
        return new Promise(resolve => {
            let done = false;
            const finish = v => { if (!done) { done = true; resolve(v); } };
            const m = modal({
                title,
                body: `<label class="field"><span>${esc(label)}</span><input id="promptInput" maxlength="100" value="${esc(value)}" placeholder="${esc(placeholder)}"></label>`,
                actions: [
                    { label: 'Cancel', onClick: api => { api.close(); finish(null); } },
                    { label: confirmLabel, primary: true, onClick: api => { const v = api.el.querySelector('#promptInput').value.trim(); if (!v) return; api.close(); finish(v); } }
                ],
                onOpen: api => {
                    api.el.querySelector('#promptInput').addEventListener('keydown', e => {
                        if (e.key === 'Enter') api.el.querySelector('[data-modal-action="1"]').click();
                    });
                }
            });
            const observer = new MutationObserver(() => { if (!document.body.contains(m.el)) { observer.disconnect(); finish(null); } });
            observer.observe(document.getElementById('modalRoot'), { childList: true });
        });
    }

    function confirm({ title, message, confirmLabel = 'Confirm', danger = false }) {
        return new Promise(resolve => {
            let done = false;
            const finish = v => { if (!done) { done = true; resolve(v); } };
            const m = modal({
                title,
                body: `<p class="modal-text">${esc(message)}</p>`,
                actions: [
                    { label: 'Cancel', onClick: api => { api.close(); finish(false); } },
                    { label: confirmLabel, primary: !danger, danger, onClick: api => { api.close(); finish(true); } }
                ]
            });
            const observer = new MutationObserver(() => { if (!document.body.contains(m.el)) { observer.disconnect(); finish(false); } });
            observer.observe(document.getElementById('modalRoot'), { childList: true });
        });
    }

    // ==========================================
    // CONTEXT MENU (desktop popover / mobile bottom sheet)
    // ==========================================
    let menuEl = null;
    function closeMenu() {
        if (!menuEl) return;
        menuEl.remove();
        menuEl = null;
    }

    function menu(items, anchor, header) {
        closeMenu();
        const root = document.getElementById('menuRoot');
        const sheet = window.innerWidth <= 768;
        menuEl = document.createElement('div');
        menuEl.className = `menu-layer${sheet ? ' sheet' : ''}`;
        menuEl.innerHTML = `<div class="menu" role="menu"></div>`;
        root.appendChild(menuEl);
        const box = menuEl.querySelector('.menu');

        const renderItems = (list, title) => {
            box.innerHTML = (header && !title ? header : '') +
                (title ? `<button class="menu-item menu-back" data-back><i class="fas fa-chevron-left"></i><span>${esc(title)}</span></button><div class="menu-sep"></div>` : '') +
                list.map((it, i) => it.divider
                    ? '<div class="menu-sep"></div>'
                    : `<button class="menu-item${it.danger ? ' danger' : ''}" role="menuitem" data-i="${i}" ${it.disabled ? 'disabled' : ''}>
                          <i class="fas ${it.icon || 'fa-circle'}"></i><span>${esc(it.label)}</span>${it.submenu ? '<i class="fas fa-chevron-right menu-sub"></i>' : ''}
                       </button>`
                ).join('');
            box.onclick = e => {
                if (e.target.closest('[data-back]')) { renderItems(items); return; }
                const btn = e.target.closest('[data-i]');
                if (!btn) return;
                const it = list[+btn.dataset.i];
                if (it.submenu) { renderItems(typeof it.submenu === 'function' ? it.submenu() : it.submenu, it.label); return; }
                closeMenu();
                if (it.onClick) it.onClick();
            };
            if (!sheet) position();
        };

        const position = () => {
            const r = anchor && anchor.getBoundingClientRect ? anchor.getBoundingClientRect() : { left: anchor.x, right: anchor.x, top: anchor.y, bottom: anchor.y };
            const bw = box.offsetWidth, bh = box.offsetHeight;
            let x = r.right - bw;
            if (x < 8) x = r.left;
            let y = r.bottom + 6;
            if (y + bh > window.innerHeight - 8) y = Math.max(8, r.top - bh - 6);
            box.style.left = `${Math.min(Math.max(8, x), window.innerWidth - bw - 8)}px`;
            box.style.top = `${y}px`;
        };

        renderItems(items);
        menuEl.addEventListener('click', e => { if (e.target === menuEl) closeMenu(); });
        requestAnimationFrame(() => menuEl && menuEl.classList.add('show'));
    }

    // ==========================================
    // COMPONENTS
    // ==========================================
    const fallbackImg = `this.onerror=null;this.src='${CONFIG.defaultCover}'`;

    function img(src, cls = '', alt = '') {
        return `<img class="${cls}" src="${esc(src || CONFIG.defaultCover)}" alt="${esc(alt)}" loading="lazy" decoding="async" onerror="${fallbackImg}">`;
    }

    function artistLinks(track) {
        return track.artists.map(a => `<a href="#/artist/${enc(a)}">${esc(a)}</a>`).join(', ');
    }

    function likeBtn(id, extra = '') {
        const liked = Store.isLiked(id);
        return `<button class="icon-btn like-btn${liked ? ' liked' : ''} ${extra}" data-action="like" data-like-id="${esc(id)}" aria-label="${liked ? 'Remove from' : 'Save to'} Liked Songs" title="${liked ? 'Remove from' : 'Save to'} Liked Songs">
            <i class="far fa-heart off"></i><i class="fas fa-heart on"></i></button>`;
    }

    function playIcons() {
        return '<i class="fas fa-play ic-play"></i><i class="fas fa-pause ic-pause"></i>';
    }

    function eq() {
        return '<span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';
    }

    /** Spotify-style track table. */
    function trackTable(tracks, ctxKey, opt = {}) {
        const o = Object.assign({ cover: true, artist: true, genre: true, plays: true, added: false, header: true, playlistId: null, numbered: true, compact: false }, opt);
        if (o.compact) { o.header = false; o.genre = false; o.added = false; }
        const cur = Player.current();
        const head = o.header ? `
            <div class="tt-head${o.added ? ' with-added' : ''}${o.genre ? '' : ' no-genre'}" role="row">
                <span class="tt-num">#</span><span>Title</span>
                ${o.genre ? '<span class="tt-genre">Genre</span>' : ''}
                ${o.added ? '<span class="tt-added">Date added</span>' : ''}
                ${o.plays ? '<span class="tt-plays">Plays</span>' : '<span></span>'}
                <span class="tt-act"></span>
            </div>` : '';

        const rows = tracks.map((t, i) => `
            <div class="tr${cur && cur.id === t.id ? ' is-current' : ''}${o.added ? ' with-added' : ''}${o.genre ? '' : ' no-genre'}" role="row" data-id="${esc(t.id)}" data-ctx="${ctxKey}"${o.playlistId ? ` data-pl="${esc(o.playlistId)}"` : ''}>
                <div class="tt-num">
                    <span class="n">${o.numbered ? i + 1 : '<i class="fas fa-music"></i>'}</span>${eq()}
                    <button class="tr-play" data-action="row-play" aria-label="Play ${esc(t.name)}">${playIcons()}</button>
                </div>
                <div class="tt-title">
                    ${o.cover ? `<div class="tt-art">${img(t.cover, 'tt-cover', '')}<button class="tt-art-play" data-action="row-play" tabindex="-1" aria-hidden="true">${playIcons()}</button></div>` : ''}
                    <div class="tt-text">
                        <a class="tt-name" href="#/track/${enc(t.id)}">${esc(t.name)}</a>
                        ${o.artist ? `<span class="tt-artist">${artistLinks(t)}${t.preview ? ' · 30s preview' : ''}</span>` : ''}
                    </div>
                </div>
                ${o.genre ? `<div class="tt-genre"><a href="#/genre/${enc(t.genre)}">${esc(t.genre)}</a></div>` : ''}
                ${o.added ? `<div class="tt-added">${esc(ago(t.createdAt))}</div>` : ''}
                ${o.plays ? `<div class="tt-plays">${num(t.plays)}</div>` : '<div></div>'}
                <div class="tt-act">
                    ${likeBtn(t.id, 'tt-like')}
                    <button class="icon-btn tt-more" data-action="track-menu" aria-label="More options for ${esc(t.name)}"><i class="fas fa-ellipsis"></i></button>
                </div>
            </div>`).join('');

        return `<div class="track-table${o.compact ? ' compact' : ''}${o.className ? ' ' + o.className : ''}" role="table">${head}${rows}</div>`;
    }

    function trackCard(t, ctxKey, sub) {
        return `
            <article class="card" data-id="${esc(t.id)}" data-ctx="${ctxKey}">
                <div class="card-media">
                    <div class="card-art">${img(t.cover, '', t.name)}</div>
                    <button class="card-play" data-action="card-play" aria-label="Play ${esc(t.name)}">${playIcons()}</button>
                </div>
                <a class="card-title" href="#/track/${enc(t.id)}">${esc(t.name)}</a>
                <div class="card-sub">${sub !== undefined ? sub : artistLinks(t)}${t.preview ? ' · 30s preview' : ''}</div>
            </article>`;
    }

    function artistCard(a) {
        return `
            <article class="card card-artist">
                <div class="card-media">
                    <a class="card-art round" href="#/artist/${enc(a.name)}" aria-label="${esc(a.name)}">
                        <img src="${esc(a.cover)}" alt="" loading="lazy" data-artist-img="${esc(a.name)}" onerror="${fallbackImg}">
                    </a>
                    <button class="card-play" data-action="artist-play" data-artist="${esc(a.key)}" data-cid="artist:${esc(a.key)}" aria-label="Play ${esc(a.name)}">${playIcons()}</button>
                </div>
                <a class="card-title" href="#/artist/${enc(a.name)}">${esc(a.name)}</a>
                <div class="card-sub">Artist</div>
            </article>`;
    }

    function mosaic(tracks, cls = '') {
        const covers = [...new Set(tracks.filter(t => t.hasCover).map(t => t.cover))];
        if (covers.length >= 4) {
            return `<div class="mosaic ${cls}">${covers.slice(0, 4).map(c => img(c)).join('')}</div>`;
        }
        if (tracks.length) return `<div class="mosaic single ${cls}">${img(tracks[0].cover)}</div>`;
        return `<div class="mosaic empty ${cls}"><i class="fas fa-music"></i></div>`;
    }

    function playlistCard(pl) {
        const tracks = Store.playlistTracks(pl);
        return `
            <article class="card">
                <div class="card-media">
                    <a class="card-art" href="#/playlist/${enc(pl.id)}" aria-label="${esc(pl.name)}">${mosaic(tracks)}</a>
                    <button class="card-play" data-action="playlist-play" data-pl="${esc(pl.id)}" data-cid="playlist:${esc(pl.id)}" aria-label="Play ${esc(pl.name)}">${playIcons()}</button>
                </div>
                <a class="card-title" href="#/playlist/${enc(pl.id)}">${esc(pl.name)}</a>
                <div class="card-sub">By ${esc(pl.owner)} · ${plural(tracks.length, 'song')}</div>
            </article>`;
    }

    function genreTile(g) {
        const cover = (g.tracks.find(t => t.hasCover) || g.tracks[0] || {}).cover;
        const rgb = hslToRgb(hashHue(g.key), 0.62, 0.42);
        return `
            <a class="genre-tile" href="#/genre/${enc(g.key)}" style="--tile:${rgbVar(rgb)}">
                <span>${esc(g.name)}</span>
                ${cover ? img(cover, 'genre-tile-art') : ''}
            </a>`;
    }

    function shelf(title, href, inner, opts = {}) {
        if (!inner) return '';
        return `
            <section class="shelf">
                <header class="shelf-head">
                    ${opts.kicker ? `<span class="shelf-kicker">${esc(opts.kicker)}</span>` : ''}
                    <h2>${href ? `<a href="${href}">${esc(title)}</a>` : esc(title)}</h2>
                    ${href ? `<a class="show-all" href="${href}">Show all</a>` : ''}
                </header>
                <div class="shelf-row${opts.wrap ? ' wrap' : ''}">${inner}</div>
            </section>`;
    }

    function empty(icon, title, text, action = '') {
        return `<div class="empty-state"><i class="fas ${icon}"></i><h2>${esc(title)}</h2>${text ? `<p>${esc(text)}</p>` : ''}${action}</div>`;
    }

    /** Swaps placeholder covers on artist images once iTunes answers. */
    function hydrateArtistImages(root) {
        root.querySelectorAll('img[data-artist-img]').forEach(el => {
            Store.artistImage(el.dataset.artistImg).then(url => {
                if (url && el.isConnected) el.src = url;
            });
        });
    }

    return {
        esc, enc, num, compact, plural, time, ago, greeting,
        coverColor, seedColor, rgbVar, hashHue, hslToRgb,
        ctx, getCtx, resetContexts,
        toast, modal, closeModal, prompt, confirm, menu, closeMenu, isModalOpen: () => !!openModal, modalDismissable: () => openModal && openModal.dismissable,
        img, artistLinks, likeBtn, playIcons, eq, trackTable, trackCard, artistCard, playlistCard, mosaic, genreTile, shelf, empty,
        hydrateArtistImages
    };
})();
