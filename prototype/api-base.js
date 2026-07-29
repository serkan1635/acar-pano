/*
 * Ortak API adres cozucu (ES5).
 *
 * - ?api=https://sunucu  ile disaridan zorlanabilir (TV uygulamalari bunu kullanir).
 * - Rewrite calismayan paylasimli hostinglerde otomatik olarak /api/index.php adresine duser.
 */
(function (global) {
    'use strict';

    var STORE_KEY = 'acar_api_base';

    function param(name) {
        var match = new RegExp('[?&]' + name + '=([^&#]*)').exec(global.location.search);
        return match ? decodeURIComponent(match[1].replace(/\+/g, ' ')) : '';
    }

    function trimSlash(value) { return String(value || '').replace(/\/+$/, ''); }

    var forced = trimSlash(param('api'));
    var origin = forced || trimSlash(global.location.origin || (global.location.protocol + '//' + global.location.host));

    var cached = null;
    try { cached = localStorage.getItem(STORE_KEY); } catch (e) { cached = null; }

    var base = cached && cached.indexOf(origin) === 0 ? cached : origin + '/api';
    var fallback = origin + '/api/index.php';
    var switched = false;

    function remember(value) {
        base = value;
        try { localStorage.setItem(STORE_KEY, value); } catch (e) {}
    }

    var AcarApi = {
        origin: function () { return origin; },
        base: function () { return base; },
        url: function (path) {
            return base + (path.charAt(0) === '/' ? path : '/' + path);
        },
        bust: function (path) {
            var url = AcarApi.url(path);
            return url + (url.indexOf('?') === -1 ? '?' : '&') + '_t=' + Date.now();
        },
        /** GET + JSON; rewrite yoksa index.php adresine bir kez otomatik gecer. */
        get: function (path, onSuccess, onError) {
            var xhr = new XMLHttpRequest();
            xhr.open('GET', AcarApi.bust(path), true);
            xhr.timeout = 12000;
            xhr.onreadystatechange = function () {
                if (xhr.readyState !== 4) { return; }
                if (xhr.status >= 200 && xhr.status < 300) {
                    var data = null;
                    try { data = JSON.parse(xhr.responseText); } catch (e) { data = null; }
                    if (data) { return onSuccess(data); }
                    if (onError) { onError(new Error('gecersiz JSON')); }
                    return;
                }
                if ((xhr.status === 404 || xhr.status === 403 || xhr.status === 0) && !switched && base !== fallback) {
                    switched = true;
                    remember(fallback);
                    return AcarApi.get(path, onSuccess, onError);
                }
                if (onError) { onError(new Error('HTTP ' + xhr.status)); }
            };
            xhr.ontimeout = function () { if (onError) { onError(new Error('zaman asimi')); } };
            xhr.onerror = function () { if (onError) { onError(new Error('ag hatasi')); } };
            xhr.send(null);
        }
    };

    global.AcarApi = AcarApi;
})(window);
