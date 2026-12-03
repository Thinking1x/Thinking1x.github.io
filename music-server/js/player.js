// ==========================================
// PLAYER.JS — Audio engine, queue, lyrics sync & visualizer
// ==========================================
//
// Queue model (same as Spotify):
//   context  = the list you started playing from (playlist, artist, album...)
//   order    = context ids in play order (shuffled once, so no repeats)
//   manual   = songs added with "Add to queue" / "Play next"; these play
//              before the context continues.

const audioEl = document.getElementById('audio');

// ==========================================
// VISUALIZER (only created when the user turns it on)
// ==========================================
const Viz = (() => {
    const PREF = 'w41it:viz';
    const isTouch = matchMedia('(pointer: coarse)').matches;
    // Web Audio routing can stop background playback on phones, so default off there.
    let enabled = localStorage.getItem(PREF) === null ? !isTouch : localStorage.getItem(PREF) === 'true';
    let ctx, analyser, data, raf = null, canvas, g;

    function ensure() {
        if (ctx) return true;
        try {
            const AC = window.AudioContext || window.webkitAudioContext;
            ctx = new AC();
            const src = ctx.createMediaElementSource(audioEl);
            analyser = ctx.createAnalyser();
            analyser.fftSize = 256;
            analyser.smoothingTimeConstant = 0.82;
            src.connect(analyser);
            analyser.connect(ctx.destination);
            data = new Uint8Array(analyser.frequencyBinCount);
            return true;
        } catch (e) {
            console.warn('Visualizer unavailable:', e.message);
            return false;
        }
    }

    function resume() { if (ctx && ctx.state === 'suspended') ctx.resume(); }

    function resize() {
        if (!canvas) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = canvas.clientWidth * dpr;
        canvas.height = canvas.clientHeight * dpr;
    }

    function draw() {
        raf = requestAnimationFrame(draw);
        if (!g) return;
        const W = canvas.width, H = canvas.height;
        g.clearRect(0, 0, W, H);
        analyser.getByteFrequencyData(data);
        const bars = 64;
        const gap = W / bars * 0.35;
        const bw = W / bars - gap;
        for (let i = 0; i < bars; i++) {
            // weight towards the musical range, mirror from the centre
            const v = data[Math.floor((Math.abs(i - bars / 2) / (bars / 2)) * data.length * 0.7)] / 255;
            const h = Math.max(2, v * v * H * 0.8);
            g.fillStyle = `rgba(255,255,255,${0.05 + v * 0.2})`;
            g.beginPath();
            g.roundRect(i * (bw + gap) + gap / 2, H - h, bw, h, bw / 2);
            g.fill();
        }
    }

    function start(canvasEl) {
        if (!enabled || raf) return;
        if (!ensure()) return;
        resume();
        canvas = canvasEl;
        g = canvas.getContext('2d');
        resize();
        window.addEventListener('resize', resize);
        draw();
    }

    function stop() {
        if (raf) cancelAnimationFrame(raf);
        raf = null;
        window.removeEventListener('resize', resize);
        if (g && canvas) g.clearRect(0, 0, canvas.width, canvas.height);
    }

    function setEnabled(on, canvasEl) {
        enabled = on;
        localStorage.setItem(PREF, String(on));
        if (on && canvasEl) start(canvasEl); else stop();
    }

    return { start, stop, resume, setEnabled, isEnabled: () => enabled };
})();

