'use strict';

/**
 * FMEkran gercek zamanli sunucu.
 *
 * - HTTP: sync.php ile ayni sozlesme (GET ?key= / ?time=1, POST {key,value}) fakat veriler MySQL'de.
 * - WebSocket: panelde bir sey kaydedilir kaydedilmez ilgili ekranlara/panellere aninda push edilir.
 * - Ekran durumu (cevrimici, cozunurluk, o an oynayan) ve uzaktan komutlar (yenile, yeniden baslat,
 *   acil yayin) ayni kanal uzerinden yurur; ekran cevrimdisi ise komut kuyrukta bekler.
 */

const http = require('http');
const { URL } = require('url');
const { WebSocketServer } = require('ws');

const config = require('./config');
const db = require('./db');

const HEARTBEAT_MS = 25000;
const SWEEP_MS = 15000;

/* ── abonelik defteri ── */
const clients = new Set();   // { ws, role, firm, screenId, keys:Set<string>, alive }

function json(res, status, body) {
    const text = JSON.stringify(body);
    res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store, no-cache, must-revalidate',
        'Pragma': 'no-cache',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, X-Api-Token',
        'Content-Length': Buffer.byteLength(text)
    });
    res.end(text);
}

function readBody(req, limit = 8 * 1024 * 1024) {
    return new Promise((resolve, reject) => {
        let size = 0;
        const chunks = [];
        req.on('data', (chunk) => {
            size += chunk.length;
            if (size > limit) {
                reject(new Error('govde cok buyuk'));
                req.destroy();
                return;
            }
            chunks.push(chunk);
        });
        req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
        req.on('error', reject);
    });
}

/** sync.php ile ayni anahtar dogrulamasi: yalnizca A-Z a-z 0-9 : _ - */
function validKey(key) {
    return typeof key === 'string' && key.length > 0 && key.length <= 128 && /^[A-Za-z0-9:_-]+$/.test(key);
}

function firmOfKey(key) {
    const parts = key.split(':');
    return parts.length >= 3 && parts[0] === 'ds' ? parts[1] : null;
}

function send(ws, message) {
    if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(message));
}

/** Degisen anahtari o anahtara abone olan herkese bildirir. */
function publishChange(key, rev) {
    const firm = firmOfKey(key);
    for (const client of clients) {
        const wantsKey = client.keys.has(key);
        const wantsFirm = client.role === 'panel' && firm && client.firm === firm;
        if (wantsKey || wantsFirm) send(client.ws, { t: 'chg', key, rev });
    }
}

function publishCommand(firm, screenId, command) {
    let delivered = false;
    for (const client of clients) {
        if (client.role === 'player' && client.firm === firm && client.screenId === screenId) {
            send(client.ws, { t: 'cmd', id: command.id, action: command.action, payload: command.payload || null });
            delivered = true;
        }
    }
    return delivered;
}

function publishScreenState(firm, state) {
    for (const client of clients) {
        if (client.role === 'panel' && client.firm === firm) send(client.ws, { t: 'screen', state });
    }
}

