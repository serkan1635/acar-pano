/**
 * FMEKRAN TV Launcher (ES5 - Tizen / webOS / Android WebView uyumlu)
 *
 * Gorevi: sunucu adresini saklamak ve <sunucu>/player.html sayfasini tam ekran
 * acmak. Tum yayin mantigi sunucudaki player.html icindedir; sistem guncellenince
 * TV uygulamalarini yeniden derlemek gerekmez.
 */
(function () {
    'use strict';

    var CONFIG_KEY = 'fmekran_tv_server';
    var VERSION = '1.0.0';
    var HEALTH_INTERVAL = 30000;
    var RETRY_INTERVAL = 10000;
    var DEFAULT_SERVER = 'https://akran.aertieakran.net';

    var KEY = {
        ENTER: 13,
        ESC: 27,
        TIZEN_BACK: 10009,
        WEBOS_BACK: 461
    };

    var el = {
        splash: document.getElementById('splash'),
        splashText: document.getElementById('splashText'),
        player: document.getElementById('player'),
        offline: document.getElementById('offline'),
        setup: document.getElementById('setup'),
        server: document.getElementById('server'),
        testBtn: document.getElementById('testBtn'),
        saveBtn: document.getElementById('saveBtn'),
        resetBtn: document.getElementById('resetBtn'),
        testResult: document.getElementById('testResult'),
        deviceInfo: document.getElementById('deviceInfo'),
        versionInfo: document.getElementById('versionInfo')
    };

    var healthTimer = null;
    var playing = false;

    /* ------------------------------------------------------------- yardimcilar */

    function trimSlash(value) {
        return String(value || '').replace(/\/+$/, '');
    }

    function normalizeServer(value) {
        var server = trimSlash(value);
        if (server === '') { return ''; }
        if (!/^https?:\/\//i.test(server)) { server = 'http://' + server; }
        return trimSlash(server);
    }

    function readServer() {
        var fromQuery = queryParam('server');
        if (fromQuery) { return normalizeServer(fromQuery); }
        try {
            return normalizeServer(localStorage.getItem(CONFIG_KEY) || '');
        } catch (e) {
            return '';
        }
    }

    function saveServer(server) {
        try {
            localStorage.setItem(CONFIG_KEY, server);
        } catch (e) {}
    }

    function queryParam(name) {
        var match = new RegExp('[?&]' + name + '=([^&]*)').exec(window.location.search);
        return match ? decodeURIComponent(match[1].replace(/\+/g, ' ')) : '';
    }

    function show(node, visible) {
        if (!node) { return; }
        if (node === el.player) {
            node.style.display = visible ? 'block' : 'none';
            return;
        }
        node.className = node.className.replace(/\s*visible/g, '') + (visible ? ' visible' : '');
    }

    function platform() {
        var ua = navigator.userAgent || '';
        if (/Tizen/i.test(ua)) { return 'tizen'; }
        if (/Web0S|webOS|LG Browser/i.test(ua)) { return 'webos'; }
        if (/Android/i.test(ua)) { return 'android'; }
        return 'web';
    }

    /** Ekranin kararmasini/uykuya gecmesini engeller (platform API'leri opsiyonel). */
    function keepAwake() {
        try {
            if (window.tizen && window.tizen.power) {
                window.tizen.power.request('SCREEN', 'SCREEN_NORMAL');
            }
        } catch (e) {}
        try {
            if (window.webOS && window.webOS.service) {
                window.webOS.service.request('luna://com.webos.settingsservice', {});
            }
        } catch (e) {}
    }

    function request(url, onDone) {
        var xhr = new XMLHttpRequest();
        var done = false;
        function finish(ok) {
            if (done) { return; }
            done = true;
            onDone(ok);
        }
        try {
            xhr.open('GET', url, true);
            xhr.timeout = 8000;
            xhr.onreadystatechange = function () {
                if (xhr.readyState === 4) {
                    finish(xhr.status >= 200 && xhr.status < 400);
                }
            };
            xhr.ontimeout = function () { finish(false); };
            xhr.onerror = function () { finish(false); };
            xhr.send(null);
        } catch (e) {
            finish(false);
        }
    }

    /** Sunucu ayakta mi? player.html'in kullandigi sync.php uzerinden bakilir. */
    function checkServer(server, onDone) {
        request(server + '/sync.php?time=1&_=' + Date.now(), onDone);
    }

    /* ------------------------------------------------------------------ oynatma */

    function playerUrl(server, reset) {
        return server + '/player.html' + (reset ? '?reset=1' : '');
    }

    function startPlayer(server, reset) {
        show(el.setup, false);
        show(el.splash, true);
        el.splashText.innerHTML = 'Sunucuya baglaniliyor...<br>' + server;

        checkServer(server, function (ok) {
            if (!ok) {
                el.splashText.innerHTML = 'Sunucuya ulasilamiyor:<br>' + server
                    + '<br><br>Ayarlar icin GERI / ESC tusuna basin.';
                show(el.offline, true);
                setTimeout(function () { startPlayer(server, false); }, RETRY_INTERVAL);
                return;
            }
            show(el.offline, false);
            el.player.src = playerUrl(server, reset);
            playing = true;
            setTimeout(function () {
                show(el.splash, false);
                show(el.player, true);
            }, 800);
            monitor(server);
        });
    }

    /** Baglanti kesilirse rozet gosterir, geri gelince sayfayi tazeler. */
    function monitor(server) {
        if (healthTimer) { clearInterval(healthTimer); }
        var wasOffline = false;
        healthTimer = setInterval(function () {
            checkServer(server, function (ok) {
                show(el.offline, !ok);
                if (!ok) {
                    wasOffline = true;
                } else if (wasOffline) {
                    wasOffline = false;
                    el.player.src = playerUrl(server, false);
                }
            });
        }, HEALTH_INTERVAL);
    }

    /* -------------------------------------------------------------------- ayarlar */

    function openSetup() {
        var server = readServer() || DEFAULT_SERVER;
        el.server.value = server;
        el.testResult.className = 'result';
        el.testResult.textContent = '';
        show(el.player, false);
        show(el.splash, false);
        show(el.setup, true);
        try { el.server.focus(); } catch (e) {}
    }

    function closeSetup() {
        var server = readServer();
        if (server) { startPlayer(server, false); }
    }

    function bindSetup() {
        el.testBtn.onclick = function () {
            var server = normalizeServer(el.server.value);
            if (!server) {
                el.testResult.className = 'result err';
                el.testResult.textContent = 'Sunucu adresi bos.';
                return;
            }
            el.testResult.className = 'result';
            el.testResult.textContent = 'Test ediliyor...';
            checkServer(server, function (ok) {
                el.testResult.className = 'result ' + (ok ? 'ok' : 'err');
                el.testResult.textContent = ok
                    ? 'Baglanti basarili.'
                    : 'Baglanti kurulamadi. Adresi ve internet baglantisini kontrol edin.';
            });
        };

        el.saveBtn.onclick = function () {
            var server = normalizeServer(el.server.value);
            if (!server) {
                el.testResult.className = 'result err';
                el.testResult.textContent = 'Sunucu adresi bos.';
                return;
            }
            saveServer(server);
            startPlayer(server, false);
        };

        el.resetBtn.onclick = function () {
            var server = normalizeServer(el.server.value) || readServer();
            if (!server) { return; }
            saveServer(server);
            startPlayer(server, true);
        };
    }

    function bindKeys() {
        document.addEventListener('keydown', function (event) {
            var code = event.keyCode;
            var setupOpen = /visible/.test(el.setup.className);

            if (code === KEY.TIZEN_BACK || code === KEY.WEBOS_BACK || code === KEY.ESC) {
                if (setupOpen) {
                    closeSetup();
                } else {
                    openSetup();
                }
                event.preventDefault();
                return;
            }

            if (setupOpen && code === KEY.ENTER && event.target === el.server) {
                el.saveBtn.onclick();
            }
        }, false);

        try {
            if (window.tizen && window.tizen.tvinputdevice) {
                window.tizen.tvinputdevice.registerKey('Back');
            }
        } catch (e) {}
    }

    /* ------------------------------------------------------------------- baslat */

    function init() {
        el.deviceInfo.textContent = 'Platform: ' + platform();
        el.versionInfo.textContent = 'Launcher v' + VERSION;
        bindSetup();
        bindKeys();
        keepAwake();

        var server = readServer();
        if (queryParam('setup') === '1' || !server) {
            openSetup();
            return;
        }
        startPlayer(server, queryParam('reset') === '1');
    }

    if (document.readyState === 'complete' || document.readyState === 'interactive') {
        init();
    } else {
        document.addEventListener('DOMContentLoaded', init, false);
    }

    window.addEventListener('online', function () {
        if (playing) {
            var server = readServer();
            if (server) { startPlayer(server, false); }
        }
    }, false);
}());
