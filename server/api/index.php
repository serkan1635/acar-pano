<?php
/**
 * Acar Digital Signage - PHP API (tek giris noktasi).
 *
 * Rewrite varsa:   /api/prices
 * Rewrite yoksa:   /api/index.php/prices   veya   /api/index.php?path=prices
 */

declare(strict_types=1);

require __DIR__ . '/lib.php';

send_cors_headers();

if (request_method() === 'OPTIONS') {
    http_response_code(204);
    exit;
}

ensure_seed_data();

$method = request_method();
$segments = request_segments();
$resource = $segments[0] ?? '';
$body = in_array($method, ['POST', 'PUT', 'PATCH'], true) ? json_body() : [];

switch ($resource) {
    case '':
    case 'health':
        json_response(['ok' => true, 'service' => 'acar-signage', 'time' => now_iso()]);
        // no break

    case 'version':
        $prices = read_data('prices', []);
        $stamp = '';
        foreach ($prices as $branchPrices) {
            if (is_array($branchPrices) && isset($branchPrices['_lastUpdated'])) {
                $stamp = max($stamp, (string) $branchPrices['_lastUpdated']);
            }
        }
        json_response(['lastUpdated' => $stamp, 'time' => now_iso()]);
        // no break

    case 'login':
        handle_login($method, $body);
        // no break

    case 'logout':
        start_session_once();
        $_SESSION = [];
        session_destroy();
        json_response(['success' => true]);
        // no break

    case 'session':
        json_response([
            'authenticated' => is_authenticated(),
            'passwordSet' => config()['admin_password_hash'] !== '',
        ]);
        // no break

    case 'prices':
        handle_prices($method, $segments, $body);
        // no break

    case 'events':
        handle_events();
        // no break

    case 'branches':
        handle_branches($method, $segments, $body);
        // no break

    case 'devices':
        handle_devices($method, $segments, $body);
        // no break

    case 'playlists':
        handle_playlists($method, $segments, $body);
        // no break

    case 'media':
        handle_media($method, $segments);
        // no break

    default:
        fail('not found: ' . $resource, 404);
}

/* ------------------------------------------------------------------ handlers */

function handle_login(string $method, array $body): void
{
    if ($method !== 'POST') {
        fail('method not allowed', 405);
    }
    $hash = config()['admin_password_hash'];
    if ($hash === '') {
        fail('admin_password_hash tanimli degil (api/config.php)', 503);
    }
    $password = (string) ($body['password'] ?? '');
    if ($password === '' || !password_verify($password, $hash)) {
        fail('gecersiz sifre', 401);
    }
    start_session_once();
    $_SESSION['acar_admin'] = true;
    json_response(['success' => true]);
}

function handle_prices(string $method, array $segments, array $body): void
{
    $prices = read_data('prices', ['merkez' => default_prices()]);

    if ($method === 'GET') {
        if (($segments[1] ?? '') === 'all') {
            json_response($prices);
        }
        $branch = (string) ($_GET['branch'] ?? 'merkez');
        $selected = $prices[$branch] ?? (reset($prices) ?: default_prices());
        json_response(['branch' => $branch, 'prices' => $selected, 'timestamp' => now_iso()]);
    }

    require_auth();

    if ($method !== 'PUT' && $method !== 'POST') {
        fail('method not allowed', 405);
    }

    $branch = (string) ($body['branch'] ?? 'merkez');
    if (!isset($prices[$branch])) {
        $prices[$branch] = default_prices();
    }

    $key = $segments[1] ?? '';
    if ($key !== '') {
        $value = $body['value'] ?? null;
        if ($value === null || $value === '') {
            fail('value field required');
        }
        $prices[$branch][$key] = (string) $value;
    } else {
        $updates = $body['prices'] ?? null;
        if (!is_array($updates)) {
            fail('prices field required');
        }
        foreach ($updates as $updateKey => $updateValue) {
            if (is_string($updateKey) && preg_match('/^(buy|sell)_[a-z]+$/', $updateKey)) {
                $prices[$branch][$updateKey] = (string) $updateValue;
            }
        }
    }

    $prices[$branch]['_lastUpdated'] = now_iso();
    write_data('prices', $prices);
    json_response(['success' => true, 'branch' => $branch, 'prices' => $prices[$branch]]);
}