/* ═══════════ HTTP ═══════════ */
async function handleRequest(req, res) {
    const url = new URL(req.url, 'http://localhost');
    const path = url.pathname.replace(/\/+$/, '') || '/';

    if (req.method === 'OPTIONS') return json(res, 204, {});

    /* sync.php uyumlu ucu: panel ve player hicbir degisiklik olmadan calisir */
    if (path === '/sync.php' || path === '/rt/kv') {
        if (req.method === 'GET') {
            if (url.searchParams.get('time') !== null) return json(res, 200, { now: Date.now() });
            const key = url.searchParams.get('key');
            if (!validKey(key)) return json(res, 400, { error: 'anahtar' });
            const row = await db.getKey(key);
            return json(res, 200, { key, value: row ? row.value : null, rev: row ? Number(row.rev) : 0 });
        }
        if (req.method === 'POST') {
            if (config.apiToken && req.headers['x-api-token'] !== config.apiToken) {
                return json(res, 401, { error: 'yetki' });
            }
            let payload;
            try {
                payload = JSON.parse(await readBody(req));
            } catch (e) {
                return json(res, 400, { error: 'json' });
            }
            const key = payload && payload.key;
            const value = payload && payload.value;
            if (!validKey(key) || typeof value !== 'string') return json(res, 400, { error: 'istek' });
            const rev = await db.setKey(key, value);
            publishChange(key, rev);
            return json(res, 200, { ok: true, rev });
        }
        return json(res, 405, { error: 'metod' });
    }

    /* PHP kipi: veriyi sync.php yazar, degisikligi buradan duyurur (yalnizca yerel istek) */
    if (path === '/rt/notify' && req.method === 'POST') {
        const remote = req.socket.remoteAddress || '';
        const local = remote === '127.0.0.1' || remote === '::1' || remote === '::ffff:127.0.0.1';
        if (!local && (!config.apiToken || req.headers['x-api-token'] !== config.apiToken)) {
            return json(res, 401, { error: 'yetki' });
        }
        let payload;
        try {
            payload = JSON.parse(await readBody(req, 64 * 1024));
        } catch (e) {
            return json(res, 400, { error: 'json' });
        }
        if (!validKey(payload && payload.key)) return json(res, 400, { error: 'anahtar' });
        publishChange(payload.key, Number(payload.rev) || Date.now());
        return json(res, 200, { ok: true });
    }

    if (path === '/rt/health') {
        return json(res, 200, { ok: true, now: Date.now(), clients: clients.size });
    }

    /* Birden fazla anahtarin surumu: cok hafif yedek yoklama ucu */
    if (path === '/rt/revs' && req.method === 'GET') {
        const keys = (url.searchParams.get('keys') || '').split(',').filter(validKey).slice(0, 50);
        return json(res, 200, { revs: await db.revisions(keys) });
    }

    if (path === '/rt/screens' && req.method === 'GET') {
        const firm = url.searchParams.get('firm') || '';
        if (!/^[A-Za-z0-9_-]{1,64}$/.test(firm)) return json(res, 400, { error: 'firma' });
        return json(res, 200, { screens: await db.screenStates(firm) });
    }

    /* Uzaktan komut: refresh | reload | emergency | clear-emergency | pair-reset */
    if (path === '/rt/command' && req.method === 'POST') {
        if (config.apiToken && req.headers['x-api-token'] !== config.apiToken) {
            return json(res, 401, { error: 'yetki' });
        }
        let payload;
        try {
            payload = JSON.parse(await readBody(req, 256 * 1024));
        } catch (e) {
            return json(res, 400, { error: 'json' });
        }
        const allowed = ['refresh', 'reload', 'emergency', 'clear-emergency', 'pair-reset'];
        const { firm, screenId, action } = payload || {};
        if (!/^[A-Za-z0-9_-]{1,64}$/.test(String(firm || '')) ||
            !/^[A-Za-z0-9_:-]{1,64}$/.test(String(screenId || '')) ||
            !allowed.includes(action)) {
            return json(res, 400, { error: 'istek' });
        }
        const id = await db.queueCommand(firm, screenId, action, payload.payload || null);
        const delivered = publishCommand(firm, screenId, { id, action, payload: payload.payload || null });
        if (delivered) await db.markDelivered([id]);
        return json(res, 200, { ok: true, id, delivered });
    }

    if (path === '/rt/log' && req.method === 'POST') {
        let payload;
        try {
            payload = JSON.parse(await readBody(req, 64 * 1024));
        } catch (e) {
            return json(res, 400, { error: 'json' });
        }
        const { firm, screenId, item, kind } = payload || {};
        if (!firm || !screenId || !item) return json(res, 400, { error: 'istek' });
        await db.logPlay(String(firm), String(screenId), item, kind);
        return json(res, 200, { ok: true });
    }

    return json(res, 404, { error: 'yok' });
}

const server = http.createServer((req, res) => {
    handleRequest(req, res).catch((err) => {
        console.error('[http]', err.message);
        json(res, 500, { error: 'sunucu' });
    });
});

/* ═══════════ WebSocket ═══════════ */
const wss = new WebSocketServer({ server, path: '/rt/ws' });

