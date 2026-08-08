'use strict';

/**
 * Mevcut JSON dosya deposunu (web/data/*.json) MySQL'e tasir.
 * Kullanim:  node migrate-json.js [data-klasoru]
 */

const fs = require('fs');
const path = require('path');

const config = require('./config');
const db = require('./db');

async function main() {
    const dir = process.argv[2] || path.join(config.webRoot, 'data');
    if (!fs.existsSync(dir)) {
        console.error('Klasor bulunamadi: ' + dir);
        process.exit(1);
    }
    await db.ensureSchema();

    let count = 0;
    for (const file of fs.readdirSync(dir)) {
        if (!file.endsWith('.json')) continue;
        const key = file.slice(0, -5).replace(/__/g, ':');
        const raw = fs.readFileSync(path.join(dir, file), 'utf8');
        let value = raw;
        try {
            const parsed = JSON.parse(raw);
            // sync.php dosyalari {"value":"..."} biciminde tutulmus olabilir
            if (parsed && typeof parsed === 'object' && typeof parsed.value === 'string') value = parsed.value;
        } catch (e) {
            console.warn('Atlandi (bozuk json): ' + file);
            continue;
        }
        await db.setKey(key, value);
        count++;
        console.log('Aktarildi: ' + key);
    }
    console.log(`Bitti: ${count} anahtar aktarildi.`);
    await db.pool.end();
}

main().catch((err) => {
    console.error(err.message);
    process.exit(1);
});
