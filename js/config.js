// ==========================================
// CONFIG.JS — Appwrite connection & app constants
// ==========================================
// Everything environment-specific lives here, so deploying to a new
// Appwrite project only means editing this file.

const CONFIG = {
    appwrite: {
        endpoint: 'https://sgp.cloud.appwrite.io/v1',
        project: '6a1d4acd002390236d37',
        databaseId: '6a1d4af100202f96af67',
        collections: {
            tracks: 'tracks',       // name, artist, genre, fileUrl, coverUrl, rawLrcText, playCount
            playlists: 'playlists', // name, trackIds[], owner
            users: 'users'          // username, password, role, forceChange, uploadAccessUntil
        }
    },

    // Cloudflare Worker that accepts `PUT /<filename>` and returns { fileUrl }
    uploadWorkerUrl: 'https://mybucket.dinhgiathinh1234567.workers.dev',

    // R2 storage page (Admin → Storage)
    r2: {
        quotaGB: 10,            // R2 free tier; usage above this is billed, not blocked
        statsPath: '/__stats'   // optional Worker endpoint, see cloudflare/r2-stats.js
    },

    // Free synced-lyrics database used by the lyrics editor
    lyricsApi: 'https://lrclib.net/api',

    // Shown when a track has no usable artwork
    defaultCover: 'https://i.ebayimg.com/images/g/JKAAAeSwqtZpbYnr/s-l1200.jpg',

    // How long a login stays valid in this browser
    sessionHours: 2,

    // A play is counted after this many seconds of actual listening
    // (or half the track, whichever comes first) — same idea as Spotify's 30s rule.
    playCountSeconds: 30,

    // Genres offered as quick picks in the upload form
    quickGenres: ['J-POP', 'US-UK', 'K-POP', 'V-POP', 'REMIX', 'ANIME', 'LOFI', 'EDM'],

    // Quick picks on Admin → Add songs (songs are saved under `genre`)
    importArtists: [
        { name: 'Fujii Kaze', genre: 'J-POP' },
        { name: 'The Weeknd', genre: 'US-UK' },
        { name: 'Justin Bieber', genre: 'US-UK' },
        { name: 'Ed Sheeran', genre: 'US-UK' },
        { name: 'Dua Lipa', genre: 'US-UK' },
        { name: 'Taylor Swift', genre: 'US-UK' },
        { name: 'Billie Eilish', genre: 'US-UK' },
        { name: 'Bruno Mars', genre: 'US-UK' },
        { name: 'Adele', genre: 'US-UK' },
        { name: 'Harry Styles', genre: 'US-UK' },
        { name: 'Olivia Rodrigo', genre: 'US-UK' },
        { name: 'Coldplay', genre: 'US-UK' }
    ]
};

const { Client, Databases, Account, ID, Query } = Appwrite;

const client = new Client()
    .setEndpoint(CONFIG.appwrite.endpoint)
    .setProject(CONFIG.appwrite.project);

const databases = new Databases(client);
const account = new Account(client);
