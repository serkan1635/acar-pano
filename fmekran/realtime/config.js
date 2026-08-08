'use strict';

const fs = require('fs');
const path = require('path');

/** .env dosyasini (varsa) okur; ortam degiskenleri her zaman onceliklidir. */
function loadEnvFile(file) {
    if (!fs.existsSync(file)) return;
    for (const raw of fs.readFileSync(file, 'utf8').split('\n')) {
        const line = raw.trim();
        if (!line || line.startsWith('#')) continue;
        const eq = line.indexOf('=');
        if (eq < 1) continue;
        const key = line.slice(0, eq).trim();
        if (process.env[key] !== undefined) continue;
        let value = line.slice(eq + 1).trim();
        if (/^".*"$/.test(value) || /^'.*'$/.test(value)) value = value.slice(1, -1);
        process.env[key] = value;
    }
}

loadEnvFile(path.join(__dirname, '.env'));

const num = (value, fallback) => (value === undefined || value === '' ? fallback : Number(value));

module.exports = {
    port: num(process.env.PORT, 8090),
    host: process.env.HOST || '127.0.0.1',
    // Panelin/oynaticinin kullandigi medya klasoru (PHP tarafiyla ayni dizin)
    webRoot: process.env.WEB_ROOT || path.join(__dirname, '..', 'web'),
    // Ekran kac saniye sessiz kalirsa cevrimdisi sayilir
    offlineAfterMs: num(process.env.OFFLINE_AFTER_MS, 90000),
    // Panelden gelen yazma isteklerini korumak icin opsiyonel anahtar
    apiToken: process.env.API_TOKEN || '',
    db: {
        host: process.env.DB_HOST || '127.0.0.1',
        port: num(process.env.DB_PORT, 3306),
        user: process.env.DB_USER || 'fmekran',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'fmekran',
        connectionLimit: num(process.env.DB_POOL, 10),
        charset: 'utf8mb4_unicode_ci'
    }
};
