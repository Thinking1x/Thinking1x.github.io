// ==========================================================
// R2 storage stats route for your upload Worker
// ==========================================================
// Gives Admin → Storage the EXACT size of the bucket, including files
// left behind by deleted songs. Without it, the page still works but
// estimates from the songs in your database.
//
// HOW TO ADD IT
// 1. Cloudflare dashboard → Workers & Pages → your upload Worker
//    (mybucket.dinhgiathinh1234567.workers.dev) → Edit code.
// 2. Paste the `r2Stats` function below into the file.
// 3. At the very top of your existing `fetch(request, env)` handler, add:
//
//      const url = new URL(request.url);
//      if (request.method === 'GET' && url.pathname === '/__stats') {
//        return r2Stats(env.BUCKET);
//      }
//
//    Replace `BUCKET` with your bucket's binding name (Worker → Settings →
//    Bindings → R2 bucket; the "Variable name" column).
// 4. Deploy, then open https://<your-worker>/__stats in a browser.
//    You should see something like {"objects":312,"bytes":3421337088,...}
// 5. In the music app, open Admin → Storage → "Check again".
//
// It only returns totals (no file names), so it's safe to leave public.
// ==========================================================

async function r2Stats(bucket) {
    let cursor;
    let objects = 0;
    let bytes = 0;
    const byType = {};

    do {
        const page = await bucket.list({ cursor, limit: 1000 });
        for (const obj of page.objects) {
            objects++;
            bytes += obj.size;
            const m = obj.key.match(/\.([a-z0-9]{2,5})$/i);
            const ext = m ? m[1].toLowerCase() : 'other';
            const t = byType[ext] || (byType[ext] = { count: 0, bytes: 0 });
            t.count++;
            t.bytes += obj.size;
        }
        cursor = page.truncated ? page.cursor : undefined;
    } while (cursor);

    return new Response(JSON.stringify({ objects, bytes, byType, at: Date.now() }), {
        headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
            'Cache-Control': 'public, max-age=60'
        }
    });
}
