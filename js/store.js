// ==========================================
// STORE.JS — Data layer
// ==========================================
// Talks to Appwrite (tracks, playlists, users) and keeps per-user
// local data (liked songs, recently played). Views never call Appwrite
// directly; they read from Store and listen for its events.

const Store = (() => {
    const DB = CONFIG.appwrite.databaseId;
    const COL = CONFIG.appwrite.collections;
    const SESSION_KEY = 'w41it_session';

    const state = {
        tracks: [],
        byId: new Map(),
        playlists: [],
        user: null,
        liked: [],          // track ids, newest first
        likedSet: new Set(),
        recent: [],         // track ids, newest first
        derived: null       // cached artists / genres
    };

    // ---------- tiny event bus ----------
    const listeners = {};
    function on(evt, fn) { (listeners[evt] = listeners[evt] || []).push(fn); }
    function emit(evt, data) {
        (listeners[evt] || []).forEach(fn => {
            try { fn(data); } catch (e) { console.error(`[Store:${evt}]`, e); }
        });
    }

    // ---------- per-user localStorage ----------
    const userKey = k => `w41it:${state.user ? state.user.username : 'guest'}:${k}`;
    function lsGet(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            return raw ? JSON.parse(raw) : fallback;
        } catch { return fallback; }
    }
    function lsSet(key, value) {
        try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* quota / private mode */ }
    }

    // ==========================================
    // MAPPING
    // ==========================================
    function cleanCover(raw) {
        if (!raw || raw === 'NULL' || typeof raw !== 'string') return CONFIG.defaultCover;
        if (raw.includes('placeholder')) return CONFIG.defaultCover;
        return raw;
    }

    // "A feat. B", "A & B", "A, B" -> ["A", "B"]
    function splitArtists(str) {
        const parts = String(str || '')
            .split(/\s+(?:feat\.?|ft\.?|featuring)\s+|\s*&\s*|\s*,\s*/i)
            .map(s => s.trim())
            .filter(Boolean);
        return parts.length ? parts : ['Unknown Artist'];
    }

    /** Apple's official 30-second previews stream from Apple, not from R2. */
    function isPreviewUrl(url) {
        try { return /(^|\.)itunes\.apple\.com$/.test(new URL(url).hostname); } catch { return false; }
    }

    function mapTrack(doc) {
        const artist = (doc.artist || 'Unknown Artist').trim();
        const genre = (doc.genre || '').trim().toUpperCase() || 'UNCATEGORIZED';
        return {
            id: doc.$id,
            name: (doc.name || 'Untitled').trim(),
            artist,
            artists: splitArtists(artist),
            genre,
            file: doc.fileUrl || '',
            preview: isPreviewUrl(doc.fileUrl),
            cover: cleanCover(doc.coverUrl),
            hasCover: cleanCover(doc.coverUrl) !== CONFIG.defaultCover,
            lrc: doc.rawLrcText || '',
            plays: doc.playCount || 0,
            createdAt: doc.$createdAt
        };
    }

    function mapPlaylist(doc) {
        return {
            id: doc.$id,
            name: doc.name || 'Untitled playlist',
            trackIds: Array.isArray(doc.trackIds) ? doc.trackIds : [],
            owner: doc.owner || 'unknown',
            createdAt: doc.$createdAt,
            updatedAt: doc.$updatedAt
        };
    }

    function indexTracks() {
        state.byId = new Map(state.tracks.map(t => [t.id, t]));
        state.derived = null;
    }

    // ==========================================
    // SESSION & AUTH
    // ==========================================
    async function ensureAppwriteSession() {
        try {
            await account.get();
        } catch {
            try { await account.createAnonymousSession(); }
            catch (e) { console.warn('Anonymous session failed:', e.message); }
        }
    }

    function setUser(doc) {
        state.user = {
            id: doc.$id || doc.id,
            username: doc.username,
            role: doc.role || 'user',
            uploadAccessUntil: doc.uploadAccessUntil || null,
            forceChange: !!doc.forceChange
        };
        state.liked = lsGet(userKey('liked'), []);
        state.likedSet = new Set(state.liked);
        state.recent = lsGet(userKey('recent'), []);
    }

    function saveSession(expires) {
        const u = state.user;
        lsSet(SESSION_KEY, {
            username: u.username,
            role: u.role,
            id: u.id,
            uploadAccessUntil: u.uploadAccessUntil,
            expires: expires || Date.now() + CONFIG.sessionHours * 3600 * 1000
        });
    }

    /** Restores a saved browser session. Returns true if one was valid. */
    function restoreSession() {
        const s = lsGet(SESSION_KEY, null);
        if (!s || !s.username || !s.expires || Date.now() > s.expires) {
            localStorage.removeItem(SESSION_KEY);
            return false;
        }
        setUser({ id: s.id, username: s.username, role: s.role, uploadAccessUntil: s.uploadAccessUntil });
        state.sessionExpires = s.expires;
        return true;
    }

    /** Re-reads the user document so role/upload changes made by an admin apply. */
    async function refreshUser() {
        if (!state.user) return false;
        try {
            const doc = await databases.getDocument(DB, COL.users, state.user.id);
            setUser(doc);
            saveSession(state.sessionExpires);
            return true;
        } catch (e) {
            if (e.code === 404) return false; // account deleted
            return true; // network hiccup: keep the cached session
        }
    }

    async function login(username, password) {
        await ensureAppwriteSession();
        const res = await databases.listDocuments(DB, COL.users, [
            Query.equal('username', username),
            Query.limit(1)
        ]);
        const doc = res.documents[0];
        if (!doc || doc.password !== password) throw new Error('Incorrect username or password.');
        setUser(doc);
        state.sessionExpires = Date.now() + CONFIG.sessionHours * 3600 * 1000;
        saveSession(state.sessionExpires);
        return state.user;
    }

    function logout() {
        localStorage.removeItem(SESSION_KEY);
        localStorage.removeItem('w41it:player');
        location.hash = '';
        location.reload();
    }

    async function changePassword(newPassword) {
        await databases.updateDocument(DB, COL.users, state.user.id, {
            password: newPassword,
            forceChange: false
        });
        state.user.forceChange = false;
    }

    const isAdmin = () => !!state.user && state.user.role === 'admin';
    const canUpload = () => isAdmin() || (!!state.user && !!state.user.uploadAccessUntil && Date.now() < state.user.uploadAccessUntil);

    // ==========================================
    // TRACKS
    // ==========================================
    async function loadTracks() {
        const docs = [];
        let cursor = null;
        // Paginate so the library isn't capped at one page.
        for (let page = 0; page < 50; page++) {
            const q = [Query.orderAsc('$createdAt'), Query.limit(100)];
            if (cursor) q.push(Query.cursorAfter(cursor));
            const res = await databases.listDocuments(DB, COL.tracks, q);
            docs.push(...res.documents);
            if (res.documents.length < 100) break;
            cursor = res.documents[res.documents.length - 1].$id;
        }
        state.tracks = docs.map(mapTrack);
        indexTracks();
        emit('tracks');
    }

    async function incrementPlays(id) {
        const t = state.byId.get(id);
        if (!t) return;
        t.plays += 1;
        state.derived = null;
        try {
            await databases.updateDocument(DB, COL.tracks, id, { playCount: t.plays });
        } catch (e) {
            console.warn('Play count update failed:', e.message);
        }
    }

    async function deleteTrack(id) {
        await databases.deleteDocument(DB, COL.tracks, id);
        state.tracks = state.tracks.filter(t => t.id !== id);
        indexTracks();
        emit('tracks');
    }

    async function updateTrack(id, patch) {
        const doc = await databases.updateDocument(DB, COL.tracks, id, patch);
        const idx = state.tracks.findIndex(t => t.id === id);
        if (idx > -1) state.tracks[idx] = mapTrack(doc);
        indexTracks();
        emit('tracks');
    }

    async function createTrack({ name, artist, genre, fileUrl, coverUrl, lrc }) {
        const data = { name, artist, genre, fileUrl, coverUrl };
        if (lrc) data.rawLrcText = lrc;
        const doc = await databases.createDocument(DB, COL.tracks, ID.unique(), data);
        state.tracks.push(mapTrack(doc));
        indexTracks();
        emit('tracks');
        return doc.$id;
    }

    /** PUTs the raw file to the Cloudflare Worker. Resolves with the public file URL. */
    function uploadFile(file, onProgress) {
        return new Promise((resolve, reject) => {
            const safeName = encodeURIComponent(file.name.replace(/\s+/g, '_'));
            const xhr = new XMLHttpRequest();
            xhr.open('PUT', `${CONFIG.uploadWorkerUrl}/${safeName}?t=${Date.now()}`);
            xhr.setRequestHeader('Content-Type', file.type || 'audio/mpeg');
            xhr.upload.onprogress = e => { if (e.lengthComputable && onProgress) onProgress(e.loaded / e.total); };
            xhr.onload = () => {
                if (xhr.status < 200 || xhr.status >= 300) return reject(new Error(`Upload failed (${xhr.status})`));
                try {
                    const data = JSON.parse(xhr.responseText);
                    if (!data.fileUrl) throw new Error('Worker did not return a fileUrl');
                    resolve(data.fileUrl);
                } catch (e) { reject(e); }
            };
            xhr.onerror = () => reject(new Error('Network error during upload'));
            xhr.timeout = 180000;
            xhr.ontimeout = () => reject(new Error('Upload timed out; check R2 before retrying.'));
            xhr.onabort = () => reject(new Error('Upload cancelled.'));
            xhr.send(file);
        });
    }

    // ==========================================
    // PLAYLISTS
    // ==========================================
    async function loadPlaylists() {
        const q = [Query.limit(100)];
        if (!isAdmin()) q.push(Query.equal('owner', state.user.username));
        const res = await databases.listDocuments(DB, COL.playlists, q);
        state.playlists = res.documents.map(mapPlaylist);
        emit('playlists');
    }

    async function createPlaylist(name, trackIds = []) {
        const doc = await databases.createDocument(DB, COL.playlists, ID.unique(), {
            name, trackIds, owner: state.user.username
        });
        const pl = mapPlaylist(doc);
        state.playlists.push(pl);
        emit('playlists');
        return pl;
    }

    async function updatePlaylist(id, patch) {
        const doc = await databases.updateDocument(DB, COL.playlists, id, patch);
        const idx = state.playlists.findIndex(p => p.id === id);
        if (idx > -1) state.playlists[idx] = mapPlaylist(doc);
        emit('playlists');
    }

    async function deletePlaylist(id) {
        await databases.deleteDocument(DB, COL.playlists, id);
        state.playlists = state.playlists.filter(p => p.id !== id);
        emit('playlists');
    }

    async function addToPlaylist(id, trackIds) {
        const pl = playlist(id);
        if (!pl) return 0;
        const fresh = trackIds.filter(t => !pl.trackIds.includes(t));
        if (!fresh.length) return 0;
        await updatePlaylist(id, { trackIds: [...pl.trackIds, ...fresh] });
        return fresh.length;
    }

    async function removeFromPlaylist(id, trackId) {
        const pl = playlist(id);
        if (!pl) return;
        await updatePlaylist(id, { trackIds: pl.trackIds.filter(t => t !== trackId) });
    }

    const playlist = id => state.playlists.find(p => p.id === id) || null;
    const isOwner = pl => !!pl && !!state.user && pl.owner === state.user.username;
    const playlistTracks = pl => pl.trackIds.map(id => state.byId.get(id)).filter(Boolean);
    const myPlaylists = () => state.playlists.filter(isOwner);

    // ==========================================
    // LIKES & HISTORY (local to this browser)
    // ==========================================
    function toggleLike(id) {
        if (state.likedSet.has(id)) {
            state.likedSet.delete(id);
            state.liked = state.liked.filter(x => x !== id);
        } else {
            state.likedSet.add(id);
            state.liked.unshift(id);
        }
        lsSet(userKey('liked'), state.liked);
        emit('likes', id);
        return state.likedSet.has(id);
    }

    function pushRecent(id) {
        state.recent = [id, ...state.recent.filter(x => x !== id)].slice(0, 50);
        lsSet(userKey('recent'), state.recent);
        emit('recent');
    }

    // ==========================================
    // DERIVED DATA: ARTISTS & GENRES
    // ==========================================
    function derive() {
        if (state.derived) return state.derived;
        const artists = new Map();
        const genres = new Map();

        state.tracks.forEach(t => {
            t.artists.forEach(name => {
                const key = name.toLowerCase();
                let a = artists.get(key);
                if (!a) {
                    a = { key, name, plays: 0, tracks: [], genres: new Map(), cover: null };
                    artists.set(key, a);
                }
                a.tracks.push(t);
                a.plays += t.plays;
                a.genres.set(t.genre, (a.genres.get(t.genre) || 0) + 1);
                if (!a.cover && t.hasCover) a.cover = t.cover;
            });

            let g = genres.get(t.genre);
            if (!g) {
                g = { key: t.genre, name: t.genre, plays: 0, tracks: [] };
                genres.set(t.genre, g);
            }
            g.tracks.push(t);
            g.plays += t.plays;
        });

        artists.forEach(a => {
            a.cover = a.cover || CONFIG.defaultCover;
            a.tracks.sort((x, y) => y.plays - x.plays);
            a.topGenre = [...a.genres.entries()].sort((x, y) => y[1] - x[1])[0]?.[0] || '';
        });

        state.derived = {
            artists: [...artists.values()].sort((a, b) => b.plays - a.plays || b.tracks.length - a.tracks.length),
            artistMap: artists,
            genres: [...genres.values()].sort((a, b) => b.tracks.length - a.tracks.length)
        };
        return state.derived;
    }

    const artists = () => derive().artists;
    const artist = key => derive().artistMap.get(String(key).toLowerCase()) || null;
    const genres = () => derive().genres;
    const genre = key => derive().genres.find(g => g.key === String(key).toUpperCase()) || null;

    function trending(limit = 12) {
        return [...state.tracks].sort((a, b) => b.plays - a.plays).slice(0, limit);
    }

    function newest(limit = 12) {
        return [...state.tracks].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')).slice(0, limit);
    }

    /** Artists sharing the most genres with the given artist. */
    function relatedArtists(key, limit = 8) {
        const a = artist(key);
        if (!a) return [];
        return artists()
            .filter(o => o.key !== a.key)
            .map(o => {
                let score = 0;
                a.genres.forEach((n, g) => { if (o.genres.has(g)) score += Math.min(n, o.genres.get(g)); });
                return { o, score };
            })
            .filter(x => x.score > 0)
            .sort((x, y) => y.score - x.score || y.o.plays - x.o.plays)
            .slice(0, limit)
            .map(x => x.o);
    }

    // ==========================================
    // SEARCH
    // ==========================================
    function norm(s) {
        return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    }

    function score(text, q) {
        const t = norm(text);
        if (!t || !q) return 0;
        if (t === q) return 100;
        if (t.startsWith(q)) return 60;
        if (t.split(/\s+/).some(w => w.startsWith(q))) return 40;
        if (t.includes(q)) return 20;
        return 0;
    }

    function search(query) {
        const q = norm(query.trim());
        if (!q) return null;

        const tracks = state.tracks
            .map(t => ({ t, s: Math.max(score(t.name, q) * 1.2, score(t.artist, q), score(t.genre, q) * 0.5) + Math.log10(t.plays + 1) }))
            .filter(x => x.s > 1)
            .sort((a, b) => b.s - a.s)
            .map(x => x.t);

        const artistHits = artists()
            .map(a => ({ a, s: score(a.name, q) + Math.log10(a.plays + 1) }))
            .filter(x => x.s > 1)
            .sort((a, b) => b.s - a.s)
            .map(x => x.a);

        const playlistHits = state.playlists.filter(p => score(p.name, q) > 0);
        const genreHits = genres().filter(g => score(g.name, q) > 0);

        // Top result: whichever single hit scores best
        let top = null;
        const bestTrack = tracks[0];
        const bestArtist = artistHits[0];
        if (bestArtist && (!bestTrack || score(bestArtist.name, q) >= score(bestTrack.name, q))) {
            top = { type: 'artist', item: bestArtist };
        } else if (bestTrack) {
            top = { type: 'track', item: bestTrack };
        }

        return { tracks, artists: artistHits, playlists: playlistHits, genres: genreHits, top };
    }

    // ==========================================
    // ARTWORK (iTunes Search API)
    // ==========================================
    function scrubTitle(name) {
        return String(name)
            .replace(/\.[^/.]+$/, '')
            .replace(/_Audio_.*/ig, '')
            .replace(/_Official.*/ig, '')
            .replace(/_Visualizer.*/ig, '')
            .replace(/\b(official|music video|lyric video|lyrics|audio|mv|hd|4k)\b/ig, '')
            .replace(/_/g, ' ')
            .replace(/\(.*?\)/g, '')
            .replace(/\[.*?\]/g, '')
            .replace(/-\d+/g, '')
            .replace(/\s{2,}/g, ' ')
            .trim();
    }

    async function itunes(term, entity) {
        const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=${entity}&limit=1`);
        const data = await res.json();
        return data.results && data.results[0];
    }

    async function fetchCoverArt(trackName, artistName) {
        try {
            const artistTerm = /unknown/i.test(artistName) ? '' : artistName;
            const title = scrubTitle(trackName);
            let hit = await itunes(`${title} ${artistTerm}`.trim(), 'song');
            if (!hit && artistTerm) {
                const primary = splitArtists(artistTerm)[0];
                if (primary !== artistTerm) hit = await itunes(`${title} ${primary}`, 'song');
            }
            return hit && hit.artworkUrl100 ? hit.artworkUrl100.replace('100x100bb', '600x600bb') : null;
        } catch (e) {
            console.warn('Cover lookup failed:', e.message);
            return null;
        }
    }

    // Artist images are cached in localStorage and fetched two at a time,
    // so the home page doesn't fire 20 iTunes requests on every visit.
    const IMG_KEY = 'w41it:artistImg';
    const imgCache = lsGet(IMG_KEY, {});
    const imgPending = new Map();
    const imgQueue = [];
    let imgActive = 0;

    async function lookupArtistImage(name) {
        const primary = splitArtists(name)[0];
        const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(primary)}&entity=musicArtist&limit=1`);
        const data = await res.json();
        const hit = data.results && data.results[0];
        if (!hit || !hit.artistId) return null;
        const albums = await (await fetch(`https://itunes.apple.com/lookup?id=${hit.artistId}&entity=album&limit=1`)).json();
        const album = albums.results && albums.results[1];
        return album && album.artworkUrl100 ? album.artworkUrl100.replace('100x100bb', '600x600bb') : null;
    }

    function pumpImages() {
        while (imgActive < 2 && imgQueue.length) {
            const job = imgQueue.shift();
            imgActive++;
            lookupArtistImage(job.name)
                .catch(() => null)
                .then(url => {
                    imgCache[job.key] = { url, t: Date.now() };
                    lsSet(IMG_KEY, imgCache);
                    job.resolve(url);
                })
                .finally(() => {
                    imgActive--;
                    imgPending.delete(job.key);
                    setTimeout(pumpImages, 300);
                });
        }
    }

    function artistImage(name) {
        const key = String(name).toLowerCase();
        const hit = imgCache[key];
        // Misses are retried after a day
        if (hit && (hit.url || Date.now() - hit.t < 864e5)) return Promise.resolve(hit.url);
        if (imgPending.has(key)) return imgPending.get(key);
        const p = new Promise(resolve => imgQueue.push({ name, key, resolve }));
        imgPending.set(key, p);
        pumpImages();
        return p;
    }

    // ==========================================
    // ADMIN
    // ==========================================
    async function listUsers() {
        const res = await databases.listDocuments(DB, COL.users, [Query.limit(100)]);
        return res.documents;
    }

    async function setUploadAccess(userId, untilMs) {
        await databases.updateDocument(DB, COL.users, userId, { uploadAccessUntil: untilMs });
    }

    /** Re-matches artwork for tracks without an Apple cover. */
    async function patchMissingCovers(onLog) {
        const targets = state.tracks.filter(t => !t.hasCover || !t.cover.includes('mzstatic.com'));
        let fixed = 0;
        for (let i = 0; i < targets.length; i++) {
            const t = targets[i];
            onLog && onLog(`[${i + 1}/${targets.length}] ${t.name}`);
            const url = await fetchCoverArt(t.name, t.artist);
            if (url) {
                await updateTrack(t.id, { coverUrl: url });
                fixed++;
                onLog && onLog(`   ✓ matched`);
            } else {
                onLog && onLog(`   – no match`);
            }
            await new Promise(r => setTimeout(r, 2500)); // be polite to Apple's rate limit
        }
        return { fixed, total: targets.length };
    }

    // ==========================================
    // R2 STORAGE REPORT
    // ==========================================
    // Two sources:
    //  1. The Worker's /__stats endpoint (exact bucket total, includes files
    //     left behind by deleted tracks) — only if you've deployed it.
    //  2. A size check of every track file in the database (always works,
    //     reads headers only, and finds files that no longer load).
    const STORAGE_KEY = 'w41it:storageReport';

    async function workerStats() {
        const ctl = new AbortController();
        const timer = setTimeout(() => ctl.abort(), 8000);
        try {
            const res = await fetch(`${CONFIG.uploadWorkerUrl}${CONFIG.r2.statsPath}`, { signal: ctl.signal, cache: 'no-store' });
            if (!res.ok) throw new Error(`Worker answered ${res.status}`);
            const data = await res.json();
            if (typeof data.bytes !== 'number') throw new Error('Worker has no stats endpoint yet');
            return data;
        } finally {
            clearTimeout(timer);
        }
    }

    /** File size from headers only; never downloads the song. */
    async function fileSize(url) {
        const ctl = new AbortController();
        const timer = setTimeout(() => ctl.abort(), 12000);
        try {
            try {
                const head = await fetch(url, { method: 'HEAD', signal: ctl.signal, cache: 'no-store' });
                const len = +head.headers.get('content-length');
                if (head.ok && len > 0) return len;
            } catch { /* HEAD not allowed: fall back to a 1-byte ranged GET */ }
            const res = await fetch(url, { headers: { Range: 'bytes=0-0' }, signal: ctl.signal, cache: 'no-store' });
            if (!res.ok) return null;
            const range = res.headers.get('content-range'); // "bytes 0-0/12345678"
            let size = range ? +range.split('/')[1] : 0;
            if (!size && res.status === 200) size = +res.headers.get('content-length');
            return size > 0 ? size : null;
        } catch {
            return null;
        } finally {
            clearTimeout(timer);
            ctl.abort(); // stop any body download once we have the headers
        }
    }

    const extOf = url => {
        const m = String(url).split('?')[0].match(/\.([a-z0-9]{2,5})$/i);
        return m ? m[1].toLowerCase() : 'other';
    };

    async function scanTrackFiles(onProgress) {
        const tracks = state.tracks.filter(t => t.file && !t.preview); // previews use no R2 space
        const results = [];
        let done = 0, next = 0;
        const worker = async () => {
            while (next < tracks.length) {
                const t = tracks[next++];
                const bytes = await fileSize(t.file);
                results.push({ id: t.id, bytes, ext: extOf(t.file) });
                done++;
                if (onProgress) onProgress(done, tracks.length);
            }
        };
        await Promise.all(Array.from({ length: Math.min(6, tracks.length || 1) }, worker));
        const ok = results.filter(r => r.bytes);
        const byType = {};
        ok.forEach(r => {
            const b = byType[r.ext] || (byType[r.ext] = { count: 0, bytes: 0 });
            b.count++; b.bytes += r.bytes;
        });
        return {
            bytes: ok.reduce((s, r) => s + r.bytes, 0),
            count: ok.length,
            byType,
            largest: [...ok].sort((a, b) => b.bytes - a.bytes).slice(0, 10).map(r => ({ id: r.id, bytes: r.bytes })),
            unreachable: results.filter(r => !r.bytes).map(r => r.id)
        };
    }

    async function storageReport(onProgress) {
        const [worker, scan] = await Promise.all([
            workerStats().catch(e => ({ error: e.name === 'AbortError' ? 'Worker timed out' : e.message })),
            scanTrackFiles(onProgress)
        ]);
        const exact = !worker.error;
        const report = {
            at: Date.now(),
            source: exact ? 'worker' : 'scan',
            workerError: worker.error || null,
            bytes: exact ? worker.bytes : scan.bytes,
            objects: exact ? worker.objects : scan.count,
            byType: exact && worker.byType ? worker.byType : scan.byType,
            trackedBytes: scan.bytes,
            trackedFiles: scan.count,
            largest: scan.largest,
            unreachable: scan.unreachable
        };
        lsSet(STORAGE_KEY, report);
        return report;
    }

    const cachedStorageReport = () => lsGet(STORAGE_KEY, null);

    // ==========================================
    // LYRICS LOOKUP (LRCLIB)
    // ==========================================
    async function searchLyrics(trackName, artistName) {
        const q = new URLSearchParams({ track_name: scrubTitle(trackName) });
        if (artistName && !/unknown/i.test(artistName)) q.set('artist_name', splitArtists(artistName)[0]);
        const res = await fetch(`${CONFIG.lyricsApi}/search?${q}`);
        if (!res.ok) throw new Error(`Lyrics search failed (${res.status})`);
        const list = await res.json();
        return (Array.isArray(list) ? list : []).slice(0, 8).map(r => ({
            id: r.id,
            track: r.trackName,
            artist: r.artistName,
            album: r.albumName,
            duration: r.duration,
            synced: r.syncedLyrics || '',
            plain: r.plainLyrics || ''
        }));
    }

    async function saveLyrics(id, text) {
        await updateTrack(id, { rawLrcText: text });
        emit('lyrics', id);
    }

    // ==========================================
    // CATALOGUE IMPORT (Apple iTunes Search API)
    // Apple supplies metadata; full audio must be supplied separately.
    // ==========================================
    // "Baby (feat. Ludacris)" and "Baby" are the same song; "Sorry (Remix)" is not.
    const songKey = (name, artist) => {
        const title = String(name)
            .replace(/[([]\s*(feat\.?|ft\.?|with|featuring)\s[^)\]]*[)\]]/gi, '')
            .replace(/\s+-\s+(single|radio edit|remaster(ed)?( \d{4})?)$/i, '');
        return `${title}|${splitArtists(artist)[0]}`.toLowerCase().replace(/[^\p{L}\p{N}|]+/gu, '');
    };

    async function searchCatalog(term, { country = 'us', artistOnly = true, limit = 100 } = {}) {
        const q = new URLSearchParams({ term, entity: 'song', limit: String(limit), country });
        if (artistOnly) q.set('attribute', 'artistTerm');
        const res = await fetch(`https://itunes.apple.com/search?${q}`);
        if (!res.ok) throw new Error(res.status === 403 || res.status === 429 ? 'Apple is limiting searches right now. Wait a minute and try again.' : `Apple search failed (${res.status})`);
        const data = await res.json();
        const have = new Map(state.tracks.map(t => [songKey(t.name, t.artist), t.id]));
        const seen = new Set();
        const out = [];
        for (const r of data.results || []) {
            if (r.kind !== 'song' || !r.trackName) continue;
            const key = songKey(r.trackName, r.artistName);
            if (seen.has(key)) continue; // same song on a single, album and deluxe edition
            seen.add(key);
            out.push({
                key,
                appleId: r.trackId,
                name: r.trackName,
                artist: r.artistName,
                album: r.collectionName || '',
                genre: (r.primaryGenreName || '').toUpperCase() || 'UNCATEGORIZED',
                cover: r.artworkUrl100 ? r.artworkUrl100.replace('100x100bb', '600x600bb') : CONFIG.defaultCover,
                thumb: r.artworkUrl100 || CONFIG.defaultCover,
                preview: r.previewUrl || '',
                duration: r.trackTimeMillis ? r.trackTimeMillis / 1000 : 0,
                year: r.releaseDate ? r.releaseDate.slice(0, 4) : '',
                explicit: r.trackExplicitness === 'explicit',
                existingId: have.get(key) || null
            });
        }
        return out;
    }

    const MAX_AUDIO_BYTES = 50 * 1024 * 1024;
    function authorizedAudioUrl(raw) {
        const u = new URL(raw);
        if (u.protocol !== 'https:' || u.username || u.password) throw new Error('Use a direct HTTPS audio URL.');
        if (/(^|\.)(apple\.com|mzstatic\.com)$/.test(u.hostname)) throw new Error('Apple links are not full-audio download sources.');
        return u.href;
    }
    async function sourceFile(source, title) {
        if (source instanceof File) return source;
        const url = authorizedAudioUrl(source);
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 120000);
        try {
            const response = await fetch(url, { signal: controller.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
            if (!response.ok) throw new Error(`Audio download failed (${response.status}).`);
            authorizedAudioUrl(response.url || url);
            const type = (response.headers.get('content-type') || '').split(';')[0];
            if (type && !type.startsWith('audio/') && !['application/octet-stream','application/ogg','video/mp4'].includes(type)) throw new Error('URL must return an audio file, not a web page.');
            if (+response.headers.get('content-length') > MAX_AUDIO_BYTES) throw new Error('Audio exceeds 50 MB.');
            const reader = response.body.getReader();
            const chunks = []; let total = 0;
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                total += value.byteLength;
                if (total > MAX_AUDIO_BYTES) { await reader.cancel(); throw new Error('Audio exceeds 50 MB.'); }
                chunks.push(value);
            }
            const ext = new URL(response.url || url).pathname.match(/\.(mp3|m4a|aac|wav|flac|ogg|opus|webm)$/i)?.[0] || ({'audio/mpeg':'.mp3','audio/mp4':'.m4a','audio/wav':'.wav','audio/flac':'.flac','audio/ogg':'.ogg','audio/aac':'.aac','audio/webm':'.webm','audio/x-wav':'.wav','audio/x-flac':'.flac','application/ogg':'.ogg','video/mp4':'.m4a'}[type]) || '.audio';
            return new File(chunks, `${title}${ext}`, { type });
        } catch (e) {
            if (e.name === 'AbortError') throw new Error('Audio download timed out.');
            if (e instanceof TypeError) throw new Error('Audio URL could not be fetched (network or CORS). Download an authorized file and select it locally instead.');
            throw e;
        } finally { clearTimeout(timer); controller.abort(); }
    }

    function audioDuration(file) {
        return new Promise((resolve, reject) => {
            const audio = new Audio();
            const url = URL.createObjectURL(file);
            const timer = setTimeout(() => finish(new Error('Audio metadata timed out.')), 15000);
            function finish(error, duration) {
                clearTimeout(timer); audio.onloadedmetadata = audio.onerror = null;
                audio.removeAttribute('src'); audio.load(); URL.revokeObjectURL(url);
                error ? reject(error) : resolve(duration);
            }
            audio.preload = 'metadata';
            audio.onloadedmetadata = () => Number.isFinite(audio.duration) && audio.duration > 0 ? finish(null, audio.duration) : finish(new Error('Audio duration is unavailable.'));
            audio.onerror = () => finish(new Error('Invalid or unsupported audio format.'));
            audio.src = url;
        });
    }
    function validateFullDuration(duration, expected = 0) {
        if (!Number.isFinite(duration) || duration <= 35) throw new Error('Audio is 35 seconds or shorter; a full song is required.');
        if (expected > 35 && Math.abs(duration - expected) > Math.max(15, expected * 0.15)) throw new Error(`Audio length (${Math.round(duration)}s) does not match catalogue (${Math.round(expected)}s). Check the recording/version.`);
    }
    async function uploadFullAudio(source, title, expected = 0, onProgress = () => {}) {
        if (!isAdmin()) throw new Error('Admin access required.');
        onProgress('Reading audio…');
        const file = await sourceFile(source, title);
        if (!file.size || file.size > MAX_AUDIO_BYTES) throw new Error('Select a nonempty audio file up to 50 MB.');
        const duration = await audioDuration(file);
        validateFullDuration(duration, expected);
        const ext = file.name.match(/\.[a-z0-9]{2,5}$/i)?.[0] || '.audio';
        const unique = new File([file], `${ID.unique()}${ext}`, { type: file.type || 'application/octet-stream' });
        onProgress(`Uploading ${Math.round(duration)}s · ${(file.size / 1048576).toFixed(1)} MB…`);
        const fileUrl = await uploadFile(unique, p => onProgress(`Uploading ${Math.round(p * 100)}% · ${(file.size / 1048576).toFixed(1)} MB`));
        const parsed = new URL(fileUrl);
        if (parsed.protocol !== 'https:' || isPreviewUrl(fileUrl)) throw new Error('Worker returned an invalid audio URL.');
        return { fileUrl, duration, bytes: file.size };
    }

    async function importCatalog(items, onProgress = () => {}) {
        if (!isAdmin()) throw new Error('Admin access required.');
        let added = 0, upgraded = 0, skipped = 0;
        const failed = [], completed = [];
        for (let i = 0; i < items.length; i++) {
            const it = items[i];
            let uploaded;
            try {
                const matches = state.tracks.filter(t => songKey(t.name, t.artist) === it.key);
                if (matches.some(t => t.file && !t.preview)) { skipped++; completed.push(it.key); continue; }
                if (matches.length > 1) throw new Error('Multiple matching library records. Upgrade the intended track from Admin → Tracks.');
                if (!it.source) throw new Error('No full audio source selected.');
                uploaded = await uploadFullAudio(it.source, it.name, it.duration, status => onProgress(i, items.length, status));
                onProgress(i, items.length, 'Saving to Appwrite…');
                if (matches.length) {
                    await updateTrack(matches[0].id, { fileUrl: uploaded.fileUrl });
                    upgraded++;
                } else {
                    await createTrack({ name: it.name, artist: it.artist, genre: it.genre, fileUrl: uploaded.fileUrl, coverUrl: it.cover });
                    added++;
                }
                completed.push(it.key);
            } catch (e) {
                failed.push({ key: it.key, name: it.name, error: e.message + (uploaded ? ` (Audio uploaded; database save failed. Check R2 for ${uploaded.fileUrl} before retrying.)` : '') });
            } finally { onProgress(i + 1, items.length, ''); }
        }
        return { added, upgraded, skipped, failed, completed };
    }

    return {
        on, emit,
        // session
        ensureAppwriteSession, restoreSession, refreshUser, login, logout, changePassword,
        user: () => state.user, isAdmin, canUpload,
        // tracks
        loadTracks, tracks: () => state.tracks, track: id => state.byId.get(id) || null,
        incrementPlays, deleteTrack, updateTrack, createTrack, uploadFile, fetchCoverArt, scrubTitle, splitArtists,
        searchCatalog, importCatalog, songKey, uploadFullAudio, audioDuration, validateFullDuration,
        trending, newest,
        // playlists
        loadPlaylists, playlists: () => state.playlists, playlist, myPlaylists, isOwner, playlistTracks,
        createPlaylist, updatePlaylist, deletePlaylist, addToPlaylist, removeFromPlaylist,
        // likes & history
        toggleLike, isLiked: id => state.likedSet.has(id),
        liked: () => state.liked.map(id => state.byId.get(id)).filter(Boolean),
        pushRecent, recent: () => state.recent.map(id => state.byId.get(id)).filter(Boolean),
        // derived
        artists, artist, genres, genre, relatedArtists, artistImage,
        search,
        // admin
        listUsers, setUploadAccess, patchMissingCovers,
        storageReport, cachedStorageReport, searchLyrics, saveLyrics
    };
})();