/** Kisa omurlu SSE: 25 saniye yayin yapar, istemci otomatik yeniden baglanir. */
function handle_events(): void
{
    @set_time_limit(40);
    ignore_user_abort(false);
    header('Content-Type: text/event-stream');
    header('Cache-Control: no-cache');
    header('X-Accel-Buffering: no');
    while (ob_get_level() > 0) {
        ob_end_flush();
    }

    $branch = (string) ($_GET['branch'] ?? 'merkez');
    echo "data: {\"connected\":true}\n\n";
    flush();

    $file = data_file('prices');
    $lastHash = is_file($file) ? md5_file($file) : '';
    $deadline = time() + 25;

    while (time() < $deadline) {
        clearstatcache(true, $file);
        $hash = is_file($file) ? md5_file($file) : '';
        if ($hash !== $lastHash) {
            $lastHash = $hash;
            $prices = read_data('prices', []);
            $payload = json_encode([
                'branch' => $branch,
                'prices' => $prices[$branch] ?? (reset($prices) ?: []),
                'timestamp' => now_iso(),
            ], JSON_UNESCAPED_UNICODE);
            echo "event: price-update\ndata: {$payload}\n\n";
            flush();
        }
        if (connection_aborted()) {
            break;
        }
        usleep(900000);
    }
    echo ": keep-alive\n\n";
    flush();
    exit;
}

function handle_branches(string $method, array $segments, array $body): void
{
    $branches = read_data('branches', []);

    if ($method === 'GET') {
        json_response($branches);
    }

    require_auth();

    if ($method === 'POST') {
        $id = (string) ($body['id'] ?? '');
        $name = (string) ($body['name'] ?? '');
        if ($id === '' || $name === '') {
            fail('id and name required');
        }
        foreach ($branches as $branch) {
            if (($branch['id'] ?? '') === $id) {
                fail('branch already exists', 409);
            }
        }
        $branches[] = ['id' => $id, 'name' => $name, 'active' => true];
        write_data('branches', $branches);

        $prices = read_data('prices', []);
        if (!isset($prices[$id])) {
            $prices[$id] = default_prices();
            write_data('prices', $prices);
        }
        json_response(['success' => true, 'branch' => ['id' => $id, 'name' => $name, 'active' => true]]);
    }

    if ($method === 'DELETE') {
        $id = $segments[1] ?? '';
        $branches = array_values(array_filter($branches, static fn($b) => ($b['id'] ?? '') !== $id));
        write_data('branches', $branches);
        json_response(['success' => true]);
    }

    fail('method not allowed', 405);
}

function handle_devices(string $method, array $segments, array $body): void
{
    $devices = read_data('devices', []);
    $action = $segments[1] ?? '';

    if ($method === 'POST' && ($action === 'register' || $action === 'heartbeat')) {
        $id = (string) ($body['deviceId'] ?? '');
        if ($id === '') {
            fail('deviceId required');
        }
        $device = $devices[$id] ?? [
            'id' => $id,
            'name' => (string) ($body['model'] ?? $id),
            'playlistId' => 'varsayilan',
            'firstSeen' => now_iso(),
        ];
        foreach (['platform', 'model', 'version'] as $key) {
            if (!empty($body[$key])) {
                $device[$key] = (string) $body[$key];
            }
        }
        if ($action === 'register') {
            if (!empty($body['screen']) && empty($device['screenLocked'])) {
                $device['screen'] = (string) $body['screen'];
            }
            if (!empty($body['branch']) && empty($device['branchLocked'])) {
                $device['branch'] = (string) $body['branch'];
            }
        }
        $device['screen'] = $device['screen'] ?? 'doviz';
        $device['branch'] = $device['branch'] ?? 'merkez';
        $device['lastSeen'] = now_iso();
        $devices[$id] = $device;
        write_data('devices', $devices);
        json_response(['success' => true, 'screen' => $device['screen'], 'branch' => $device['branch'], 'device' => decorate_device($device)]);
    }

    if ($method === 'GET' && $action === '') {
        $list = [];
        foreach ($devices as $device) {
            $list[] = decorate_device($device);
        }
        json_response($list);
    }

    if ($method === 'GET' && ($segments[2] ?? '') === 'playlist') {
        $playlists = read_data('playlists', default_playlists());
        $device = $devices[$action] ?? null;
        if ($device === null) {
            json_response(['screen' => 'doviz', 'branch' => 'merkez', 'playlist' => $playlists['varsayilan'] ?? null]);
        }
        $playlistId = (string) ($device['playlistId'] ?? '');
        json_response([
            'screen' => $device['screen'] ?? 'doviz',
            'branch' => $device['branch'] ?? 'merkez',
            'playlist' => $playlists[$playlistId] ?? null,
        ]);
    }

    require_auth();

    if ($method === 'PUT' && $action !== '') {
        if (!isset($devices[$action])) {
            fail('device not found', 404);
        }
        $device = $devices[$action];
        foreach (['name', 'screen', 'branch', 'playlistId'] as $key) {
            if (array_key_exists($key, $body)) {
                $device[$key] = (string) $body[$key];
            }
        }
        if (array_key_exists('screen', $body)) {
            $device['screenLocked'] = true;
        }
        if (array_key_exists('branch', $body)) {
            $device['branchLocked'] = true;
        }
        $devices[$action] = $device;
        write_data('devices', $devices);
        json_response(['success' => true, 'device' => decorate_device($device)]);
    }

    if ($method === 'DELETE' && $action !== '') {
        unset($devices[$action]);
        write_data('devices', $devices);
        json_response(['success' => true]);
    }

    fail('method not allowed', 405);
}