// ==========================================
// LYRICS (LRC parsing + synced highlighting)
// ==========================================
const Lyrics = (() => {
    let lines = [];
    let synced = false;
    let hasTrack = false;
    let active = -1;
    const mounts = new Map(); // element -> scroller

    function parse(text) {
        const tag = /\[(\d{1,2}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g;
        const timed = [];
        const plain = [];
        String(text || '').split(/\r?\n/).forEach(raw => {
            const times = [];
            let m;
            tag.lastIndex = 0;
            while ((m = tag.exec(raw))) {
                times.push(+m[1] * 60 + +m[2] + (m[3] ? +m[3].padEnd(3, '0') / 1000 : 0));
            }
            const words = raw.replace(tag, '').trim();
            if (times.length) times.forEach(t => timed.push({ time: t, text: words || '♪' }));
            else if (words && !/^\[[a-z]+:.*\]$/i.test(words)) plain.push({ text: words });
        });
        if (timed.length) return { lines: timed.sort((a, b) => a.time - b.time), synced: true };
        return { lines: plain, synced: false };
    }

    function setTrack(track) {
        hasTrack = !!track;
        const parsed = parse(track ? track.lrc : '');
        lines = parsed.lines;
        synced = parsed.synced;
        active = -1;
        mounts.forEach((_, el) => render(el));
    }

    function render(el) {
        if (!hasTrack) {
            el.innerHTML = `<div class="lyrics-empty"><i class="fas fa-music"></i><p>Play something to see lyrics</p></div>`;
            return;
        }
        if (!lines.length) {
            el.innerHTML = `<div class="lyrics-empty"><i class="fas fa-microphone-lines-slash"></i><p>No lyrics for this song yet</p></div>`;
            return;
        }
        el.innerHTML = `<div class="lyrics-lines${synced ? ' synced' : ''}">${lines.map((l, i) =>
            `<p class="lyric" data-i="${i}"${synced ? ` data-t="${l.time}"` : ''}>${UI.esc(l.text)}</p>`
        ).join('')}</div>${synced ? '' : '<p class="lyrics-note">These lyrics aren\'t synced to the song.</p>'}`;
        paint(el, false);
    }

    function paint(el, scroll) {
        if (!synced) return;
        const ps = el.querySelectorAll('.lyric');
        ps.forEach((p, i) => {
            p.classList.toggle('active', i === active);
            p.classList.toggle('past', i < active);
        });
        const scroller = mounts.get(el);
        const target = ps[active];
        if (!scroll || !target || !scroller || el.offsetParent === null) return;
        if (Date.now() - (scroller._userScrolledAt || 0) < 3000) return; // user is reading ahead
        const delta = target.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
        scroller.scrollBy({ top: delta - scroller.clientHeight * 0.35, behavior: 'smooth' });
    }

    function tick(time) {
        if (!synced || !lines.length) return;
        let i = -1;
        for (let lo = 0, hi = lines.length - 1; lo <= hi;) {
            const mid = (lo + hi) >> 1;
            if (lines[mid].time <= time + 0.2) { i = mid; lo = mid + 1; } else hi = mid - 1;
        }
        if (i === active) return;
        active = i;
        mounts.forEach((_, el) => paint(el, true));
    }

    function mount(el, scroller) {
        scroller = scroller || el;
        if (!scroller._lyricsListen) {
            const mark = () => { scroller._userScrolledAt = Date.now(); };
            scroller.addEventListener('wheel', mark, { passive: true });
            scroller.addEventListener('touchmove', mark, { passive: true });
            scroller._lyricsListen = true;
        }
        mounts.set(el, scroller);
        render(el);
    }

    function unmount(el) { mounts.delete(el); }

    function preview(track, count = 8) {
        const parsed = parse(track.lrc);
        return parsed.lines.slice(0, count).map(l => l.text);
    }

    return { setTrack, tick, mount, unmount, preview, parse, isSynced: () => synced, has: () => lines.length > 0 };
})();

// ==========================================
// PLAYER
// ==========================================
const Player = (() => {
    const LS = 'w41it:player';
    const S = {
        ctx: null,       // { type, id, label, href }
        base: [],        // context ids in original order
        order: [],       // context ids in play order
        index: -1,       // position in order of the current/last context track
        manual: [],      // user queue
        fromManual: false,
        currentId: null,
        shuffle: false,
        repeat: 0,       // 0 off, 1 all, 2 one
        listened: 0,
        lastPos: 0,
        counted: false,
        recorded: false,
        errors: 0
    };

    const listeners = {};
    const on = (evt, fn) => (listeners[evt] = listeners[evt] || []).push(fn);
    const emit = (evt, data) => (listeners[evt] || []).forEach(fn => {
        try { fn(data); } catch (e) { console.error(`[Player:${evt}]`, e); }
    });

    // ---------- persistence ----------
    let persistTimer = null;
    function persist() {
        clearTimeout(persistTimer);
        persistTimer = setTimeout(() => {
            try {
                localStorage.setItem(LS, JSON.stringify({
                    ctx: S.ctx, base: S.base, order: S.order, index: S.index, manual: S.manual,
                    currentId: S.currentId, shuffle: S.shuffle, repeat: S.repeat,
                    time: audioEl.currentTime || 0
                }));
            } catch { /* ignore */ }
        }, 300);
    }

    function restore() {
        let saved;
        try { saved = JSON.parse(localStorage.getItem(LS) || 'null'); } catch { saved = null; }
        const vol = parseFloat(localStorage.getItem('userVolume'));
        if (!isNaN(vol)) audioEl.volume = Math.min(1, Math.max(0, vol));
        if (!saved || !saved.currentId || !Store.track(saved.currentId)) { emit('mode'); emit('volume'); return; }

        const exists = id => !!Store.track(id);
        S.ctx = saved.ctx;
        S.base = (saved.base || []).filter(exists);
        S.order = (saved.order || []).filter(exists);
        S.manual = (saved.manual || []).filter(exists);
        S.shuffle = !!saved.shuffle;
        S.repeat = saved.repeat || 0;
        S.index = Math.max(0, S.order.indexOf(saved.currentId));
        if (!S.order.length) { S.order = [saved.currentId]; S.base = [saved.currentId]; S.index = 0; }
        load(saved.currentId, { autoplay: false, startAt: saved.time || 0 });
        emit('mode');
        emit('volume');
    }

    // ---------- helpers ----------
    function shuffled(ids, first) {
        const rest = ids.filter(id => id !== first);
        for (let i = rest.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [rest[i], rest[j]] = [rest[j], rest[i]];
        }
        return first ? [first, ...rest] : rest;
    }

    const current = () => (S.currentId ? Store.track(S.currentId) : null);
    const ctxId = () => (S.ctx ? `${S.ctx.type}:${S.ctx.id || ''}` : null);
    const isContext = meta => !!meta && ctxId() === `${meta.type}:${meta.id || ''}`;
    const isPlaying = () => !audioEl.paused && !audioEl.ended;

    function updateMediaSession(t) {
        if (!('mediaSession' in navigator)) return;
        navigator.mediaSession.metadata = new MediaMetadata({
            title: t.name,
            artist: t.artist,
            album: S.ctx ? S.ctx.label : 'Thinking’s Music Server',
            artwork: [{ src: t.cover, sizes: '600x600', type: 'image/jpeg' }]
        });
    }

    // ---------- core ----------
    function load(id, { autoplay = true, startAt = 0 } = {}) {
        const t = Store.track(id);
        if (!t) return false;
        S.currentId = id;
        S.listened = 0;
        S.lastPos = startAt;
        S.counted = false;
        S.recorded = false;

        audioEl.src = t.file;
        if (startAt > 0) {
            audioEl.addEventListener('loadedmetadata', function once() {
                audioEl.removeEventListener('loadedmetadata', once);
                if (startAt < audioEl.duration) audioEl.currentTime = startAt;
            });
        }
        if (autoplay) play();

        updateMediaSession(t);
        Lyrics.setTrack(t);
        emit('track', t);
        emit('queue');
        persist();
        return true;
    }

    function play() {
        Viz.resume();
        const p = audioEl.play();
        if (p) p.catch(err => {
            if (err.name !== 'AbortError') {
                console.warn('Playback blocked:', err.message);
                emit('state');
            }
        });
    }

    function pause() { audioEl.pause(); }

    function toggle() {
        if (!S.currentId) {
            const ids = Store.tracks().map(t => t.id);
            if (ids.length) playContext(ids, null, { type: 'all', id: '', label: 'All tracks', href: '#/all' });
            return;
        }
        if (audioEl.paused) play(); else pause();
    }

    function playContext(ids, startId, ctx, opts = {}) {
        ids = ids.filter(id => Store.track(id));
        if (!ids.length) return;
        if (typeof opts.shuffle === 'boolean' && opts.shuffle !== S.shuffle) {
            S.shuffle = opts.shuffle;
            emit('mode');
        }
        const start = startId && ids.includes(startId) ? startId : null;
        S.ctx = ctx || null;
        S.base = ids.slice();
        if (S.shuffle) {
            S.order = shuffled(ids, start);
        } else {
            S.order = ids.slice();
        }
        S.index = start ? S.order.indexOf(start) : 0;
        S.fromManual = false;
        load(S.order[S.index]);
    }

    function next(auto = false, { ignoreRepeatOne = false } = {}) {
        if (!S.currentId) return toggle();
        if (auto && S.repeat === 2 && !ignoreRepeatOne) {
            audioEl.currentTime = 0;
            play();
            return;
        }
        if (S.manual.length) {
            S.fromManual = true;
            load(S.manual.shift());
            return;
        }
        S.fromManual = false;
        let i = S.index + 1;
        if (i >= S.order.length) {
            if (S.repeat === 1) {
                i = 0;
            } else {
                // End of the list: park on the first track, paused (Spotify behaviour)
                S.index = 0;
                load(S.order[0], { autoplay: false });
                return;
            }
        }
        S.index = i;
        load(S.order[i]);
    }

    function prev() {
        if (!S.currentId) return toggle();
        if (audioEl.currentTime > 3) { audioEl.currentTime = 0; return; }
        if (S.fromManual) {
            S.fromManual = false;
            load(S.order[S.index]);
            return;
        }
        let i = S.index - 1;
        if (i < 0) {
            if (S.repeat === 1) i = S.order.length - 1;
            else { audioEl.currentTime = 0; return; }
        }
        S.index = i;
        load(S.order[i]);
    }

    function seek(seconds) {
        if (!isFinite(audioEl.duration)) return;
        audioEl.currentTime = Math.max(0, Math.min(audioEl.duration - 0.25, seconds));
        S.lastPos = audioEl.currentTime;
    }

    function toggleShuffle() {
        S.shuffle = !S.shuffle;
        if (S.order.length) {
            const cur = S.order[S.index];
            if (S.shuffle) {
                S.order = shuffled(S.base, cur);
                S.index = 0;
            } else {
                S.order = S.base.slice();
                S.index = Math.max(0, S.order.indexOf(cur));
            }
        }
        emit('mode');
        emit('queue');
        persist();
    }

    function cycleRepeat() {
        S.repeat = (S.repeat + 1) % 3;
        emit('mode');
        persist();
    }

    function setVolume(v) {
        audioEl.volume = Math.min(1, Math.max(0, v));
        if (audioEl.volume > 0) audioEl.muted = false;
        localStorage.setItem('userVolume', audioEl.volume);
        emit('volume');
    }

    function toggleMute() {
        audioEl.muted = !audioEl.muted;
        emit('volume');
    }

    // ---------- queue ----------
    function addToQueue(id) {
        if (!S.currentId) { playContext([id], id, null); return; }
        S.manual.push(id);
        emit('queue');
        persist();
    }

    function playNext(id) {
        if (!S.currentId) { playContext([id], id, null); return; }
        S.manual.unshift(id);
        emit('queue');
        persist();
    }

    function removeFromQueue(i) {
        S.manual.splice(i, 1);
        emit('queue');
        persist();
    }

    function clearQueue() {
        S.manual = [];
        emit('queue');
        persist();
    }

    function jumpTo(kind, i) {
        if (kind === 'manual') {
            const id = S.manual.splice(0, i + 1).pop();
            S.fromManual = true;
            load(id);
        } else {
            S.index = i;
            S.fromManual = false;
            load(S.order[i]);
        }
    }

    function upcoming(limit = 50) {
        const ctx = [];
        for (let i = S.index + 1; i < S.order.length && ctx.length < limit; i++) ctx.push({ id: S.order[i], index: i });
        if (S.repeat === 1) {
            for (let i = 0; i <= S.index && ctx.length < limit; i++) ctx.push({ id: S.order[i], index: i });
        }
        return { manual: S.manual.slice(), ctx, ctxLabel: S.ctx ? S.ctx.label : null, ctxHref: S.ctx ? S.ctx.href : null };
    }

    function peekNext() {
        if (S.repeat === 2) return S.currentId;
        if (S.manual.length) return S.manual[0];
        if (S.index + 1 < S.order.length) return S.order[S.index + 1];
        if (S.repeat === 1 && S.order.length) return S.order[0];
        return null;
    }

    // ---------- audio events ----------
    function onTimeUpdate() {
        const pos = audioEl.currentTime;
        const delta = pos - S.lastPos;
        if (delta > 0 && delta < 1.5 && !audioEl.paused) S.listened += delta;
        S.lastPos = pos;

        const t = current();
        if (t && !S.counted && isFinite(audioEl.duration)) {
            const threshold = Math.min(CONFIG.playCountSeconds, audioEl.duration * 0.5);
            if (S.listened >= threshold) {
                S.counted = true;
                Store.incrementPlays(t.id);
            }
        }
        if ('mediaSession' in navigator && navigator.mediaSession.setPositionState && isFinite(audioEl.duration)) {
            try {
                navigator.mediaSession.setPositionState({ duration: audioEl.duration, position: pos, playbackRate: audioEl.playbackRate });
            } catch { /* ignore */ }
        }
        persist();
    }

    // Smooth ticks for progress bars & lyrics while playing.
    // rafId is only non-null while a frame is actually scheduled, and the
    // timeupdate handler below re-arms the loop, so it can't get stuck.
    let rafId = null;
    let lastFrame = 0;
    function tick() {
        lastFrame = performance.now();
        emit('tick', { time: audioEl.currentTime, duration: audioEl.duration });
        Lyrics.tick(audioEl.currentTime);
    }
    function loop() {
        rafId = null;
        try { tick(); }
        finally { if (isPlaying()) rafId = requestAnimationFrame(loop); }
    }
    function ensureLoop() {
        if (!rafId && isPlaying()) rafId = requestAnimationFrame(loop);
    }

    audioEl.addEventListener('timeupdate', () => {
        ensureLoop();
        // Frames throttled (background tab, slow device): keep UI roughly in sync anyway
        if (performance.now() - lastFrame > 400) tick();
    });

    audioEl.addEventListener('playing', () => {
        S.errors = 0;
        if (!S.recorded && S.currentId) { S.recorded = true; Store.pushRecent(S.currentId); }
        ensureLoop();
        emit('state');
    });
    audioEl.addEventListener('pause', () => emit('state'));
    audioEl.addEventListener('waiting', () => emit('state', { buffering: true }));
    audioEl.addEventListener('canplay', () => emit('state'));
    audioEl.addEventListener('timeupdate', onTimeUpdate);
    audioEl.addEventListener('seeked', () => {
        emit('tick', { time: audioEl.currentTime, duration: audioEl.duration });
        Lyrics.tick(audioEl.currentTime);
    });
    audioEl.addEventListener('loadedmetadata', () => emit('tick', { time: audioEl.currentTime, duration: audioEl.duration }));
    audioEl.addEventListener('ended', () => next(true));
    audioEl.addEventListener('error', () => {
        if (!audioEl.getAttribute('src')) return;
        const t = current();
        emit('error', t);
        S.errors++;
        // Skip broken files, but don't spin forever if everything is broken
        if (S.errors < Math.min(5, S.order.length)) setTimeout(() => next(true, { ignoreRepeatOne: true }), 1200);
    });

    // Reload the current track when its preview URL is replaced by stored audio.
    Store.on('tracks', () => {
        const t = current();
        if (t && t.file && audioEl.getAttribute('src') !== t.file) {
            load(t.id, { autoplay: isPlaying() });
        }
    });

    if ('mediaSession' in navigator) {
        const ms = navigator.mediaSession;
        ms.setActionHandler('play', play);
        ms.setActionHandler('pause', pause);
        ms.setActionHandler('previoustrack', prev);
        ms.setActionHandler('nexttrack', () => next(false));
        try { ms.setActionHandler('seekto', d => seek(d.seekTime)); } catch { /* unsupported */ }
        try { ms.setActionHandler('seekbackward', d => seek(audioEl.currentTime - (d.seekOffset || 10))); } catch { /* unsupported */ }
        try { ms.setActionHandler('seekforward', d => seek(audioEl.currentTime + (d.seekOffset || 10))); } catch { /* unsupported */ }
    }

    return {
        on, restore,
        current, ctx: () => S.ctx, ctxId, isContext, isPlaying,
        isBuffering: () => audioEl.readyState < 3 && !audioEl.paused,
        play, pause, toggle, next, prev, seek, playContext,
        toggleShuffle, cycleRepeat, shuffle: () => S.shuffle, repeat: () => S.repeat,
        setVolume, toggleMute, volume: () => audioEl.volume, muted: () => audioEl.muted,
        addToQueue, playNext, removeFromQueue, clearQueue, jumpTo, upcoming, peekNext,
        time: () => audioEl.currentTime, duration: () => audioEl.duration
    };
})();
