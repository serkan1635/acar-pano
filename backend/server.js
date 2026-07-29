var express = require('express');
var cors = require('cors');
var fs = require('fs');
var path = require('path');
var playlistUtils = require('../src/playlist');

var app = express();
var PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Data file path
var dataFile = path.join(__dirname, '..', 'data', 'prices.json');
var branchesFile = path.join(__dirname, '..', 'data', 'branches.json');
var devicesFile = path.join(__dirname, '..', 'data', 'devices.json');
var playlistsFile = path.join(__dirname, '..', 'data', 'playlists.json');

// Ensure data directory exists
var dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) { fs.mkdirSync(dataDir, { recursive: true }); }

// Default price data
var defaultPrices = {
    buy_usd: '45.000', sell_usd: '46.990',
    buy_eur: '51.300', sell_eur: '53.750',
    buy_chf: '55.000', sell_chf: '58.000',
    buy_gbp: '59.000', sell_gbp: '62.500',
    buy_cad: '31.000', sell_cad: '34.500',
    buy_aud: '30.000', sell_aud: '33.500',
    buy_jpy: '0.200', sell_jpy: '0.350',
    buy_sar: '11.000', sell_sar: '12.950',
    buy_sek: '4.250', sell_sek: '4.850',
    buy_dkk: '6.900', sell_dkk: '7.450',
    buy_nok: '4.100', sell_nok: '4.650',
    buy_ons: '2.345,50', sell_ons: '2.346,20',
    buy_gram: '6.118', sell_gram: '6.250',
    buy_ceyrek: '10.003', sell_ceyrek: '10.250',
    buy_yarim: '20.006', sell_yarim: '20.500',
    buy_cumhuriyet: '39.889', sell_cumhuriyet: '40.900',
    buy_has: '6.125', sell_has: '6.155',
    buy_bilezik: '5.650', sell_bilezik: '5.750'
};

var defaultBranches = [
    { id: 'merkez', name: 'Merkez Sube', active: true }
];

// Playlist item types: doviz | altin | image | video | url
var defaultPlaylists = {
    varsayilan: {
        id: 'varsayilan',
        name: 'Varsayilan Dongu',
        items: [
            { type: 'doviz', duration: 30 },
            { type: 'altin', duration: 30 }
        ]
    }
};

// A device is considered online when seen within this window.
var DEVICE_ONLINE_WINDOW_MS = 3 * 60 * 1000;

// Initialize data files if they don't exist
if (!fs.existsSync(dataFile)) {
    fs.writeFileSync(dataFile, JSON.stringify({ merkez: defaultPrices }, null, 2));
}
if (!fs.existsSync(branchesFile)) {
    fs.writeFileSync(branchesFile, JSON.stringify(defaultBranches, null, 2));
}
if (!fs.existsSync(devicesFile)) {
    fs.writeFileSync(devicesFile, JSON.stringify({}, null, 2));
}
if (!fs.existsSync(playlistsFile)) {
    fs.writeFileSync(playlistsFile, JSON.stringify(defaultPlaylists, null, 2));
}

// Helper: read/write JSON
function readJSON(filePath) {
    try { return JSON.parse(fs.readFileSync(filePath, 'utf8')); }
    catch (e) { return null; }
}

function writeJSON(filePath, data) {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

// SSE clients for real-time updates
var sseClients = [];

function broadcastUpdate(branchId, prices) {
    var data = JSON.stringify({ branch: branchId, prices: prices, timestamp: new Date().toISOString() });
    sseClients.forEach(function(res) {
        res.write('event: price-update\ndata: ' + data + '\n\n');
    });
}

// ---- API Routes ----

// SSE endpoint for real-time updates
app.get('/api/events', function(req, res) {
    res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive'
    });
    res.write('data: {"connected":true}\n\n');
    sseClients.push(res);
    req.on('close', function() {
        sseClients = sseClients.filter(function(c) { return c !== res; });
    });
});

// Get all prices (optionally filter by branch)
app.get('/api/prices', function(req, res) {
    var allPrices = readJSON(dataFile);
    var branchId = req.query.branch || 'merkez';
    if (allPrices && allPrices[branchId]) {
        res.json({ branch: branchId, prices: allPrices[branchId], timestamp: new Date().toISOString() });
    } else if (allPrices) {
        res.json({ branch: branchId, prices: allPrices[Object.keys(allPrices)[0]], timestamp: new Date().toISOString() });
    } else {
        res.json({ branch: branchId, prices: defaultPrices, timestamp: new Date().toISOString() });
    }
});

// Get all branches' prices
app.get('/api/prices/all', function(req, res) {
    var allPrices = readJSON(dataFile);
    res.json(allPrices || { merkez: defaultPrices });
});

// Update prices for a branch
app.put('/api/prices', function(req, res) {
    var branchId = req.body.branch || 'merkez';
    var updates = req.body.prices;
    if (!updates) {
        return res.status(400).json({ error: 'prices field required' });
    }
    var allPrices = readJSON(dataFile) || {};
    if (!allPrices[branchId]) { allPrices[branchId] = {}; }
    // Merge updates
    Object.keys(updates).forEach(function(key) {
        allPrices[branchId][key] = updates[key];
    });
    allPrices[branchId]._lastUpdated = new Date().toISOString();
    writeJSON(dataFile, allPrices);
    broadcastUpdate(branchId, allPrices[branchId]);
    res.json({ success: true, branch: branchId, prices: allPrices[branchId] });
});

