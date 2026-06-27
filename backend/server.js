var express = require('express');
var cors = require('cors');
var fs = require('fs');
var path = require('path');

var app = express();
var PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Data file path
var dataFile = path.join(__dirname, '..', 'data', 'prices.json');
var branchesFile = path.join(__dirname, '..', 'data', 'branches.json');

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

// Initialize data files if they don't exist
if (!fs.existsSync(dataFile)) {
    fs.writeFileSync(dataFile, JSON.stringify({ merkez: defaultPrices }, null, 2));
}
if (!fs.existsSync(branchesFile)) {
    fs.writeFileSync(branchesFile, JSON.stringify(defaultBranches, null, 2));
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
