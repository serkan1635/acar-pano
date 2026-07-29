/*
 * Acar Digital Signage - TV / kiosk player launcher (ES5, Tizen + webOS + Android WebView).
 *
 * Sunucudan (uzak) oynatma listesi cekilir; liste yoksa fiyat ekranlari donusumlu gosterilir.
 * Cihaz kendini sunucuya kaydeder ve periyodik "heartbeat" gonderir.
 */
(function () {
    'use strict';

    var CONFIG_KEY = 'acar_tv_config';
    var DEVICE_KEY = 'acar_tv_device_id';
    var API_PATH_KEY = 'acar_tv_api_path';
    var VERSION = '1.0.0';
    var DEFAULT_SERVER = 'https://akran.aertieakran.net';

    var HEALTH_INTERVAL = 15000;
    var HEARTBEAT_INTERVAL = 60000;
    var CONFIG_POLL_INTERVAL = 30000;
    var FRAME_REFRESH_INTERVAL = 1800000;

    var KEY = { ENTER: 13, ESC: 27, LEFT: 37, UP: 38, RIGHT: 39, DOWN: 40, TIZEN_BACK: 10009, WEBOS_BACK: 461 };

    var config = null;
    var device = { id: null, platform: 'web', model: 'unknown' };
    var healthTimer = null;
    var heartbeatTimer = null;
    var configTimer = null;
    var frameTimer = null;
    var rotateTimer = null;
    var failCount = 0;
    var playlist = null;
    var playlistIndex = 0;

    /* ------------------------------------------------------------------ util */

    function $(id) { return document.getElementById(id); }

    function show(screenId) {
        var screens = document.querySelectorAll('.screen');
        for (var i = 0; i < screens.length; i++) {
            screens[i].className = screens[i].className.replace(/\s*active/g, '');
        }
        $(screenId).className += ' active';
    }

    function trimSlash(url) { return String(url || '').replace(/\/+$/, ''); }

    function readConfig() {
        var raw = null;
        try { raw = localStorage.getItem(CONFIG_KEY); } catch (e) { raw = null; }
        var parsed = null;
        if (raw) { try { parsed = JSON.parse(raw); } catch (e2) { parsed = null; } }
        return {
            server: trimSlash(parsed && parsed.server ? parsed.server : (queryParam('server') || DEFAULT_SERVER)),
            screen: (parsed && parsed.screen) || queryParam('screen') || 'doviz',
            branch: (parsed && parsed.branch) || queryParam('branch') || 'merkez',
            rotateSeconds: parseInt((parsed && parsed.rotateSeconds) || queryParam('rotate') || 30, 10)
        };
    }

    function writeConfig(next) {
        config = next;
        try { localStorage.setItem(CONFIG_KEY, JSON.stringify(next)); } catch (e) {}
    }

    function queryParam(name) {
        var match = new RegExp('[?&]' + name + '=([^&#]*)').exec(window.location.search);
        return match ? decodeURIComponent(match[1].replace(/\+/g, ' ')) : '';
    }

    function deviceId() {
        var id = null;
        try { id = localStorage.getItem(DEVICE_KEY); } catch (e) {}
        if (!id) {
            id = 'dev-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1e6).toString(36);
            try { localStorage.setItem(DEVICE_KEY, id); } catch (e2) {}
        }
        return id;
    }

    function request(method, url, body, onDone) {
        var xhr = new XMLHttpRequest();
        var finished = false;
        function done(err, data) {
            if (finished) { return; }
            finished = true;
            onDone(err, data);
        }
        try { xhr.open(method, url, true); } catch (e) { return done(e); }
        xhr.timeout = 10000;
        if (body) { xhr.setRequestHeader('Content-Type', 'application/json'); }
        xhr.onreadystatechange = function () {
            if (xhr.readyState !== 4) { return; }
            if (xhr.status >= 200 && xhr.status < 300) {
                var parsed = null;
                try { parsed = JSON.parse(xhr.responseText); } catch (e3) { parsed = null; }
                done(null, parsed);
            } else {
                done(new Error('HTTP ' + xhr.status));
            }
        };
        xhr.ontimeout = function () { done(new Error('timeout')); };
        xhr.onerror = function () { done(new Error('network')); };
        try { xhr.send(body ? JSON.stringify(body) : null); } catch (e4) { done(e4); }
    }

    function cacheBust(url) {
        return url + (url.indexOf('?') === -1 ? '?' : '&') + '_t=' + Date.now();
    }

    /* Rewrite calismayan paylasimli hostinglerde /api/index.php adresine dusulur. */
    var apiPath = '/api';
    try { apiPath = localStorage.getItem(API_PATH_KEY) || '/api'; } catch (e) {}

    function apiUrl(server, path) {
        return trimSlash(server) + apiPath + path;
    }

    function api(method, server, path, body, onDone, retried) {
        request(method, apiUrl(server, path), body, function (err, data) {
            if (err && !retried && apiPath === '/api') {
                apiPath = '/api/index.php';
                try { localStorage.setItem(API_PATH_KEY, apiPath); } catch (e) {}
                return api(method, server, path, body, onDone, true);
            }
            onDone(err, data);
        });
    }

    function mediaUrl(server, url) {
        if (/^https?:/i.test(url)) { return url; }
        return trimSlash(server) + (url.charAt(0) === '/' ? url : '/' + url);
    }

    /* -------------------------------------------------------------- platform */

    function detectPlatform() {
        var id = deviceId();
        var platform = 'web';
        var model = navigator.userAgent;
        if (window.tizen) {
            platform = 'tizen';
            try { model = window.tizen.systeminfo ? 'Samsung Tizen TV' : 'tizen'; } catch (e) { model = 'tizen'; }
        } else if (window.webOS || window.PalmSystem) {
            platform = 'webos';
            model = 'LG webOS TV';
        } else if (/Android/i.test(navigator.userAgent)) {
            platform = 'android';
        }
        device = { id: id, platform: platform, model: model };
        $('device-info').innerHTML = device.platform.toUpperCase() + ' &middot; ' + device.id;
        $('app-version').innerHTML = VERSION;
    }

    function keepScreenOn() {
        try {
            if (window.tizen && window.tizen.power) {
                window.tizen.power.request('SCREEN', 'SCREEN_NORMAL');
            }
        } catch (e) {}
    }

    function registerPlatformKeys() {
        try {
            if (window.tizen && window.tizen.tvinputdevice) {
                window.tizen.tvinputdevice.registerKey('Back');
            }
        } catch (e) {}
        if (window.webOS) {
            document.addEventListener('webOSRelaunch', function () { start(); }, false);
        }
    }

    /* ---------------------------------------------------------------- player */

    function displayUrl(screen) {
        var page = screen === 'altin' ? 'altin-dikey.html' : 'doviz-dikey.html';
        return config.server + '/display/' + page +
            '?branch=' + encodeURIComponent(config.branch) +
            '&api=' + encodeURIComponent(config.server);
    }

    function itemUrl(item) {
        if (!item) { return displayUrl(config.screen); }
        if (item.type === 'doviz' || item.type === 'altin') { return displayUrl(item.type); }
        if (item.type === 'url' && item.url) { return item.url; }
        if ((item.type === 'image' || item.type === 'video') && item.url) {
            return config.server + '/display/media.html?type=' + item.type +
                '&src=' + encodeURIComponent(mediaUrl(config.server, item.url));
        }
        return displayUrl(config.screen);
    }

    function loadFrame(url) {
        $('display-frame').src = cacheBust(url);
    }

    function playCurrent() {
        var item = playlist && playlist.items && playlist.items.length
            ? playlist.items[playlistIndex % playlist.items.length]
            : null;
        loadFrame(itemUrl(item));

        var seconds = item && item.duration ? item.duration : config.rotateSeconds;
        clearTimeout(rotateTimer);
        var rotating = (playlist && playlist.items && playlist.items.length > 1) || config.screen === 'rotate';
        if (rotating) {
            rotateTimer = setTimeout(next, Math.max(5, seconds) * 1000);
        }
    }

    function next() {
        if (playlist && playlist.items && playlist.items.length) {
            playlistIndex = (playlistIndex + 1) % playlist.items.length;
        } else if (config.screen === 'rotate') {
            playlistIndex = (playlistIndex + 1) % 2;
            playlist = { items: [{ type: 'doviz' }, { type: 'altin' }] };
        }
        playCurrent();
    }

    function startPlayback() {
        show('player');
        if (config.screen === 'rotate' && !playlist) {
            playlist = { items: [{ type: 'doviz' }, { type: 'altin' }] };
        }
        playCurrent();
        fadeHint();
        scheduleTimers();
    }

    function fadeHint() {
        var hint = $('hint-bar');
        hint.className = 'hint-bar';
        setTimeout(function () { hint.className = 'hint-bar faded'; }, 8000);
    }

    function scheduleTimers() {
        clearInterval(healthTimer);
        clearInterval(heartbeatTimer);
        clearInterval(configTimer);
        clearInterval(frameTimer);
        healthTimer = setInterval(checkHealth, HEALTH_INTERVAL);
        heartbeatTimer = setInterval(sendHeartbeat, HEARTBEAT_INTERVAL);
        configTimer = setInterval(fetchPlaylist, CONFIG_POLL_INTERVAL);
        frameTimer = setInterval(playCurrent, FRAME_REFRESH_INTERVAL);
        sendHeartbeat();
    }

    function setOffline(offline) {
        $('offline-badge').className = 'offline-badge' + (offline ? '' : ' hidden');
    }

    function checkHealth() {
        api('GET', config.server, cacheBust('/prices?branch=' + encodeURIComponent(config.branch)), null,
            function (err) {
                if (err) {
                    failCount++;
                    setOffline(true);
                    if (failCount >= 3) { failCount = 0; playCurrent(); }
                } else {
                    failCount = 0;
                    setOffline(false);
                }
            });
    }

    function sendHeartbeat() {
        api('POST', config.server, '/devices/heartbeat', {
            deviceId: device.id,
            platform: device.platform,
            model: device.model,
            version: VERSION,
            screen: config.screen,
            branch: config.branch,
            currentItem: playlistIndex
        }, function () {});
    }

    function fetchPlaylist() {
        api('GET', config.server, cacheBust('/devices/' + encodeURIComponent(device.id) + '/playlist'), null,
            function (err, data) {
                if (err || !data) { return; }
                if (data.branch) { config.branch = data.branch; }
                if (data.screen) { config.screen = data.screen; }
                writeConfig(config);
                var incoming = data.playlist && data.playlist.items && data.playlist.items.length ? data.playlist : null;
                var changed = JSON.stringify(incoming) !== JSON.stringify(playlist);
                playlist = incoming;
                if (changed) { playlistIndex = 0; playCurrent(); }
            });
    }

    /* ----------------------------------------------------------------- setup */

    function openSetup() {
        clearTimeout(rotateTimer);
        clearInterval(healthTimer);
        clearInterval(configTimer);
        clearInterval(frameTimer);
        $('in-server').value = config.server;
        $('in-branch').value = config.branch;
        markOptions('screen', config.screen);
        markOptions('rotateSeconds', String(config.rotateSeconds));
        $('test-result').innerHTML = '';
        $('test-result').className = 'test-result';
        show('setup');
        focusIndex(0);
    }

    function markOptions(field, value) {
        var options = document.querySelectorAll('.option[data-field="' + field + '"]');
        for (var i = 0; i < options.length; i++) {
            var selected = options[i].getAttribute('data-value') === String(value);
            options[i].className = 'option focusable' + (selected ? ' selected' : '');
        }
    }

    function selectedOption(field, fallback) {
        var selected = document.querySelector('.option[data-field="' + field + '"].selected');
        return selected ? selected.getAttribute('data-value') : fallback;
    }

    function collectConfig() {
        return {
            server: trimSlash($('in-server').value),
            screen: selectedOption('screen', 'doviz'),
            branch: $('in-branch').value.replace(/^\s+|\s+$/g, '') || 'merkez',
            rotateSeconds: parseInt(selectedOption('rotateSeconds', 30), 10)
        };
    }

    function testConnection(onOk) {
        var next = collectConfig();
        var result = $('test-result');
        if (!next.server) {
            result.className = 'test-result fail';
            result.innerHTML = 'Sunucu adresi bos olamaz.';
            return;
        }
        result.className = 'test-result';
        result.innerHTML = 'Baglanti test ediliyor...';
        api('GET', next.server, cacheBust('/prices?branch=' + encodeURIComponent(next.branch)), null,
            function (err, data) {
                if (err || !data) {
                    result.className = 'test-result fail';
                    result.innerHTML = 'Baglanti kurulamadi: ' + (err ? err.message : 'gecersiz yanit');
                    return;
                }
                result.className = 'test-result ok';
                result.innerHTML = 'Baglanti basarili (sube: ' + (data.branch || next.branch) + ')';
                if (onOk) { onOk(next); }
            });
    }

    function saveAndStart() {
        var next = collectConfig();
        if (!next.server) {
            $('test-result').className = 'test-result fail';
            $('test-result').innerHTML = 'Sunucu adresi bos olamaz.';
            return;
        }
        writeConfig(next);
        registerDevice();
        start();
    }

    function registerDevice() {
        api('POST', config.server, '/devices/register', {
            deviceId: device.id,
            platform: device.platform,
            model: device.model,
            version: VERSION,
            screen: config.screen,
            branch: config.branch
        }, function () {});
    }

    /* ------------------------------------------------------------ navigation */

    function focusables() {
        var nodes = document.querySelectorAll('#setup .focusable');
        var list = [];
        for (var i = 0; i < nodes.length; i++) { list.push(nodes[i]); }
        return list;
    }

    var focusPos = 0;

    function focusIndex(index) {
        var list = focusables();
        if (!list.length) { return; }
        focusPos = (index + list.length) % list.length;
        for (var i = 0; i < list.length; i++) {
            list[i].className = list[i].className.replace(/\s*dpad-focus/g, '');
        }
        var target = list[focusPos];
        target.className += ' dpad-focus';
        try { target.focus(); } catch (e) {}
    }

    function moveFocus(delta) { focusIndex(focusPos + delta); }

    function activateFocused() {
        var list = focusables();
        var target = list[focusPos];
        if (!target) { return; }
        if (target.tagName === 'BUTTON') { target.click(); }
    }

    function onKeyDown(event) {
        var code = event.keyCode;
        var isBack = code === KEY.TIZEN_BACK || code === KEY.WEBOS_BACK || code === KEY.ESC;
        var setupOpen = $('setup').className.indexOf('active') !== -1;

        if (isBack) {
            event.preventDefault();
            if (setupOpen) {
                if (config.server) { start(); }
            } else {
                openSetup();
            }
            return;
        }

        if (!setupOpen) {
            if (code === KEY.RIGHT || code === KEY.DOWN) { next(); }
            return;
        }

        if (code === KEY.UP) { event.preventDefault(); moveFocus(-1); }
        else if (code === KEY.DOWN) { event.preventDefault(); moveFocus(1); }
        else if (code === KEY.ENTER) { activateFocused(); }
    }

    /* ------------------------------------------------------------------ boot */

    function start() {
        config = readConfig();
        if (!config.server) {
            $('splash-status').innerHTML = 'Sunucu adresi tanimli degil';
            openSetup();
            return;
        }
        show('splash');
        $('splash-status').innerHTML = 'Sunucuya baglaniliyor: ' + config.server;
        api('GET', config.server, cacheBust('/prices?branch=' + encodeURIComponent(config.branch)), null,
            function (err) {
                if (err) {
                    $('splash-status').innerHTML = 'Baglanti yok, 10 saniye sonra yeniden denenecek...';
                    setTimeout(start, 10000);
                    return;
                }
                registerDevice();
                fetchPlaylist();
                startPlayback();
            });
    }

    function init() {
        detectPlatform();
        keepScreenOn();
        registerPlatformKeys();
        document.addEventListener('keydown', onKeyDown, false);

        $('btn-test').onclick = function () { testConnection(null); };
        $('btn-save').onclick = saveAndStart;

        var options = document.querySelectorAll('.option');
        for (var i = 0; i < options.length; i++) {
            options[i].onclick = function () {
                markOptions(this.getAttribute('data-field'), this.getAttribute('data-value'));
            };
        }

        start();
    }

    if (document.readyState === 'complete' || document.readyState === 'interactive') {
        init();
    } else {
        document.addEventListener('DOMContentLoaded', init, false);
    }
})();
