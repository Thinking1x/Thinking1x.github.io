// ==========================================
// VIEWS.JS — One function per page
// ==========================================
// Each view receives the #view element plus route params, renders into it,
// and may return a cleanup function that runs before the next page renders.
// Views attach local listeners to their own root node, which is replaced on
// every render, so listeners never pile up.

const Views = (() => {
    const { esc, enc, num, compact, plural, img } = UI;

    const DEFAULT_PAGE = [48, 48, 48];
    const LIKED_COLOR = [96, 38, 110];

    // ---------- shared bits ----------
    function mountRoot(el, html, cls = '') {
        el.innerHTML = `<div class="page ${cls}">${html}</div>`;
        const root = el.firstElementChild;
        UI.hydrateArtistImages(root);
        return root;
    }

    function colorFrom(url, seed) {
        UI.coverColor(url, seed).then(rgb => App.setPageColor(rgb));
    }

    function hero({ kind, title, art, meta, round = false }) {
        const size = title.length > 32 ? ' xl-long' : title.length > 16 ? ' long' : '';
        return `
            <header class="hero">
                <div class="hero-art${round ? ' round' : ''}">${art}</div>
                <div class="hero-info">
                    <span class="hero-kind">${esc(kind)}</span>
                    <h1 class="hero-title${size}">${esc(title)}</h1>
                    <div class="hero-meta">${meta}</div>
                </div>
            </header>`;
    }

    function actionbar(ctxKey, cid, extra = '') {
        return `
            <div class="actionbar">
                <button class="play-xl" data-action="ctx-play" data-ctx="${ctxKey}" data-cid="${esc(cid)}" aria-label="Play">${UI.playIcons()}</button>
                <button class="icon-btn icon-lg${Player.shuffle() ? ' on' : ''}" data-action="ctx-shuffle" data-ctx="${ctxKey}" title="Shuffle play" aria-label="Shuffle play"><i class="fas fa-shuffle"></i></button>
                ${extra}
            </div>`;
    }

    const likedArt = (cls = '') => `<div class="liked-art ${cls}"><i class="fas fa-heart"></i></div>`;

    function notFound(el, what) {
        mountRoot(el, UI.empty('fa-compass', `${what} not found`, 'It may have been removed.', '<a class="btn btn-light" href="#/">Go home</a>'));
        App.setPageColor(DEFAULT_PAGE);
    }

    // ==========================================
    // HOME
    // ==========================================
    let homeGenre = '';

    function home(el) {
        const tracks = Store.tracks();
        if (!tracks.length) {
            mountRoot(el, UI.empty('fa-compact-disc', 'No music yet',
                Store.canUpload() ? 'Upload your first track to get started.' : 'Ask an admin to upload some tracks.',
                Store.canUpload() ? '<a class="btn btn-primary" href="#/upload">Upload music</a>' : ''));
            App.setPageColor(DEFAULT_PAGE);
            return;
        }

        const genres = Store.genres();
        const g = homeGenre && Store.genre(homeGenre) ? homeGenre : '';
        const inGenre = t => !g || t.genre === g;

        const chips = `<div class="chips home-chips">${[''].concat(genres.slice(0, 10).map(x => x.key)).map(k =>
            `<button class="chip${k === g ? ' active' : ''}" data-action="home-genre" data-genre="${esc(k)}">${esc(k || 'All')}</button>`
        ).join('')}</div>`;

        // ---- quick picks (the 2x4 grid at the top) ----
        const quick = [];
        const recent = Store.recent().filter(inGenre);
        const recentKey = UI.ctx(recent.map(t => t.id), { type: 'recent', id: '', label: 'Recently played', href: '#/recent' });
        if (!g) {
            if (Store.liked().length) {
                quick.push(`<div class="quick"><a class="quick-link" href="#/liked">${likedArt('quick-art')}<span>Liked Songs</span></a>
                    <button class="quick-play" data-action="liked-play" data-cid="liked:" aria-label="Play Liked Songs">${UI.playIcons()}</button></div>`);
            }
            [...Store.playlists()].sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || '')).slice(0, 3).forEach(pl => {
                quick.push(`<div class="quick"><a class="quick-link" href="#/playlist/${enc(pl.id)}">${UI.mosaic(Store.playlistTracks(pl), 'quick-art')}<span>${esc(pl.name)}</span></a>
                    <button class="quick-play" data-action="playlist-play" data-pl="${esc(pl.id)}" data-cid="playlist:${esc(pl.id)}" aria-label="Play ${esc(pl.name)}">${UI.playIcons()}</button></div>`);
            });
        }
        const seen = new Set();
        const fill = (list, key) => list.forEach(t => {
            if (quick.length >= 8 || seen.has(t.id)) return;
            seen.add(t.id);
            quick.push(`<div class="quick" data-id="${esc(t.id)}" data-ctx="${key}"><a class="quick-link" href="#/track/${enc(t.id)}">${img(t.cover, 'quick-art')}<span>${esc(t.name)}</span></a>
                <button class="quick-play" data-action="card-play" aria-label="Play ${esc(t.name)}">${UI.playIcons()}</button></div>`);
        });
        fill(recent, recentKey);
        const hot = Store.trending(40).filter(inGenre);
        const hotKey = UI.ctx(hot.map(t => t.id), { type: 'trending', id: g, label: g ? `Trending in ${g}` : 'Trending now', href: g ? `#/genre/${enc(g)}` : '#/all' });
        fill(hot, hotKey);

        // ---- shelves ----
        const shelves = [];
        const cards = (list, key, sub) => list.map(t => UI.trackCard(t, key, sub ? sub(t) : undefined)).join('');

        if (recent.length) shelves.push(UI.shelf('Jump back in', '#/recent', cards(recent.slice(0, 12), recentKey), { kicker: 'Your recent plays' }));
        shelves.push(UI.shelf(g ? `Trending in ${g}` : 'Trending now', g ? `#/genre/${enc(g)}` : null,
            cards(hot.slice(0, 12), hotKey, t => `${compact(t.plays)} plays · ${esc(t.artist)}`)));

        const fresh = Store.newest(200).filter(inGenre).slice(0, 12);
        const freshKey = UI.ctx(fresh.map(t => t.id), { type: 'fresh', id: g, label: 'Fresh uploads', href: '#/all' });
        shelves.push(UI.shelf('Fresh uploads', '#/all', cards(fresh, freshKey, t => `${esc(t.artist)} · ${esc(UI.ago(t.createdAt))}`)));

        const artists = Store.artists().filter(a => !g || a.genres.has(g)).slice(0, 12);
        shelves.push(UI.shelf(g ? `${g} artists` : 'Popular artists', null, artists.map(UI.artistCard).join('')));

        if (!g && Store.playlists().length) {
            shelves.push(UI.shelf('Your playlists', '#/library', Store.playlists().slice(0, 12).map(UI.playlistCard).join('')));
        }

        // A "best of" shelf per top genre
        (g ? genres.filter(x => x.key === g) : genres.slice(0, 4)).forEach(gen => {
            const list = [...gen.tracks].sort((a, b) => b.plays - a.plays).slice(0, 12);
            const key = UI.ctx(list.map(t => t.id), { type: 'genre', id: gen.key, label: gen.name, href: `#/genre/${enc(gen.key)}` });
            shelves.push(UI.shelf(`Best of ${gen.name}`, `#/genre/${enc(gen.key)}`, cards(list, key)));
        });

        if (!g && genres.length > 1) {
            shelves.push(UI.shelf('Browse genres', '#/search', genres.slice(0, 8).map(UI.genreTile).join(''), { wrap: false }));
        }

        const user = Store.user();
        mountRoot(el, `
            <div class="page-pad">
                ${chips}
                <h1 class="greeting">${esc(UI.greeting())}${user ? `, <span>${esc(user.username)}</span>` : ''}</h1>
                ${quick.length ? `<div class="quick-grid">${quick.join('')}</div>` : ''}
                ${shelves.join('')}
            </div>`, 'home');
        App.setPageColor(g ? UI.hslToRgb(UI.hashHue(g), 0.5, 0.3) : [58, 34, 26]);
    }

    function setHomeGenre(g) { homeGenre = g || ''; }

    // ==========================================
    // SEARCH
    // ==========================================
    function search(el, q = '') {
        q = (q || '').trim();
        App.setPageColor([30, 30, 30]);

        if (!q) {
            const genres = Store.genres();
            const top = Store.artists().slice(0, 8);
            mountRoot(el, `
                <div class="page-pad">
                    <div class="mobile-search">
                        <label class="searchbox searchbox-lg"><i class="fas fa-magnifying-glass"></i>
                        <input id="mobileSearchInput" type="search" placeholder="What do you want to play?" autocomplete="off" enterkeyhint="search"></label>
                    </div>
                    ${top.length ? UI.shelf('Top artists', null, top.map(UI.artistCard).join('')) : ''}
                    <section class="section">
                        <h2 class="section-title">Browse all</h2>
                        ${genres.length ? `<div class="genre-grid">${genres.map(UI.genreTile).join('')}</div>` : '<p class="muted">No genres yet.</p>'}
                    </section>
                </div>`);
            return;
        }

        const r = Store.search(q);
        const nothing = !r.tracks.length && !r.artists.length && !r.playlists.length && !r.genres.length;
        if (nothing) {
            mountRoot(el, `<div class="page-pad">${mobileSearchBox(q)}${UI.empty('fa-magnifying-glass', `No results found for "${q}"`, 'Check the spelling, or try a different keyword.')}</div>`);
            return;
        }

        const songKey = UI.ctx(r.tracks.map(t => t.id), { type: 'search', id: q, label: `Search “${q}”`, href: `#/search/${enc(q)}` });
        let topCard = '';
        if (r.top && r.top.type === 'artist') {
            const a = r.top.item;
            topCard = `
                <a class="top-card" href="#/artist/${enc(a.name)}">
                    <img class="top-art round" src="${esc(a.cover)}" data-artist-img="${esc(a.name)}" alt="" onerror="this.onerror=null;this.src='${CONFIG.defaultCover}'">
                    <h3>${esc(a.name)}</h3>
                    <span class="pill">Artist</span>
                </a>
                <button class="card-play top-play" data-action="artist-play" data-artist="${esc(a.key)}" data-cid="artist:${esc(a.key)}" aria-label="Play ${esc(a.name)}">${UI.playIcons()}</button>`;
        } else if (r.top) {
            const t = r.top.item;
            topCard = `
                <div class="top-card-wrap" data-id="${esc(t.id)}" data-ctx="${songKey}">
                    <a class="top-card" href="#/track/${enc(t.id)}">
                        ${img(t.cover, 'top-art')}
                        <h3>${esc(t.name)}</h3>
                        <span class="muted"><span class="pill">Song</span> ${esc(t.artist)}</span>
                    </a>
                    <button class="card-play top-play" data-action="card-play" aria-label="Play ${esc(t.name)}">${UI.playIcons()}</button>
                </div>`;
        }

        mountRoot(el, `
            <div class="page-pad">
                ${mobileSearchBox(q)}
                <div class="search-top">
                    ${topCard ? `<section class="top-result"><h2 class="section-title">Top result</h2><div class="top-box">${topCard}</div></section>` : ''}
                    ${r.tracks.length ? `<section class="top-songs"><h2 class="section-title">Songs</h2>${UI.trackTable(r.tracks.slice(0, 4), songKey, { compact: true })}</section>` : ''}
                </div>
                ${UI.shelf('Artists', null, r.artists.slice(0, 12).map(UI.artistCard).join(''))}
                ${UI.shelf('Playlists', null, r.playlists.slice(0, 12).map(UI.playlistCard).join(''))}
                ${r.genres.length ? `<section class="section"><h2 class="section-title">Genres</h2><div class="genre-grid">${r.genres.map(UI.genreTile).join('')}</div></section>` : ''}
                ${r.tracks.length > 4 ? `<section class="section"><h2 class="section-title">All songs</h2>${UI.trackTable(r.tracks, songKey)}</section>` : ''}
            </div>`);
    }

    function mobileSearchBox(q) {
        return `<div class="mobile-search"><label class="searchbox searchbox-lg"><i class="fas fa-magnifying-glass"></i>
            <input id="mobileSearchInput" type="search" value="${esc(q)}" placeholder="What do you want to play?" autocomplete="off" enterkeyhint="search"></label></div>`;
    }

    // ==========================================
    // LIBRARY (sidebar list + full page)
    // ==========================================
    function libraryArtists() {
        const keys = [];
        [...Store.recent(), ...Store.liked()].forEach(t => t.artists.forEach(a => {
            const k = a.toLowerCase();
            if (!keys.includes(k)) keys.push(k);
        }));
        let list = keys.map(k => Store.artist(k)).filter(Boolean);
        if (!list.length) list = Store.artists().slice(0, 6);
        return list.slice(0, 20);
    }

    function libraryItems(filter = 'all', activeHash = '') {
        const items = [];
        if (filter !== 'artists') {
            items.push({
                href: '#/liked', cid: 'liked:', art: likedArt('lib-art'), title: 'Liked Songs',
                sub: `<i class="fas fa-thumbtack pin"></i>Playlist · ${plural(Store.liked().length, 'song')}`
            });
            [...Store.playlists()].sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || '')).forEach(pl => {
                items.push({
                    href: `#/playlist/${enc(pl.id)}`, cid: `playlist:${pl.id}`,
                    art: UI.mosaic(Store.playlistTracks(pl), 'lib-art'),
                    title: pl.name,
                    sub: `Playlist · ${esc(pl.owner)}`
                });
            });
        }
        if (filter !== 'playlists') {
            libraryArtists().forEach(a => items.push({
                href: `#/artist/${enc(a.name)}`, cid: `artist:${a.key}`, round: true,
                art: `<img class="lib-art round" src="${esc(a.cover)}" data-artist-img="${esc(a.name)}" alt="" loading="lazy" onerror="this.onerror=null;this.src='${CONFIG.defaultCover}'">`,
                title: a.name, sub: 'Artist'
            }));
        }
        return items.map(it => `
            <a class="lib-item${activeHash === it.href ? ' active' : ''}" href="${it.href}" data-cid="${esc(it.cid)}" title="${esc(it.title)}">
                ${it.art}
                <span class="lib-text"><span class="lib-title">${esc(it.title)}</span><span class="lib-sub">${it.sub}</span></span>
                <i class="fas fa-volume-high lib-playing" aria-hidden="true"></i>
            </a>`).join('');
    }

    let libFilter = 'all';
    function library(el) {
        App.setPageColor(DEFAULT_PAGE);
        const root = mountRoot(el, `
            <div class="page-pad">
                <header class="page-head row">
                    <h1>Your Library</h1>
                    <button class="icon-btn icon-lg" data-action="new-playlist" title="Create playlist" aria-label="Create playlist"><i class="fas fa-plus"></i></button>
                </header>
                <div class="chips">
                    ${['all', 'playlists', 'artists'].map(f => `<button class="chip${libFilter === f ? ' active' : ''}" data-lib-filter="${f}">${f === 'all' ? 'All' : f[0].toUpperCase() + f.slice(1)}</button>`).join('')}
                </div>
                <div class="lib-list lib-list-page">${libraryItems(libFilter)}</div>
            </div>`);
        root.addEventListener('click', e => {
            const chip = e.target.closest('[data-lib-filter]');
            if (chip) { libFilter = chip.dataset.libFilter; library(el); App.syncPlayingUI(); }
        });
    }

    // ==========================================
    // LIKED / RECENT / ALL TRACKS
    // ==========================================
    function liked(el) {
        const tracks = Store.liked();
        const key = UI.ctx(tracks.map(t => t.id), { type: 'liked', id: '', label: 'Liked Songs', href: '#/liked' });
        mountRoot(el, `
            ${hero({ kind: 'Playlist', title: 'Liked Songs', art: likedArt('hero-cover'), meta: `<strong>${esc(Store.user().username)}</strong> · ${plural(tracks.length, 'song')}` })}
            <div class="page-body">
                ${tracks.length ? actionbar(key, 'liked:') + UI.trackTable(tracks, key) :
                    UI.empty('fa-heart', 'Songs you like will appear here', 'Save songs by tapping the heart icon.', '<a class="btn btn-light" href="#/search">Find songs</a>')}
            </div>`);
        App.setPageColor(LIKED_COLOR);
    }

    function recent(el) {
        const tracks = Store.recent();
        const key = UI.ctx(tracks.map(t => t.id), { type: 'recent', id: '', label: 'Recently played', href: '#/recent' });
        mountRoot(el, `
            ${hero({ kind: 'History', title: 'Recently played', art: `<div class="liked-art hero-cover alt"><i class="fas fa-clock-rotate-left"></i></div>`, meta: plural(tracks.length, 'song') })}
            <div class="page-body">
                ${tracks.length ? actionbar(key, 'recent:') + UI.trackTable(tracks, key) : UI.empty('fa-clock-rotate-left', 'Nothing played yet', 'Songs you play will show up here.')}
            </div>`);
        App.setPageColor([34, 60, 90]);
    }

    const SORTS = {
        added: { label: 'Recently added', fn: (a, b) => (b.createdAt || '').localeCompare(a.createdAt || '') },
        plays: { label: 'Most played', fn: (a, b) => b.plays - a.plays },
        title: { label: 'Title', fn: (a, b) => a.name.localeCompare(b.name) },
        artist: { label: 'Artist', fn: (a, b) => a.artist.localeCompare(b.artist) || a.name.localeCompare(b.name) }
    };
    let allSort = 'added';

    function all(el) {
        const tracks = [...Store.tracks()].sort(SORTS[allSort].fn);
        const key = UI.ctx(tracks.map(t => t.id), { type: 'all', id: '', label: 'All tracks', href: '#/all' });
        const totalPlays = tracks.reduce((s, t) => s + t.plays, 0);
        const sortSelect = `
            <label class="sort-select">
                <span class="sr-only">Sort by</span>
                <select id="allSort">${Object.entries(SORTS).map(([k, s]) => `<option value="${k}"${k === allSort ? ' selected' : ''}>${s.label}</option>`).join('')}</select>
                <i class="fas fa-chevron-down"></i>
            </label>`;
        const root = mountRoot(el, `
            ${hero({ kind: 'Library', title: 'All tracks', art: `<div class="liked-art hero-cover alt2"><i class="fas fa-database"></i></div>`,
                meta: `${plural(tracks.length, 'song')} · ${plural(Store.artists().length, 'artist')} · ${num(totalPlays)} plays` })}
            <div class="page-body">
                ${actionbar(key, 'all:', `<span class="spacer"></span>${sortSelect}`)}
                ${tracks.length ? UI.trackTable(tracks, key, { added: true }) : UI.empty('fa-compact-disc', 'No tracks yet', '')}
            </div>`);
        root.querySelector('#allSort').addEventListener('change', e => { allSort = e.target.value; all(el); App.syncPlayingUI(); });
        App.setPageColor([28, 52, 72]);
    }

    // ==========================================
    // PLAYLIST
    // ==========================================
    let plQuery = '';

    function playlist(el, id) {
        const pl = Store.playlist(id);
        if (!pl) return notFound(el, 'Playlist');
        const tracks = Store.playlistTracks(pl);
        const mine = Store.isOwner(pl);
        const canManage = mine || Store.isAdmin();
        const key = UI.ctx(tracks.map(t => t.id), { type: 'playlist', id: pl.id, label: pl.name, href: `#/playlist/${enc(pl.id)}` });

        const more = canManage ? `<button class="icon-btn icon-lg" data-action="playlist-menu" data-pl="${esc(pl.id)}" title="More options" aria-label="More options"><i class="fas fa-ellipsis"></i></button>` : '';

        // Recommendations: popular songs from the playlist's genres that aren't in it yet
        let recs = [];
        if (mine) {
            const inPl = new Set(pl.trackIds);
            const genreSet = new Set(tracks.map(t => t.genre));
            recs = Store.trending(500).filter(t => !inPl.has(t.id) && (!genreSet.size || genreSet.has(t.genre))).slice(0, 8);
        }
        const recKey = UI.ctx(recs.map(t => t.id), { type: 'recs', id: pl.id, label: `Recommended for ${pl.name}`, href: `#/playlist/${enc(pl.id)}` });

        const root = mountRoot(el, `
            ${hero({
                kind: mine ? 'Playlist' : 'Shared playlist',
                title: pl.name,
                art: UI.mosaic(tracks, 'hero-cover'),
                meta: `<strong>${esc(pl.owner)}</strong> · ${plural(tracks.length, 'song')}${mine ? '' : ' · <i class="fas fa-lock"></i> read-only'}`
            })}
            <div class="page-body">
                ${tracks.length ? actionbar(key, `playlist:${pl.id}`, more) : `<div class="actionbar">${more}</div>`}
                ${tracks.length ? UI.trackTable(tracks, key, { playlistId: mine ? pl.id : null }) : ''}
                ${mine ? `
                    <section class="section pl-find">
                        <h2 class="section-title">${tracks.length ? 'Add more songs' : 'Let’s find something for your playlist'}</h2>
                        <label class="searchbox searchbox-lg"><i class="fas fa-magnifying-glass"></i>
                            <input id="plSearch" type="search" placeholder="Search for songs" value="${esc(plQuery)}" autocomplete="off"></label>
                        <div id="plResults"></div>
                    </section>
                    ${recs.length ? `<section class="section"><h2 class="section-title">Recommended</h2><p class="muted small">Based on what’s in this playlist</p>${recList(recs, recKey, pl.id)}</section>` : ''}
                ` : ''}
            </div>`);

        if (mine) {
            const input = root.querySelector('#plSearch');
            const results = root.querySelector('#plResults');
            const renderResults = () => {
                plQuery = input.value;
                const r = plQuery.trim() ? Store.search(plQuery) : null;
                const list = r ? r.tracks.filter(t => !pl.trackIds.includes(t.id)).slice(0, 10) : [];
                const k = UI.ctx(list.map(t => t.id), { type: 'search', id: plQuery, label: `Search “${plQuery}”`, href: `#/search/${enc(plQuery)}` });
                results.innerHTML = r ? (list.length ? recList(list, k, pl.id) : '<p class="muted">No matching songs.</p>') : '';
                App.syncPlayingUI();
            };
            input.addEventListener('input', renderResults);
            if (plQuery) renderResults();
            root.addEventListener('click', async e => {
                const btn = e.target.closest('[data-pl-add]');
                if (!btn) return;
                btn.disabled = true;
                try {
                    await Store.addToPlaylist(pl.id, [btn.dataset.plAdd]);
                    UI.toast(`Added to ${pl.name}`);
                } catch (err) {
                    btn.disabled = false;
                    UI.toast(`Couldn’t add: ${err.message}`, { error: true });
                }
            });
        }

        colorFrom(tracks[0] && tracks[0].cover, pl.name);
    }

    function recList(list, key, plId) {
        return `<div class="rec-list">${list.map(t => `
            <div class="tr rec" data-id="${esc(t.id)}" data-ctx="${key}">
                <div class="tt-title">
                    <div class="tt-art">${img(t.cover, 'tt-cover')}<button class="tt-art-play" data-action="row-play" tabindex="-1" aria-hidden="true">${UI.playIcons()}</button></div>
                    <div class="tt-text"><a class="tt-name" href="#/track/${enc(t.id)}">${esc(t.name)}</a><span class="tt-artist">${UI.artistLinks(t)}</span></div>
                </div>
                <div class="tt-genre"><a href="#/genre/${enc(t.genre)}">${esc(t.genre)}</a></div>
                <button class="btn btn-outline btn-sm" data-pl-add="${esc(t.id)}">Add</button>
            </div>`).join('')}</div>`;
    }

    // ==========================================
    // ARTIST
    // ==========================================
    function artist(el, name) {
        const a = Store.artist(name);
        if (!a) return notFound(el, 'Artist');
        const key = UI.ctx(a.tracks.map(t => t.id), { type: 'artist', id: a.key, label: a.name, href: `#/artist/${enc(a.name)}` });
        const top = a.tracks.slice(0, 10);
        const pick = top[0];
        const disco = [...a.tracks].sort((x, y) => (y.createdAt || '').localeCompare(x.createdAt || ''));
        const discoKey = UI.ctx(disco.map(t => t.id), { type: 'artist', id: a.key, label: a.name, href: `#/artist/${enc(a.name)}` });
        const related = Store.relatedArtists(a.key, 10);

        const root = mountRoot(el, `
            <header class="artist-hero">
                <div class="artist-hero-bg" style="background-image:url('${esc(a.cover)}')"></div>
                <div class="artist-hero-info">
                    <span class="verified"><i class="fas fa-circle-check"></i> Verified Artist</span>
                    <h1 class="hero-title${a.name.length > 16 ? ' long' : ''}">${esc(a.name)}</h1>
                    <p>${num(a.plays)} plays · ${plural(a.tracks.length, 'track')}</p>
                </div>
            </header>
            <div class="page-body">
                ${actionbar(key, `artist:${a.key}`)}
                <div class="artist-grid">
                    <section class="popular collapsed" id="popular">
                        <h2 class="section-title">Popular</h2>
                        ${UI.trackTable(top, key, { header: false, genre: false })}
                        ${top.length > 5 ? '<button class="link-btn" data-artist-more>See more</button>' : ''}
                    </section>
                    ${pick ? `
                    <section class="artist-pick">
                        <h2 class="section-title">Artist pick</h2>
                        <div class="pick-card" data-id="${esc(pick.id)}" data-ctx="${key}">
                            <div class="pick-art">${img(pick.cover)}<button class="card-play" data-action="card-play" aria-label="Play ${esc(pick.name)}">${UI.playIcons()}</button></div>
                            <div class="pick-text">
                                <span class="pick-badge">${img(a.cover, 'pick-avatar')} Most played</span>
                                <a class="pick-title" href="#/track/${enc(pick.id)}">${esc(pick.name)}</a>
                                <span class="muted">${num(pick.plays)} plays · ${esc(pick.genre)}</span>
                            </div>
                        </div>
                    </section>` : ''}
                </div>
                ${UI.shelf('Discography', null, disco.map(t => UI.trackCard(t, discoKey, `${esc(UI.ago(t.createdAt))} · ${esc(t.genre)}`)).join(''))}
                ${UI.shelf('Fans also like', null, related.map(UI.artistCard).join(''))}
                <section class="section">
                    <h2 class="section-title">About</h2>
                    <div class="about-card" id="aboutCard" style="background-image:url('${esc(a.cover)}')">
                        <div class="about-text">
                            <strong>${num(a.plays)} plays</strong>
                            <p>${esc(a.name)} has ${plural(a.tracks.length, 'track')} on W41IT${a.topGenre ? `, mostly ${esc(a.topGenre)}` : ''}. Their most played song is “${esc(pick ? pick.name : '')}”.</p>
                        </div>
                    </div>
                </section>
            </div>`, 'artist-page');

        root.addEventListener('click', e => {
            const more = e.target.closest('[data-artist-more]');
            if (!more) return;
            const sec = root.querySelector('#popular');
            sec.classList.toggle('collapsed');
            more.textContent = sec.classList.contains('collapsed') ? 'See more' : 'Show less';
        });

        colorFrom(a.cover, a.name);
        Store.artistImage(a.name).then(url => {
            if (!url || !root.isConnected) return;
            const pre = new Image();
            pre.onload = () => {
                if (!root.isConnected) return;
                root.querySelector('.artist-hero-bg').style.backgroundImage = `url('${url}')`;
                root.querySelector('#aboutCard').style.backgroundImage = `url('${url}')`;
                colorFrom(url, a.name);
            };
            pre.src = url;
        });
    }

    // ==========================================
    // TRACK (SoundCloud-style song page)
    // ==========================================
    function track(el, id) {
        const t = Store.track(id);
        if (!t) return notFound(el, 'Song');
        const a = Store.artist(t.artists[0]);
        const byArtist = a ? a.tracks.filter(x => x.id !== t.id).slice(0, 5) : [];
        const related = Store.trending(500).filter(x => x.genre === t.genre && x.id !== t.id && !t.artists.some(n => x.artists.includes(n))).slice(0, 8);
        // Playing from a song page continues into similar music (a "radio")
        const radio = [t, ...byArtist, ...related];
        const key = UI.ctx(radio.map(x => x.id), { type: 'track', id: t.id, label: `${t.name} radio`, href: `#/track/${enc(t.id)}` });
        const byKey = UI.ctx(byArtist.map(x => x.id), { type: 'artist', id: a ? a.key : '', label: a ? a.name : '', href: a ? `#/artist/${enc(a.name)}` : '' });
        const relKey = UI.ctx(related.map(x => x.id), { type: 'related', id: t.id, label: `Related to ${t.name}`, href: `#/track/${enc(t.id)}` });
        const lyricLines = Lyrics.preview(t, 10);

        mountRoot(el, `
            <section class="sc-hero" data-track-hero="${esc(t.id)}">
                <div class="sc-main">
                    <div class="sc-head">
                        <button class="play-xl sc-play" data-action="track-play" data-id="${esc(t.id)}" data-ctx="${key}" aria-label="Play ${esc(t.name)}">${UI.playIcons()}</button>
                        <div class="sc-titles">
                            <div class="sc-artist">${UI.artistLinks(t)}</div>
                            <h1 class="sc-title">${esc(t.name)}</h1>
                        </div>
                    </div>
                    <div class="sc-meta">
                        <a class="tag" href="#/genre/${enc(t.genre)}">#${esc(t.genre)}</a>
                        <span>${esc(UI.ago(t.createdAt))}</span>
                    </div>
                    <div class="sc-progress">
                        <span class="time" data-time-cur>0:00</span>
                        <input type="range" class="range seek-range" min="0" max="1000" value="0" aria-label="Seek">
                        <span class="time" data-time-dur>0:00</span>
                    </div>
                </div>
                <div class="sc-art">${img(t.cover, '', t.name)}</div>
            </section>
            <div class="page-body">
                <div class="sc-toolbar">
                    <button class="pill-btn like-btn${Store.isLiked(t.id) ? ' liked' : ''}" data-action="like" data-like-id="${esc(t.id)}"><i class="far fa-heart off"></i><i class="fas fa-heart on"></i><span>Like</span></button>
                    <button class="pill-btn" data-action="add-to-playlist" data-id="${esc(t.id)}"><i class="fas fa-plus"></i><span>Add to playlist</span></button>
                    <button class="pill-btn" data-action="queue-add" data-id="${esc(t.id)}"><i class="fas fa-list"></i><span>Add to queue</span></button>
                    <button class="pill-btn" data-action="copy-link" data-href="#/track/${enc(t.id)}"><i class="fas fa-link"></i><span>Copy link</span></button>
                    <span class="spacer"></span>
                    <span class="sc-stat" title="Plays"><i class="fas fa-play"></i> ${num(t.plays)}</span>
                </div>
                <div class="sc-body">
                    <div class="sc-col">
                        ${a ? `
                        <a class="artist-row" href="#/artist/${enc(a.name)}">
                            <img class="round" src="${esc(a.cover)}" data-artist-img="${esc(a.name)}" alt="" onerror="this.onerror=null;this.src='${CONFIG.defaultCover}'">
                            <span><small>Artist</small><strong>${esc(a.name)}</strong><span class="muted">${num(a.plays)} plays · ${plural(a.tracks.length, 'track')}</span></span>
                        </a>` : ''}
                        <section class="section">
                            <h2 class="section-title">Lyrics</h2>
                            ${lyricLines.length ? `
                                <div class="lyrics-preview">${lyricLines.map(l => `<p>${esc(l)}</p>`).join('')}</div>
                                <button class="btn btn-light btn-sm" data-action="open-lyrics" data-id="${esc(t.id)}" data-ctx="${key}"><i class="fas fa-microphone-lines"></i> Show full lyrics</button>`
                                : '<p class="muted">No lyrics have been added for this song.</p>'}
                        </section>
                        ${byArtist.length ? `<section class="section"><h2 class="section-title">More by ${esc(a.name)}</h2>${UI.trackTable(byArtist, byKey, { header: false, genre: false })}</section>` : ''}
                    </div>
                    <aside class="sc-side">
                        <h2 class="section-title small-title"><i class="fas fa-wave-square"></i> Related tracks</h2>
                        ${related.length ? UI.trackTable(related, relKey, { compact: true }) : '<p class="muted">No related tracks yet.</p>'}
                    </aside>
                </div>
            </div>`, 'track-page');
        colorFrom(t.cover, t.name);
    }

    // ==========================================
    // GENRE
    // ==========================================
    function genre(el, keyName) {
        const g = Store.genre(keyName);
        if (!g) return notFound(el, 'Genre');
        const tracks = [...g.tracks].sort((a, b) => b.plays - a.plays);
        const key = UI.ctx(tracks.map(t => t.id), { type: 'genre', id: g.key, label: g.name, href: `#/genre/${enc(g.key)}` });
        const artists = Store.artists().filter(a => a.genres.has(g.key)).slice(0, 12);
        const rgb = UI.hslToRgb(UI.hashHue(g.key), 0.62, 0.42);
        mountRoot(el, `
            ${hero({
                kind: 'Genre',
                title: g.name,
                art: `<div class="genre-cover" style="--tile:${UI.rgbVar(rgb)}">${UI.mosaic(tracks)}</div>`,
                meta: `${plural(tracks.length, 'song')} · ${plural(artists.length, 'artist')} · ${num(g.plays)} plays`
            })}
            <div class="page-body">
                ${actionbar(key, `genre:${g.key}`)}
                ${UI.trackTable(tracks, key, { genre: false, added: true })}
                ${UI.shelf(`${g.name} artists`, null, artists.map(UI.artistCard).join(''))}
            </div>`);
        App.setPageColor(UI.hslToRgb(UI.hashHue(g.key), 0.5, 0.3));
    }

    // ==========================================
    // QUEUE
    // ==========================================
    function queueHTML() {
        const cur = Player.current();
        if (!cur) return UI.empty('fa-list', 'Your queue is empty', 'Play something and it will show up here.');
        const up = Player.upcoming(80);
        const row = (t, attrs, extra = '') => `
            <div class="q-row" data-id="${esc(t.id)}" ${attrs}>
                ${img(t.cover, 'q-art')}
                <span class="q-text"><span class="q-name">${esc(t.name)}</span><span class="q-artist">${esc(t.artist)}</span></span>
                ${extra}
            </div>`;
        const manual = up.manual.map((id, i) => {
            const t = Store.track(id);
            return t ? row(t, `data-action="queue-jump" data-kind="manual" data-i="${i}" role="button" tabindex="0"`,
                `<button class="icon-btn q-remove" data-action="queue-remove" data-i="${i}" aria-label="Remove from queue"><i class="fas fa-xmark"></i></button>`) : '';
        }).join('');
        const ctx = up.ctx.map(({ id, index }) => {
            const t = Store.track(id);
            return t ? row(t, `data-action="queue-jump" data-kind="ctx" data-i="${index}" role="button" tabindex="0"`) : '';
        }).join('');

        return `
            <div class="queue">
                <h3 class="q-heading">Now playing</h3>
                ${row(cur, 'data-now', UI.eq())}
                ${manual ? `<div class="q-heading-row"><h3 class="q-heading">Next in queue</h3><button class="link-btn" data-action="clear-queue">Clear queue</button></div>${manual}` : ''}
                ${ctx ? `<h3 class="q-heading">Next from: ${up.ctxHref ? `<a href="${esc(up.ctxHref)}">${esc(up.ctxLabel || '')}</a>` : esc(up.ctxLabel || 'your music')}</h3>${ctx}` : ''}
                ${!manual && !ctx ? '<p class="muted q-end">That’s the end of the queue. Turn on repeat to keep listening.</p>' : ''}
            </div>`;
    }

    function queue(el) {
        mountRoot(el, `<div class="page-pad"><header class="page-head"><h1>Queue</h1></header>${queueHTML()}</div>`);
        App.setPageColor(DEFAULT_PAGE);
    }

    // ==========================================
    // LYRICS (full page, coloured like Spotify's)
    // ==========================================
    function lyrics(el) {
        const t = Player.current();
        const root = mountRoot(el, `
            <div class="lyrics-page">
                ${t ? `<div class="lyrics-page-head">${img(t.cover, 'lp-cover')}<span><strong>${esc(t.name)}</strong><span>${UI.artistLinks(t)}</span></span></div>` : ''}
                <div class="lyrics lyrics-big" id="lyricsPage"></div>
            </div>`, 'lyrics-route');
        const box = root.querySelector('#lyricsPage');
        Lyrics.mount(box, document.getElementById('main'));
        document.getElementById('main').classList.add('lyrics-mode');
        if (t) colorFrom(t.cover, t.name); else App.setPageColor(DEFAULT_PAGE);
        return () => {
            Lyrics.unmount(box);
            document.getElementById('main').classList.remove('lyrics-mode');
        };
    }

    // ==========================================
    // UPLOAD
    // ==========================================
    const pending = [];
    let uploading = false;
    let upSeq = 0;

    function guessFromFilename(filename) {
        let base = filename.replace(/\.[^/.]+$/, '').replace(/_/g, ' ');
        base = base.replace(/\[.*?\]/g, '').replace(/\((official|lyric|audio|mv|music video|visualizer)[^)]*\)/ig, '').replace(/\s{2,}/g, ' ').trim();
        const parts = base.split(/\s+[-–—]\s+/);
        if (parts.length >= 2) return { artist: parts[0].trim(), name: parts.slice(1).join(' - ').trim() };
        return { artist: '', name: base };
    }

    function upload(el) {
        App.setPageColor([70, 34, 20]);
        if (!Store.canUpload()) {
            mountRoot(el, UI.empty('fa-lock', 'Upload access required', 'Ask an admin to grant you upload access.'));
            return;
        }
        renderUpload(el);
    }

    function upStatus(it) {
        switch (it.status) {
            case 'uploading': return `<i class="fas fa-circle-notch fa-spin"></i> Uploading… ${Math.round(it.progress * 100)}%`;
            case 'artwork': return '<i class="fas fa-circle-notch fa-spin"></i> Finding artwork…';
            case 'saving': return '<i class="fas fa-circle-notch fa-spin"></i> Saving…';
            case 'done': return `<i class="fas fa-circle-check ok"></i> Uploaded · <a href="#/track/${enc(it.trackId)}">Open</a>`;
            case 'error': return `<i class="fas fa-triangle-exclamation err"></i> ${esc(it.error)}`;
            default: return '';
        }
    }

    function renderUpload(el) {
        const genres = [...new Set([...CONFIG.quickGenres, ...Store.genres().map(g => g.key)])];
        const ready = pending.filter(p => p.status !== 'done');
        const root = mountRoot(el, `
            <div class="page-pad upload-page">
                <header class="page-head">
                    <h1>Upload</h1>
                    <p class="muted">MP3, FLAC, WAV or M4A. Name files “Artist - Title” and we’ll fill the details in. Artwork is matched automatically.</p>
                </header>
                <label class="dropzone${uploading ? ' disabled' : ''}" id="dropzone">
                    <input type="file" id="fileInput" accept=".mp3,.flac,.wav,.m4a,.ogg,audio/*" multiple hidden ${uploading ? 'disabled' : ''}>
                    <i class="fas fa-cloud-arrow-up"></i>
                    <strong>Drag and drop audio files</strong>
                    <span>or click to choose files</span>
                </label>
                <datalist id="genreList">${genres.map(g => `<option value="${esc(g)}">`).join('')}</datalist>
                <div class="upload-list">
                    ${pending.map(it => `
                        <div class="up-item ${it.status}" data-up="${it.id}">
                            <div class="up-main">
                                <div class="up-file"><i class="fas fa-file-audio"></i> ${esc(it.file.name)} <span class="muted">· ${(it.file.size / 1048576).toFixed(1)} MB</span></div>
                                <div class="up-grid">
                                    <label class="field"><span>Title</span><input data-f="name" value="${esc(it.name)}" ${it.status !== 'ready' && it.status !== 'error' ? 'disabled' : ''}></label>
                                    <label class="field"><span>Artist</span><input data-f="artist" value="${esc(it.artist)}" placeholder="Unknown Artist" ${it.status !== 'ready' && it.status !== 'error' ? 'disabled' : ''}></label>
                                    <label class="field"><span>Genre</span><input data-f="genre" list="genreList" value="${esc(it.genre)}" ${it.status !== 'ready' && it.status !== 'error' ? 'disabled' : ''}></label>
                                </div>
                                <div class="chips chips-sm">${CONFIG.quickGenres.map(g => `<button class="chip${it.genre === g ? ' active' : ''}" data-up-genre="${esc(g)}" type="button">${esc(g)}</button>`).join('')}</div>
                                <details class="up-lyrics"${it.lrc ? ' open' : ''}>
                                    <summary>Lyrics <span class="muted">(optional — paste LRC for synced lyrics)</span></summary>
                                    <textarea data-f="lrc" rows="5" placeholder="[00:12.00] First line&#10;[00:17.50] Second line">${esc(it.lrc)}</textarea>
                                    <label class="btn btn-ghost btn-sm">Load .lrc file<input type="file" accept=".lrc,.txt" data-lrc-file hidden></label>
                                </details>
                                <div class="up-progress"><div style="width:${Math.round(it.progress * 100)}%"></div></div>
                                <div class="up-status">${upStatus(it)}</div>
                            </div>
                            ${it.status === 'ready' || it.status === 'error' || it.status === 'done' ? `<button class="icon-btn" data-up-remove aria-label="Remove"><i class="fas fa-xmark"></i></button>` : ''}
                        </div>`).join('')}
                </div>
                ${pending.length ? `
                    <div class="upload-actions">
                        <button class="btn btn-ghost" data-up-clear ${uploading ? 'disabled' : ''}>Clear list</button>
                        <button class="btn btn-primary" data-up-start ${uploading || !ready.length ? 'disabled' : ''}>
                            ${uploading ? '<i class="fas fa-circle-notch fa-spin"></i> Uploading…' : `Upload ${plural(ready.length, 'track')}`}
                        </button>
                    </div>` : ''}
            </div>`);

        const addFiles = files => {
            [...files].filter(f => f.type.startsWith('audio') || /\.(mp3|flac|wav|m4a|ogg)$/i.test(f.name)).forEach(file => {
                const g = guessFromFilename(file.name);
                pending.push({ id: ++upSeq, file, name: g.name, artist: g.artist, genre: CONFIG.quickGenres[0], lrc: '', status: 'ready', progress: 0 });
            });
            renderUpload(el);
        };

        const dz = root.querySelector('#dropzone');
        root.querySelector('#fileInput').addEventListener('change', e => addFiles(e.target.files));
        dz.addEventListener('dragover', e => { e.preventDefault(); dz.classList.add('over'); });
        dz.addEventListener('dragleave', () => dz.classList.remove('over'));
        dz.addEventListener('drop', e => { e.preventDefault(); dz.classList.remove('over'); if (!uploading) addFiles(e.dataTransfer.files); });

        const itemOf = node => pending.find(p => p.id === +node.closest('[data-up]').dataset.up);

        root.addEventListener('input', e => {
            const f = e.target.dataset.f;
            if (f) itemOf(e.target)[f] = e.target.value;
        });
        root.addEventListener('change', async e => {
            if (!e.target.matches('[data-lrc-file]') || !e.target.files[0]) return;
            const it = itemOf(e.target);
            it.lrc = await e.target.files[0].text();
            renderUpload(el);
        });
        root.addEventListener('click', e => {
            const g = e.target.closest('[data-up-genre]');
            if (g) { itemOf(g).genre = g.dataset.upGenre; renderUpload(el); return; }
            if (e.target.closest('[data-up-remove]')) {
                const it = itemOf(e.target);
                pending.splice(pending.indexOf(it), 1);
                renderUpload(el);
                return;
            }
            if (e.target.closest('[data-up-clear]')) { pending.length = 0; renderUpload(el); return; }
            if (e.target.closest('[data-up-start]')) startUploads(el);
        });
    }

    async function startUploads(el) {
        const queueList = pending.filter(p => p.status === 'ready' || p.status === 'error');
        if (queueList.some(p => !p.name.trim())) { UI.toast('Every track needs a title.', { error: true }); return; }
        uploading = true;
        const rerender = () => { if (App.route().startsWith('/upload')) renderUpload(el); };
        rerender();
        let ok = 0;
        for (const it of queueList) {
            try {
                it.status = 'uploading'; it.progress = 0; rerender();
                const fileUrl = await Store.uploadFile(it.file, p => {
                    it.progress = p;
                    const node = document.querySelector(`[data-up="${it.id}"]`);
                    if (node) {
                        node.querySelector('.up-progress div').style.width = `${Math.round(p * 100)}%`;
                        node.querySelector('.up-status').innerHTML = upStatus(it);
                    }
                });
                const artist = it.artist.trim() || 'Unknown Artist';
                const name = it.name.trim();
                const genre = (it.genre.trim() || 'UNCATEGORIZED').toUpperCase();
                it.status = 'artwork'; it.progress = 1; rerender();
                const coverUrl = (await Store.fetchCoverArt(name, artist)) || CONFIG.defaultCover;
                it.status = 'saving'; rerender();
                let trackId;
                try {
                    trackId = await Store.createTrack({ name, artist, genre, fileUrl, coverUrl, lrc: it.lrc.trim() });
                } catch (e) {
                    if (!it.lrc.trim()) throw e;
                    // Lyrics too long or attribute missing: save the song without them
                    trackId = await Store.createTrack({ name, artist, genre, fileUrl, coverUrl });
                    UI.toast(`“${name}” saved without lyrics (${e.message})`, { error: true, ms: 5000 });
                }
                it.trackId = trackId;
                it.status = 'done';
                ok++;
            } catch (e) {
                console.error('Upload failed:', e);
                it.status = 'error';
                it.error = e.message || 'Upload failed';
            }
            rerender();
        }
        uploading = false;
        rerender();
        if (ok) UI.toast(`Uploaded ${plural(ok, 'track')}`);
    }

    // ==========================================
    // ADMIN
    // ==========================================
    let adminTab = 'users';

    function admin(el) {
        App.setPageColor([80, 24, 30]);
        if (!Store.isAdmin()) {
            mountRoot(el, UI.empty('fa-shield-halved', 'Admins only', 'You don’t have access to this page.'));
            return;
        }
        const tracks = Store.tracks();
        const plays = tracks.reduce((s, t) => s + t.plays, 0);
        const root = mountRoot(el, `
            <div class="page-pad admin-page">
                <header class="page-head"><h1><i class="fas fa-shield-halved"></i> Admin</h1></header>
                <div class="stat-row">
                    <div class="stat"><strong>${num(tracks.length)}</strong><span>Tracks</span></div>
                    <div class="stat"><strong>${num(Store.artists().length)}</strong><span>Artists</span></div>
                    <div class="stat"><strong>${num(Store.playlists().length)}</strong><span>Playlists</span></div>
                    <div class="stat"><strong>${num(plays)}</strong><span>Total plays</span></div>
                </div>
                <div class="chips">
                    ${[['users', 'Users'], ['tracks', 'Tracks'], ['tools', 'Tools']].map(([k, l]) => `<button class="chip${adminTab === k ? ' active' : ''}" data-admin-tab="${k}">${l}</button>`).join('')}
                </div>
                <div id="adminBody"></div>
            </div>`);
        const body = root.querySelector('#adminBody');

        root.addEventListener('click', async e => {
            const tab = e.target.closest('[data-admin-tab]');
            if (tab) { adminTab = tab.dataset.adminTab; admin(el); return; }

            const grant = e.target.closest('[data-grant]');
            if (grant) {
                grant.disabled = true;
                try {
                    await Store.setUploadAccess(grant.dataset.grant, Date.now() + (+grant.dataset.hours) * 3600 * 1000);
                    UI.toast('Upload access granted');
                    renderUsers(body);
                } catch (err) { UI.toast(err.message, { error: true }); grant.disabled = false; }
                return;
            }
            const revoke = e.target.closest('[data-revoke]');
            if (revoke) {
                revoke.disabled = true;
                try {
                    await Store.setUploadAccess(revoke.dataset.revoke, null);
                    UI.toast('Upload access revoked');
                    renderUsers(body);
                } catch (err) { UI.toast(err.message, { error: true }); revoke.disabled = false; }
                return;
            }
            const edit = e.target.closest('[data-edit-track]');
            if (edit) { editTrack(edit.dataset.editTrack); return; }
            const del = e.target.closest('[data-del-track]');
            if (del) { App.deleteTrack(del.dataset.delTrack); return; }
            if (e.target.closest('[data-patch]')) runPatcher(body);
        });

        if (adminTab === 'users') renderUsers(body);
        else if (adminTab === 'tracks') renderAdminTracks(body);
        else renderTools(body);
    }

    async function renderUsers(body) {
        body.innerHTML = '<p class="muted"><i class="fas fa-circle-notch fa-spin"></i> Loading users…</p>';
        try {
            const users = await Store.listUsers();
            const now = Date.now();
            body.innerHTML = `
                <div class="admin-table">
                    <div class="at-head"><span>User</span><span>Role</span><span>Upload access</span><span></span></div>
                    ${users.map(u => {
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

    function renderAdminTracks(body) {
        const tracks = [...Store.tracks()].sort(SORTS.added.fn);
        body.innerHTML = `
            <label class="searchbox"><i class="fas fa-magnifying-glass"></i><input id="adminTrackFilter" type="search" placeholder="Filter tracks"></label>
            <div class="admin-table" id="adminTracks">
                <div class="at-head"><span>Track</span><span>Genre</span><span>Plays</span><span></span></div>
                ${tracks.map(t => `
                    <div class="at-row" data-search="${esc((t.name + ' ' + t.artist + ' ' + t.genre).toLowerCase())}">
                        <span class="at-user">${img(t.cover)}<span><strong>${esc(t.name)}</strong><small class="muted">${esc(t.artist)}</small></span></span>
                        <span>${esc(t.genre)}</span>
                        <span>${num(t.plays)}</span>
                        <span class="at-actions">
                            <button class="icon-btn" data-edit-track="${esc(t.id)}" title="Edit" aria-label="Edit"><i class="fas fa-pen"></i></button>
                            <button class="icon-btn danger" data-del-track="${esc(t.id)}" title="Delete" aria-label="Delete"><i class="fas fa-trash-can"></i></button>
                        </span>
                    </div>`).join('')}
            </div>`;
        body.querySelector('#adminTrackFilter').addEventListener('input', e => {
            const q = e.target.value.toLowerCase().trim();
            body.querySelectorAll('.at-row[data-search]').forEach(r => { r.hidden = q && !r.dataset.search.includes(q); });
        });
    }

    function renderTools(body) {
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

    // Each fixed cover re-renders the page, so the log lives outside the DOM.
    let patching = false;
    let patchLog = '';
    async function runPatcher(body) {
        if (patching) return;
        patching = true;
        patchLog = '';
        renderTools(body);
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
                        <label class="field"><span>Lyrics (LRC)</span><textarea id="etLrc" rows="6">${esc(t.lrc)}</textarea></label>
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
                            await Store.updateTrack(id, {
                                name: q('#etName'),
                                artist: q('#etArtist') || 'Unknown Artist',
                                genre: (q('#etGenre') || 'UNCATEGORIZED').toUpperCase(),
                                coverUrl: q('#etCover') || CONFIG.defaultCover,
                                rawLrcText: api.el.querySelector('#etLrc').value
                            });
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
                api.el.querySelector('#rematch').addEventListener('click', async e => {
                    e.target.disabled = true;
                    const url = await Store.fetchCoverArt(api.el.querySelector('#etName').value, api.el.querySelector('#etArtist').value);
                    e.target.disabled = false;
                    if (url) { coverInput.value = url; preview.src = url; } else UI.toast('No artwork found on iTunes', { error: true });
                });
            }
        });
    }

    return {
        home, setHomeGenre, search, library, libraryItems, liked, recent, all, playlist, artist, track, genre,
        queue, queueHTML, lyrics, upload, admin, editTrack
    };
})();
