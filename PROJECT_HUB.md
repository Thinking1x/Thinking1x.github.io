# Thinking1x project hub

Root `index.html` is the static project directory. Project cards use each application's existing visual identity: FrameLab emerald, W41IT orange, Chess cyan, Dodge blue, YouTube red (design choice), ECApp ember and Stick War muted bronze (archive theme). No new CDN, tracking or backend dependencies for the hub.

## Deployment paths

- `/framelab/` — existing build, untouched.
- `/music-server/` — W41IT, copied from the previous root index and its css/js directories. The previous root css/js files remain for backward compatibility. Future music development should target `music-server/`; avoid updating two independent copies indefinitely.
- `/chess/`, `/dodge/`, `/youtube/` — existing pages, untouched.
- ECApp and Stick War link to GitHub project source, not broken launches. ECApp currently needs a Next.js production deployment; Stick War's referenced SWF is absent from its folder.

Legacy W41IT URLs with hashes starting `#/` redirect to the music-server path with search and hash preserved. The plain root URL now intentionally displays the hub. Existing Appwrite and storage configuration was preserved, not rotated or reconfigured. The existing public demo credentials in the original W41IT HTML should be reviewed separately.

Keep Cloudflare/Functions folders and existing paths intact. GitHub Pages serves static files, not the backend. Check Cloudflare routing, authentication, music search/playback, uploads and shared deep links after deployment. The source-level checks confirm file presence and relative paths, not browser or backend behavior.

For future apps: create a lowercase hyphenated deployment folder with its own index, configure its build base for that folder, and add a themed card. Do not commit private API keys, storage secrets or server environment files. Keep development repositories and production builds separate where practical.
