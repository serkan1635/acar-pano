<?php
/**
 * Acar Digital Signage - paylasimli hosting (PHP) API yardimcilari.
 * Veriler JSON dosyalarinda tutulur; veritabani gerekmez.
 */

declare(strict_types=1);

const ONLINE_WINDOW_SECONDS = 180;

function config(): array
{
    static $config = null;
    if ($config !== null) {
        return $config;
    }
    $file = __DIR__ . '/config.php';
    $config = is_file($file) ? require $file : [];
    $config += [
        'admin_password_hash' => '',
        'api_key' => '',
        'allow_origin' => '*',
        'data_dir' => dirname(__DIR__) . '/data',
        'media_dir' => dirname(__DIR__) . '/media',
    ];
    return $config;
}

function data_dir(): string
{
    $dir = config()['data_dir'];
    if (!is_dir($dir)) {
        mkdir($dir, 0775, true);
    }
    return $dir;
}

/** Medya dosyalari web'den dogrudan servis edilir: <public_html>/media */
function media_dir(): string
{
    $dir = config()['media_dir'];
    if (!is_dir($dir)) {
        mkdir($dir, 0775, true);
    }
    return $dir;
}

function data_file(string $name): string
{
    return data_dir() . '/' . $name . '.json';
}

function read_data(string $name, $fallback = [])
{
    $file = data_file($name);
    if (!is_file($file)) {
        return $fallback;
    }
    $raw = file_get_contents($file);
    if ($raw === false || $raw === '') {
        return $fallback;
    }
    $parsed = json_decode($raw, true);
    return is_array($parsed) ? $parsed : $fallback;
}

