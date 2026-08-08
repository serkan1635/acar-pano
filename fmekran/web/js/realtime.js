/**
 * FMEkran gercek zamanli istemci (panel + player).
 *
 * WebSocket varsa degisiklikler aninda gelir; WebSocket kurulamazsa
 * otomatik olarak hafif surum yoklamasina (polling) duser. Boylece
 * paylasimli hostingde de, VPS'te de ayni kod calisir.
 *
 * Kullanim:
 *   FMRT.start({ role:'player', firm:'f1', screenId:'s1', keys:[...],
 *                onChange:fn, onCommand:fn, onStatus:fn });
 */
(function (global) {
    'use strict';

    var POLL_MS = 5000;
    var RETRY_MIN_MS = 2000;
    var RETRY_MAX_MS = 30000;
    var HB_MS = 20000;

    /* Gercek zamanli sunucu adresi: varsayilan olarak sayfanin kendi adresi.
       Ayri sunucu/port kullanilacaksa window.FM_RT_BASE veya localStorage'daki
       fm_rt_base degeri ile gecersiz kilinabilir (ornek: https://ekran.artiekran.net). */
    function rtBase() {
        var base = global.FM_RT_BASE;
        if (!base) { try { base = localStorage.getItem('fm_rt_base'); } catch (e) {} }
        return (base || location.origin).replace(/\/+$/, '');
    }

    function wsUrl(base) {
        var url = base || (rtBase() + '/rt/ws');
        return url.replace(/^http:/, 'ws:').replace(/^https:/, 'wss:');
    }

    var FMRT = {
        opts: null,
        ws: null,
        connected: false,
        revs: {},
        retry: RETRY_MIN_MS,
        pollTimer: null,
        hbTimer: null,

        /** Baglantiyi kapatir (firma degisiminde yeniden start icin). */
        stop: function () {
            this.stopHeartbeat();
            if (this.pollTimer) { clearInterval(this.pollTimer); this.pollTimer = null; }
            this.revs = {};
            this.connected = false;
            if (this.ws) {
                this.ws.onclose = null;
                try { this.ws.close(); } catch (e) {}
                this.ws = null;
            }
        },

        start: function (opts) {
            this.stop();
            this.opts = Object.assign({
                role: 'player',
                firm: null,
                screenId: null,
                keys: [],
                wsUrl: null,
                httpBase: rtBase(),
                onChange: function () {},
                onCommand: function () {},
                onStatus: function () {}
            }, opts || {});
            this.connect();
            this.startPolling();
            return this;
        },

        connect: function () {
            var self = this;
            var socket;
            try {
                socket = new WebSocket(wsUrl(this.opts.wsUrl));
            } catch (e) {
                this.scheduleReconnect();
                return;
            }
            this.ws = socket;

            socket.onopen = function () {
                self.connected = true;
                self.retry = RETRY_MIN_MS;
                self.opts.onStatus({ connected: true, transport: 'ws' });
                socket.send(JSON.stringify(self.opts.role === 'panel'
                    ? { t: 'panel', firm: self.opts.firm }
                    : {
                        t: 'player',
                        firm: self.opts.firm,
                        screenId: self.opts.screenId,
                        keys: self.opts.keys,
                        agent: navigator.userAgent.slice(0, 180),
                        w: screen.width,
                        h: screen.height,
                        app: self.opts.app || 'web'
                    }));
                self.startHeartbeat();
            };

            socket.onmessage = function (event) {
                var msg;
                try { msg = JSON.parse(event.data); } catch (e) { return; }
                if (msg.t === 'chg') {
                    if (self.revs[msg.key] === msg.rev) return;
                    self.revs[msg.key] = msg.rev;
                    self.opts.onChange(msg.key, msg.rev);
                } else if (msg.t === 'cmd') {
                    self.opts.onCommand(msg.action, msg.payload || null);
                } else if (msg.t === 'ready' || msg.t === 'revs') {
                    if (msg.revs) Object.assign(self.revs, msg.revs);
                    if (msg.screens) self.opts.onStatus({ connected: true, transport: 'ws', screens: msg.screens });
                } else if (msg.t === 'screen') {
                    self.opts.onStatus({ connected: true, transport: 'ws', screen: msg.state });
                }
            };

            socket.onclose = function () {
                self.connected = false;
                self.stopHeartbeat();
                self.opts.onStatus({ connected: false, transport: 'poll' });
                self.scheduleReconnect();
            };

            socket.onerror = function () { try { socket.close(); } catch (e) {} };
        },

        scheduleReconnect: function () {
            var self = this;
            setTimeout(function () { self.connect(); }, this.retry);
            this.retry = Math.min(this.retry * 2, RETRY_MAX_MS);
        },

        startHeartbeat: function () {
            var self = this;
            this.stopHeartbeat();
            if (this.opts.role !== 'player') return;
            this.hbTimer = setInterval(function () { self.heartbeat(); }, HB_MS);
            this.heartbeat();
        },

        stopHeartbeat: function () {
            if (this.hbTimer) { clearInterval(this.hbTimer); this.hbTimer = null; }
        },

        heartbeat: function (nowPlaying) {
            if (!this.connected || this.ws.readyState !== 1) return;
            this.ws.send(JSON.stringify({
                t: 'hb',
                nowPlaying: nowPlaying || this.nowPlaying || null,
                w: screen.width,
                h: screen.height,
                app: this.opts.app || 'web'
            }));
        },

        /** Oynatici o an ne gosterdigini bildirir (panelde canli izleme + rapor). */
        setNowPlaying: function (label) {
            this.nowPlaying = label;
        },

        /** WebSocket yoksa surumleri yoklar; degisen anahtar icin onChange tetiklenir. */
        startPolling: function () {
            var self = this;
            if (this.pollTimer) clearInterval(this.pollTimer);
            this.pollTimer = setInterval(function () {
                if (self.connected || !self.opts.keys.length) return;
                fetch(self.opts.httpBase + '/rt/revs?keys=' + encodeURIComponent(self.opts.keys.join(',')),
                      { cache: 'no-store' })
                    .then(function (r) { return r.ok ? r.json() : null; })
                    .then(function (data) {
                        if (!data || !data.revs) return;
                        Object.keys(data.revs).forEach(function (key) {
                            if (self.revs[key] !== data.revs[key]) {
                                self.revs[key] = data.revs[key];
                                self.opts.onChange(key, data.revs[key]);
                            }
                        });
                    })
                    .catch(function () {});
            }, POLL_MS);
        },

        /** Panelden ekrana komut gonderir. */
        command: function (firm, screenId, action, payload) {
            return fetch(this.opts.httpBase + '/rt/command', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ firm: firm, screenId: screenId, action: action, payload: payload || null })
            }).then(function (r) { return r.json(); });
        }
    };

    global.FMRT = FMRT;
}(window));