// Update a single price
app.put('/api/prices/:key', function(req, res) {
    var branchId = req.body.branch || 'merkez';
    var key = req.params.key;
    var value = req.body.value;
    if (!value) {
        return res.status(400).json({ error: 'value field required' });
    }
    var allPrices = readJSON(dataFile) || {};
    if (!allPrices[branchId]) { allPrices[branchId] = Object.assign({}, defaultPrices); }
    allPrices[branchId][key] = value;
    allPrices[branchId]._lastUpdated = new Date().toISOString();
    writeJSON(dataFile, allPrices);
    broadcastUpdate(branchId, allPrices[branchId]);
    res.json({ success: true, key: key, value: value });
});

// ---- Device Routes (signage players) ----

function decorateDevice(device) {
    var lastSeen = device.lastSeen ? new Date(device.lastSeen).getTime() : 0;
    var copy = Object.assign({}, device);
    copy.online = (Date.now() - lastSeen) < DEVICE_ONLINE_WINDOW_MS;
    return copy;
}

function upsertDevice(body, isHeartbeat) {
    var devices = readJSON(devicesFile) || {};
    var id = body.deviceId;
    var existing = devices[id] || {
        id: id,
        name: body.model || id,
        playlistId: 'varsayilan',
        firstSeen: new Date().toISOString()
    };
    ['platform', 'model', 'version'].forEach(function(key) {
        if (body[key]) { existing[key] = body[key]; }
    });
    // Admin-assigned screen/branch win over what the player reports.
    if (!isHeartbeat) {
        if (body.screen && !existing.screenLocked) { existing.screen = body.screen; }
        if (body.branch && !existing.branchLocked) { existing.branch = body.branch; }
    }
    existing.screen = existing.screen || 'doviz';
    existing.branch = existing.branch || 'merkez';
    existing.lastSeen = new Date().toISOString();
    devices[id] = existing;
    writeJSON(devicesFile, devices);
    return existing;
}

app.get('/api/devices', function(req, res) {
    var devices = readJSON(devicesFile) || {};
    res.json(Object.keys(devices).map(function(id) { return decorateDevice(devices[id]); }));
});

app.post('/api/devices/register', function(req, res) {
    if (!req.body.deviceId) {
        return res.status(400).json({ error: 'deviceId required' });
    }
    res.json({ success: true, device: decorateDevice(upsertDevice(req.body, false)) });
});

app.post('/api/devices/heartbeat', function(req, res) {
    if (!req.body.deviceId) {
        return res.status(400).json({ error: 'deviceId required' });
    }
    var device = upsertDevice(req.body, true);
    res.json({ success: true, screen: device.screen, branch: device.branch });
});

app.get('/api/devices/:id/playlist', function(req, res) {
    var devices = readJSON(devicesFile) || {};
    var device = devices[req.params.id];
    var playlists = readJSON(playlistsFile) || defaultPlaylists;
    if (!device) {
        return res.json({ screen: 'doviz', branch: 'merkez', playlist: playlists.varsayilan || null });
    }
    var playlist = device.playlistId ? playlists[device.playlistId] : null;
    res.json({ screen: device.screen, branch: device.branch, playlist: playlist || null });
});

app.put('/api/devices/:id', function(req, res) {
    var devices = readJSON(devicesFile) || {};
    var device = devices[req.params.id];
    if (!device) {
        return res.status(404).json({ error: 'device not found' });
    }
    ['name', 'screen', 'branch', 'playlistId'].forEach(function(key) {
        if (typeof req.body[key] !== 'undefined') { device[key] = req.body[key]; }
    });
    if (typeof req.body.screen !== 'undefined') { device.screenLocked = true; }
    if (typeof req.body.branch !== 'undefined') { device.branchLocked = true; }
    devices[req.params.id] = device;
    writeJSON(devicesFile, devices);
    res.json({ success: true, device: decorateDevice(device) });
});

app.delete('/api/devices/:id', function(req, res) {
    var devices = readJSON(devicesFile) || {};
    delete devices[req.params.id];
    writeJSON(devicesFile, devices);
    res.json({ success: true });
});

// ---- Media Routes ----

var mediaDir = path.join(__dirname, '..', 'data', 'media');
if (!fs.existsSync(mediaDir)) { fs.mkdirSync(mediaDir, { recursive: true }); }

function safeMediaName(name) {
    return String(name || '')
        .replace(/[^a-zA-Z0-9._-]/g, '_')
        .replace(/^\.+/, '')
        .slice(0, 120);
}

app.get('/api/media', function(req, res) {
    var files = fs.readdirSync(mediaDir).filter(function(name) { return name.charAt(0) !== '.'; });
    res.json(files.map(function(name) {
        var stat = fs.statSync(path.join(mediaDir, name));
        return { name: name, url: '/media/' + name, size: stat.size, uploaded: stat.mtime.toISOString() };
    }));
});