function handle_playlists(string $method, array $segments, array $body): void
{
    $playlists = read_data('playlists', default_playlists());
    $id = $segments[1] ?? '';

    if ($method === 'GET') {
        if ($id !== '') {
            if (!isset($playlists[$id])) {
                fail('playlist not found', 404);
            }
            json_response($playlists[$id]);
        }
        json_response(array_values($playlists));
    }

    require_auth();

    if ($method === 'POST') {
        $newId = preg_replace('/[^a-z0-9_-]/', '', strtolower((string) ($body['id'] ?? ''))) ?? '';
        $name = (string) ($body['name'] ?? '');
        if ($newId === '' || $name === '') {
            fail('id and name required');
        }
        if (isset($playlists[$newId])) {
            fail('playlist already exists', 409);
        }
        $items = normalize_items($body['items'] ?? []);
        if ($items === null) {
            fail('invalid items');
        }
        $playlists[$newId] = ['id' => $newId, 'name' => $name, 'items' => $items];
        write_data('playlists', $playlists);
        json_response(['success' => true, 'playlist' => $playlists[$newId]]);
    }

    if ($method === 'PUT' && $id !== '') {
        if (!isset($playlists[$id])) {
            fail('playlist not found', 404);
        }
        if (array_key_exists('name', $body)) {
            $playlists[$id]['name'] = (string) $body['name'];
        }
        if (array_key_exists('items', $body)) {
            $items = normalize_items($body['items']);
            if ($items === null) {
                fail('invalid items');
            }
            $playlists[$id]['items'] = $items;
        }
        write_data('playlists', $playlists);
        json_response(['success' => true, 'playlist' => $playlists[$id]]);
    }

    if ($method === 'DELETE' && $id !== '') {
        unset($playlists[$id]);
        write_data('playlists', $playlists);
        json_response(['success' => true]);
    }

    fail('method not allowed', 405);
}

function handle_media(string $method, array $segments): void
{
    if ($method === 'GET') {
        $files = [];
        foreach (scandir(media_dir()) ?: [] as $name) {
            if ($name === '.' || $name === '..' || strpos($name, '.') === 0) {
                continue;
            }
            $path = media_dir() . '/' . $name;
            $files[] = [
                'name' => $name,
                'url' => 'media/' . $name,
                'size' => filesize($path),
                'uploaded' => gmdate('c', (int) filemtime($path)),
            ];
        }
        json_response($files);
    }

    require_auth();

    if ($method === 'POST') {
        $name = safe_media_name((string) ($_GET['name'] ?? ''));
        if ($name === '') {
            fail('name query param required');
        }
        $ext = strtolower(pathinfo($name, PATHINFO_EXTENSION));
        $allowed = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'mp4', 'webm', 'ogv'];
        if (!in_array($ext, $allowed, true)) {
            fail('desteklenmeyen dosya turu: ' . $ext);
        }
        $raw = file_get_contents('php://input');
        if ($raw === false || $raw === '') {
            fail('empty body');
        }
        file_put_contents(media_dir() . '/' . $name, $raw, LOCK_EX);
        json_response(['success' => true, 'name' => $name, 'url' => 'media/' . $name]);
    }

    if ($method === 'DELETE') {
        $name = safe_media_name($segments[1] ?? '');
        $path = media_dir() . '/' . $name;
        if ($name !== '' && is_file($path)) {
            unlink($path);
        }
        json_response(['success' => true]);
    }

    fail('method not allowed', 405);
}
