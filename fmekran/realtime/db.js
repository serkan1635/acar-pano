'use strict';

const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

const config = require('./config');

const pool = mysql.createPool(config.db);

/** Sema yoksa olusturur (ilk calistirmada). */
async function ensureSchema() {
    const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    const statements = sql
        .split(';')
        .map((s) => s.replace(/^\s*--.*$/gm, '').trim())
        .filter(Boolean);
    for (const statement of statements) {
        await pool.query(statement);
    }
}

async function getKey(key) {
    const [rows] = await pool.query('SELECT `value`, `rev` FROM kv WHERE `key` = ? LIMIT 1', [key]);
    return rows.length ? rows[0] : null;
}

/** Deger yazar ve yeni surum numarasini dondurur. */
async function setKey(key, value) {
    await pool.query(
        'INSERT INTO kv (`key`, `value`, `rev`) VALUES (?, ?, 1) ' +
        'ON DUPLICATE KEY UPDATE `value` = VALUES(`value`), `rev` = `rev` + 1',
        [key, value]
    );
    const row = await getKey(key);
    return row ? Number(row.rev) : 1;
}

async function revisions(keys) {
    if (!keys.length) return {};
    const [rows] = await pool.query(
        'SELECT `key`, `rev` FROM kv WHERE `key` IN (?)', [keys]
    );
    const out = {};
    for (const row of rows) out[row.key] = Number(row.rev);
    return out;
}

async function touchScreen(state) {
    await pool.query(
        'INSERT INTO screen_state (firm, screen_id, online, last_seen, ip, agent, screen_w, screen_h, now_playing, app) ' +
        'VALUES (?, ?, 1, NOW(3), ?, ?, ?, ?, ?, ?) ' +
        /* Eksik alan gonderilirse bilinen deger korunur */
        'ON DUPLICATE KEY UPDATE online = 1, last_seen = NOW(3), ' +
        'ip = COALESCE(VALUES(ip), ip), agent = COALESCE(VALUES(agent), agent), ' +
        'screen_w = COALESCE(VALUES(screen_w), screen_w), screen_h = COALESCE(VALUES(screen_h), screen_h), ' +
        'now_playing = COALESCE(VALUES(now_playing), now_playing), app = COALESCE(VALUES(app), app)',
        [state.firm, state.screenId, state.ip || null, state.agent || null,
         state.w || null, state.h || null, state.nowPlaying || null, state.app || null]
    );
}

async function markOffline(firm, screenId) {
    await pool.query(
        'UPDATE screen_state SET online = 0 WHERE firm = ? AND screen_id = ?', [firm, screenId]
    );
}

/** Uzun suredir haber vermeyen ekranlari cevrimdisi isaretler. */
async function sweepOffline(maxAgeMs) {
    const [result] = await pool.query(
        'UPDATE screen_state SET online = 0 WHERE online = 1 AND last_seen < (NOW(3) - INTERVAL ? SECOND)',
        [Math.round(maxAgeMs / 1000)]
    );
    return result.affectedRows || 0;
}

async function screenStates(firm) {
    const [rows] = await pool.query(
        'SELECT screen_id, online, last_seen, ip, agent, screen_w, screen_h, now_playing, app ' +
        'FROM screen_state WHERE firm = ?', [firm]
    );
    return rows.map((r) => ({
        screenId: r.screen_id,
        online: !!r.online,
        lastSeen: r.last_seen,
        ip: r.ip,
        agent: r.agent,
        w: r.screen_w,
        h: r.screen_h,
        nowPlaying: r.now_playing,
        app: r.app
    }));
}

async function queueCommand(firm, screenId, action, payload) {
    const [result] = await pool.query(
        'INSERT INTO commands (firm, screen_id, action, payload) VALUES (?, ?, ?, ?)',
        [firm, screenId, action, payload ? JSON.stringify(payload) : null]
    );
    return result.insertId;
}

async function pendingCommands(firm, screenId) {
    const [rows] = await pool.query(
        'SELECT id, action, payload FROM commands ' +
        'WHERE firm = ? AND screen_id = ? AND delivered_at IS NULL ORDER BY id',
        [firm, screenId]
    );
    return rows.map((r) => ({
        id: r.id,
        action: r.action,
        payload: r.payload ? JSON.parse(r.payload) : null
    }));
}

async function markDelivered(ids) {
    if (!ids.length) return;
    await pool.query('UPDATE commands SET delivered_at = NOW(3) WHERE id IN (?)', [ids]);
}

async function logPlay(firm, screenId, item, kind) {
    await pool.query(
        'INSERT INTO play_log (firm, screen_id, item, kind) VALUES (?, ?, ?, ?)',
        [firm, screenId, String(item).slice(0, 191), kind ? String(kind).slice(0, 32) : null]
    );
}

module.exports = {
    pool,
    ensureSchema,
    getKey,
    setKey,
    revisions,
    touchScreen,
    markOffline,
    sweepOffline,
    screenStates,
    queueCommand,
    pendingCommands,
    markDelivered,
    logPlay
};
