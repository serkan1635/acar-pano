/*
 * Yonetim paneli ortak API katmani.
 *
 * - Alt klasor kurulumlarinda da calisir (ornek: /panel/admin/ -> /panel/api).
 * - Rewrite yoksa otomatik olarak /api/index.php adresine duser.
 * - PUT/DELETE engelleyen hostinglerde POST + X-HTTP-Method-Override kullanilir.
 */
(function (global) {
    'use strict';

    var PATH_KEY = 'acar_admin_api_path';
    var KEY_HEADER = 'acar_admin_api_key';

    function rootPath() {
        var path = global.location.pathname.replace(/\/admin\/[^/]*$/, '').replace(/\/admin\/?$/, '');
        return path.replace(/\/+$/, '');
    }

    var root = global.location.origin + rootPath();
    var apiPath = null;
    try { apiPath = localStorage.getItem(PATH_KEY); } catch (e) {}
    apiPath = apiPath || '/api';

    function setApiPath(value) {
        apiPath = value;
        try { localStorage.setItem(PATH_KEY, value); } catch (e) {}
    }

    function url(path) {
        return root + apiPath + (path.charAt(0) === '/' ? path : '/' + path);
    }

    function headers(hasBody) {
        var result = {};
        if (hasBody) { result['Content-Type'] = 'application/json'; }
        var key = null;
        try { key = localStorage.getItem(KEY_HEADER); } catch (e) {}
        if (key) { result['X-Api-Key'] = key; }
        return result;
    }

    function request(method, path, body, isRetry) {
        var useOverride = method === 'PUT' || method === 'DELETE';
        var options = {
            method: useOverride ? 'POST' : method,
            credentials: 'same-origin',
            headers: headers(!!body)
        };
        if (useOverride) { options.headers['X-HTTP-Method-Override'] = method; }
        if (body) { options.body = JSON.stringify(body); }

        return fetch(url(path), options).then(function (response) {
            if (response.status === 404 && !isRetry && apiPath === '/api') {
                setApiPath('/api/index.php');
                return request(method, path, body, true);
            }
            return response.json().catch(function () { return {}; }).then(function (data) {
                if (response.status === 401) {
                    var err = new Error(data.error || 'yetkisiz');
                    err.status = 401;
                    throw err;
                }
                if (!response.ok) {
                    throw new Error(data.error || ('HTTP ' + response.status));
                }
                return data;
            });
        });
    }

    global.AdminApi = {
        root: function () { return root; },
        url: url,
        get: function (path) { return request('GET', path, null); },
        post: function (path, body) { return request('POST', path, body); },
        put: function (path, body) { return request('PUT', path, body); },
        del: function (path) { return request('DELETE', path, null); },
        uploadMedia: function (file) {
            return fetch(url('/media?name=' + encodeURIComponent(file.name)), {
                method: 'POST',
                credentials: 'same-origin',
                headers: headers(false),
                body: file
            }).then(function (response) {
                return response.json().then(function (data) {
                    if (!response.ok) { throw new Error(data.error || ('HTTP ' + response.status)); }
                    return data;
                });
            });
        },
        login: function (password) { return request('POST', '/login', { password: password }); },
        logout: function () { return request('POST', '/logout', {}); },
        session: function () { return request('GET', '/session', null); },
        events: function () {
            return typeof EventSource === 'undefined' ? null : new EventSource(url('/events'));
        },
        /** Yetkisiz yanitta giris sayfasina yonlendirir. */
        guard: function (error) {
            if (error && error.status === 401) {
                global.location.href = 'giris.html?next=' + encodeURIComponent(global.location.pathname);
                return true;
            }
            return false;
        }
    };
})(window);