wss.on('connection', (ws, req) => {
    const client = {
        ws,
        role: 'guest',
        firm: null,
        screenId: null,
        keys: new Set(),
        alive: true,
        ip: (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim()
    };
    clients.add(client);
    send(ws, { t: 'hello', now: Date.now() });

    ws.on('pong', () => { client.alive = true; });

    ws.on('message', async (raw) => {
        let message;
        try {
            message = JSON.parse(String(raw).slice(0, 64 * 1024));
        } catch (e) {
            return;
        }
        try {
            await handleMessage(client, message);
        } catch (err) {
            console.error('[ws]', err.message);
        }
    });

    ws.on('close', async () => {
        clients.delete(client);
        if (client.role === 'player' && client.firm && client.screenId) {
            const stillOpen = [...clients].some((c) =>
                c.role === 'player' && c.firm === client.firm && c.screenId === client.screenId);
            if (!stillOpen) {
                await db.markOffline(client.firm, client.screenId);
                publishScreenState(client.firm, { screenId: client.screenId, online: false });
            }
        }
    });
});

async function handleMessage(client, message) {
    switch (message.t) {
        /* Oynatici tanitimi: firma + ekran kimligi, sonra bekleyen komutlar iletilir */
        case 'player': {
            client.role = 'player';
            client.firm = String(message.firm || '');
            client.screenId = String(message.screenId || '');
            (message.keys || []).filter(validKey).forEach((k) => client.keys.add(k));
            await db.touchScreen({
                firm: client.firm,
                screenId: client.screenId,
                ip: client.ip,
                agent: message.agent,
                w: message.w,
                h: message.h,
                app: message.app
            });
            publishScreenState(client.firm, {
                screenId: client.screenId, online: true, w: message.w, h: message.h, app: message.app
            });
            const pending = await db.pendingCommands(client.firm, client.screenId);
            if (pending.length) {
                pending.forEach((cmd) => send(client.ws,
                    { t: 'cmd', id: cmd.id, action: cmd.action, payload: cmd.payload }));
                await db.markDelivered(pending.map((c) => c.id));
            }
            send(client.ws, { t: 'ready', revs: await db.revisions([...client.keys]) });
            break;
        }
        /* Panel tanitimi: firmanin tum degisikliklerini ve ekran durumlarini alir */
        case 'panel': {
            client.role = 'panel';
            client.firm = String(message.firm || '');
            send(client.ws, { t: 'ready', screens: await db.screenStates(client.firm) });
            break;
        }
        case 'sub': {
            (message.keys || []).filter(validKey).forEach((k) => client.keys.add(k));
            send(client.ws, { t: 'revs', revs: await db.revisions([...client.keys]) });
            break;
        }
        case 'unsub': {
            (message.keys || []).forEach((k) => client.keys.delete(k));
            break;
        }
        /* Oynaticinin nabzi: cevrimici durumu ve o an oynayan icerik */
        case 'hb': {
            if (client.role !== 'player' || !client.firm || !client.screenId) break;
            await db.touchScreen({
                firm: client.firm,
                screenId: client.screenId,
                ip: client.ip,
                agent: message.agent,
                w: message.w,
                h: message.h,
                nowPlaying: message.nowPlaying,
                app: message.app
            });
            publishScreenState(client.firm, {
                screenId: client.screenId, online: true, w: message.w, h: message.h,
                nowPlaying: message.nowPlaying, app: message.app
            });
            send(client.ws, { t: 'hb', now: Date.now() });
            break;
        }
        default:
            break;
    }
}

/* Kopmus baglantilari temizle + cevrimdisi taramasi */
setInterval(() => {
    for (const client of clients) {
        if (!client.alive) {
            client.ws.terminate();
            continue;
        }
        client.alive = false;
        try { client.ws.ping(); } catch (e) { /* yoksay */ }
    }
}, HEARTBEAT_MS);

setInterval(() => {
    db.sweepOffline(config.offlineAfterMs).catch((err) => console.error('[sweep]', err.message));
}, SWEEP_MS);

async function main() {
    await db.ensureSchema();
    server.listen(config.port, config.host, () => {
        console.log(`FMEkran realtime hazir: http://${config.host}:${config.port}  (ws: /rt/ws)`);
    });
}

main().catch((err) => {
    console.error('Baslatilamadi:', err.message);
    process.exit(1);
});