function write_data(string $name, $value): void
{
    $file = data_file($name);
    $json = json_encode($value, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    $tmp = $file . '.tmp';
    file_put_contents($tmp, $json, LOCK_EX);
    rename($tmp, $file);
}

function json_response($payload, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store, no-cache, must-revalidate');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function fail(string $message, int $status = 400): void
{
    json_response(['error' => $message], $status);
}

function send_cors_headers(): void
{
    $origin = config()['allow_origin'];
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Vary: Origin');
    header('Access-Control-Allow-Headers: Content-Type, X-Api-Key, X-HTTP-Method-Override');
    header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
    header('Access-Control-Allow-Credentials: true');
}

function request_method(): string
{
    $method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
    $override = $_SERVER['HTTP_X_HTTP_METHOD_OVERRIDE'] ?? ($_GET['_method'] ?? '');
    if ($override !== '' && in_array(strtoupper($override), ['PUT', 'DELETE', 'PATCH'], true)) {
        return strtoupper($override);
    }
    return $method;
}

/** Rewrite (/api/prices) ve rewrite'siz (/api/index.php/prices veya ?path=prices) calisir. */
function request_segments(): array
{
    $path = $_GET['path'] ?? '';
    if ($path === '') {
        $path = $_SERVER['PATH_INFO'] ?? '';
    }
    if ($path === '') {
        $uri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
        $pos = strpos($uri, '/api');
        if ($pos !== false) {
            $path = substr($uri, $pos + 4);
        }
        $path = preg_replace('#^/index\.php#', '', $path ?? '') ?? '';
    }
    $path = trim((string) $path, '/');
    if ($path === '') {
        return [];
    }
    return array_values(array_filter(explode('/', $path), static fn($part) => $part !== ''));
}

function json_body(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || $raw === '') {
        return [];
    }
    $parsed = json_decode($raw, true);
    return is_array($parsed) ? $parsed : [];
}

function start_session_once(): void
{
    if (session_status() !== PHP_SESSION_ACTIVE) {
        session_name('acar_signage');
        session_start();
    }
}

function is_authenticated(): bool
{
    $config = config();
    $apiKey = $_SERVER['HTTP_X_API_KEY'] ?? '';
    if ($config['api_key'] !== '' && hash_equals($config['api_key'], (string) $apiKey)) {
        return true;
    }
    start_session_once();
    return !empty($_SESSION['acar_admin']);
}

/** Yazma islemleri icin yetki zorunlu (sifre config.php'de tanimliysa). */
function require_auth(): void
{
    if (config()['admin_password_hash'] === '' && config()['api_key'] === '') {
        return; // henuz sifre belirlenmemis kurulum
    }
    if (!is_authenticated()) {
        fail('unauthorized', 401);
    }
}

function default_prices(): array
{
    return [
        'buy_usd' => '45.000', 'sell_usd' => '46.990',
        'buy_eur' => '51.300', 'sell_eur' => '53.750',
        'buy_chf' => '55.000', 'sell_chf' => '58.000',
        'buy_gbp' => '59.000', 'sell_gbp' => '62.500',
        'buy_cad' => '31.000', 'sell_cad' => '34.500',
        'buy_aud' => '30.000', 'sell_aud' => '33.500',
        'buy_jpy' => '0.200', 'sell_jpy' => '0.350',
        'buy_sar' => '11.000', 'sell_sar' => '12.950',
        'buy_sek' => '4.250', 'sell_sek' => '4.850',
        'buy_dkk' => '6.900', 'sell_dkk' => '7.450',
        'buy_nok' => '4.100', 'sell_nok' => '4.650',
        'buy_ons' => '2.345,50', 'sell_ons' => '2.346,20',
        'buy_gram' => '6.118', 'sell_gram' => '6.250',
        'buy_ceyrek' => '10.003', 'sell_ceyrek' => '10.250',
        'buy_yarim' => '20.006', 'sell_yarim' => '20.500',
        'buy_cumhuriyet' => '39.889', 'sell_cumhuriyet' => '40.900',
        'buy_has' => '6.125', 'sell_has' => '6.155',
        'buy_bilezik' => '5.650', 'sell_bilezik' => '5.750',
    ];
}

function default_playlists(): array
{
    return [
        'varsayilan' => [
            'id' => 'varsayilan',
            'name' => 'Varsayilan Dongu',
            'items' => [
                ['type' => 'doviz', 'url' => '', 'duration' => 30],
                ['type' => 'altin', 'url' => '', 'duration' => 30],
            ],
        ],
    ];
}

function ensure_seed_data(): void
{
    if (!is_file(data_file('prices'))) {
        write_data('prices', ['merkez' => default_prices()]);
    }
    if (!is_file(data_file('branches'))) {
        write_data('branches', [['id' => 'merkez', 'name' => 'Merkez Sube', 'active' => true]]);
    }
    if (!is_file(data_file('devices'))) {
        write_data('devices', []);
    }
    if (!is_file(data_file('playlists'))) {
        write_data('playlists', default_playlists());
    }
}

function normalize_items($items): ?array
{
    if (!is_array($items)) {
        return null;
    }
    $allowed = ['doviz', 'altin', 'image', 'video', 'url'];
    $normalized = [];
    foreach ($items as $item) {
        if (!is_array($item) || !in_array($item['type'] ?? '', $allowed, true)) {
            return null;
        }
        $url = (string) ($item['url'] ?? '');
        if (in_array($item['type'], ['image', 'video', 'url'], true) && $url === '') {
            return null;
        }
        $normalized[] = [
            'type' => $item['type'],
            'url' => $url,
            'duration' => max(5, (int) ($item['duration'] ?? 30)),
        ];
    }
    return $normalized;
}

function decorate_device(array $device): array
{
    $lastSeen = isset($device['lastSeen']) ? strtotime((string) $device['lastSeen']) : 0;
    $device['online'] = ($lastSeen > 0) && (time() - $lastSeen) < ONLINE_WINDOW_SECONDS;
    return $device;
}

function safe_media_name(string $name): string
{
    $name = preg_replace('/[^a-zA-Z0-9._-]/', '_', $name) ?? '';
    $name = ltrim($name, '.');
    return substr($name, 0, 120);
}

function now_iso(): string
{
    return gmdate('c');
}