app.post('/api/media', express.raw({ type: '*/*', limit: '200mb' }), function(req, res) {
    var name = safeMediaName(req.query.name);
    if (!name) {
        return res.status(400).json({ error: 'name query param required' });
    }
    if (!req.body || !req.body.length) {
        return res.status(400).json({ error: 'empty body' });
    }
    fs.writeFileSync(path.join(mediaDir, name), req.body);
    res.json({ success: true, name: name, url: '/media/' + name });
});

app.delete('/api/media/:name', function(req, res) {
    var target = path.join(mediaDir, safeMediaName(req.params.name));
    if (fs.existsSync(target)) { fs.unlinkSync(target); }
    res.json({ success: true });
});

// ---- Playlist Routes ----

app.get('/api/playlists', function(req, res) {
    var playlists = readJSON(playlistsFile) || defaultPlaylists;
    res.json(Object.keys(playlists).map(function(id) { return playlists[id]; }));
});

app.get('/api/playlists/:id', function(req, res) {
    var playlists = readJSON(playlistsFile) || {};
    if (!playlists[req.params.id]) {
        return res.status(404).json({ error: 'playlist not found' });
    }
    res.json(playlists[req.params.id]);
});

app.post('/api/playlists', function(req, res) {
    var id = req.body.id;
    var name = req.body.name;
    if (!id || !name) {
        return res.status(400).json({ error: 'id and name required' });
    }
    var items = playlistUtils.normalizeItems(req.body.items || []);
    if (!items) {
        return res.status(400).json({ error: 'invalid items' });
    }
    var playlists = readJSON(playlistsFile) || {};
    if (playlists[id]) {
        return res.status(409).json({ error: 'playlist already exists' });
    }
    playlists[id] = { id: id, name: name, items: items };
    writeJSON(playlistsFile, playlists);
    res.json({ success: true, playlist: playlists[id] });
});

app.put('/api/playlists/:id', function(req, res) {
    var playlists = readJSON(playlistsFile) || {};
    var playlist = playlists[req.params.id];
    if (!playlist) {
        return res.status(404).json({ error: 'playlist not found' });
    }
    if (typeof req.body.name !== 'undefined') { playlist.name = req.body.name; }
    if (typeof req.body.items !== 'undefined') {
        var items = playlistUtils.normalizeItems(req.body.items);
        if (!items) {
            return res.status(400).json({ error: 'invalid items' });
        }
        playlist.items = items;
    }
    playlists[req.params.id] = playlist;
    writeJSON(playlistsFile, playlists);
    res.json({ success: true, playlist: playlist });
});

app.delete('/api/playlists/:id', function(req, res) {
    var playlists = readJSON(playlistsFile) || {};
    delete playlists[req.params.id];
    writeJSON(playlistsFile, playlists);
    res.json({ success: true });
});

// ---- Branch Routes ----

app.get('/api/branches', function(req, res) {
    var branches = readJSON(branchesFile) || defaultBranches;
    res.json(branches);
});

app.post('/api/branches', function(req, res) {
    var branches = readJSON(branchesFile) || [];
    var newBranch = { id: req.body.id, name: req.body.name, active: true };
    if (!newBranch.id || !newBranch.name) {
        return res.status(400).json({ error: 'id and name required' });
    }
    var exists = branches.some(function(b) { return b.id === newBranch.id; });
    if (exists) {
        return res.status(409).json({ error: 'Branch already exists' });
    }
    branches.push(newBranch);
    writeJSON(branchesFile, branches);
    // Initialize prices for new branch
    var allPrices = readJSON(dataFile) || {};
    allPrices[newBranch.id] = Object.assign({}, defaultPrices);
    writeJSON(dataFile, allPrices);
    res.json({ success: true, branch: newBranch });
});

app.delete('/api/branches/:id', function(req, res) {
    var branches = readJSON(branchesFile) || [];
    branches = branches.filter(function(b) { return b.id !== req.params.id; });
    writeJSON(branchesFile, branches);
    res.json({ success: true });
});

// Serve static files
app.use('/admin', express.static(path.join(__dirname, '..', 'admin')));
app.use('/display', express.static(path.join(__dirname, '..', 'prototype')));
app.use('/mobile', express.static(path.join(__dirname, '..', 'mobile')));
app.use('/media', express.static(path.join(__dirname, '..', 'data', 'media')));
app.use('/tv', express.static(path.join(__dirname, '..', 'tv', 'common')));

// Root redirect
app.get('/', function(req, res) {
    res.redirect('/admin/');
});

app.listen(PORT, function() {
    console.log('Acar Doviz API running on port ' + PORT);
    console.log('Admin Panel: http://localhost:' + PORT + '/admin/');
    console.log('Doviz Ekrani: http://localhost:' + PORT + '/display/doviz-dikey.html');
    console.log('Altin Ekrani: http://localhost:' + PORT + '/display/altin-dikey.html');
    console.log('Mobil Uygulama: http://localhost:' + PORT + '/mobile/');
});
