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

    // Shown when a track has no usable artwork
    defaultCover: 'https://i.ebayimg.com/images/g/JKAAAeSwqtZpbYnr/s-l1200.jpg',

    // How long a login stays valid in this browser
    sessionHours: 2,

    // A play is counted after this many seconds of actual listening
    // (or half the track, whichever comes first) — same idea as Spotify's 30s rule.
    playCountSeconds: 30,

    // Genres offered as quick picks in the upload form
    quickGenres: ['J-POP', 'US-UK', 'K-POP', 'V-POP', 'REMIX', 'ANIME', 'LOFI', 'EDM']
};

const { Client, Databases, Account, ID, Query } = Appwrite;

const client = new Client()
    .setEndpoint(CONFIG.appwrite.endpoint)
    .setProject(CONFIG.appwrite.project);

const databases = new Databases(client);
const account = new Account(client);
