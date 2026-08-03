<?php
/* ═══════════════════════════════════════════════════════
   KOMANDA — Sunucu Veri Deposu (sync.php)
   Panel ve menü tabelası verilerini sunucuda saklar.
   Böylece tüm cihazlar (tablet, kasa, TV) aynı veriyi görür.

   GET  sync.php?key=komanda:menu        → {"key":"...","value":"..."}
   POST {"key":"...","value":"..."}      → {"ok":true}
   Veriler: data/ klasöründe JSON dosyaları olarak tutulur.
   ═══════════════════════════════════════════════════════ */

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
/* TV uygulamalari (Tizen/webOS/Android) farkli origin'den istek atar */
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') { http_response_code(204); exit; }

$dir = __DIR__ . '/data';
if (!is_dir($dir)) { @mkdir($dir, 0770, true); }

/* Anahtar → güvenli dosya adı (path traversal engellenir) */
function keyfile($k) {
    if (!is_string($k) || $k === '' || strlen($k) > 128) return null;
    $s = preg_replace('/[^A-Za-z0-9:_\-]/', '', $k);
    if ($s === '' || $s !== $k) return null;      // izinsiz karakter varsa reddet
    return str_replace(':', '__', $s) . '.json';
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET' && isset($_GET['time'])) { echo json_encode(['now'=>round(microtime(true)*1000)]); exit; }

if ($method === 'GET') {
    $key = $_GET['key'] ?? '';
    $f = keyfile($key);
    if (!$f) { http_response_code(400); echo '{"error":"gecersiz key"}'; exit; }
    $path = "$dir/$f";
    if (!is_file($path)) { echo json_encode(['key'=>$key, 'value'=>null]); exit; }
    echo json_encode(['key'=>$key, 'value'=>file_get_contents($path)]);
    exit;
}

if ($method === 'POST') {
    $body = json_decode(file_get_contents('php://input'), true);
    $key = $body['key'] ?? '';
    $val = $body['value'] ?? null;
    $f = keyfile($key);
    if (!$f || !is_string($val)) { http_response_code(400); echo '{"error":"gecersiz istek"}'; exit; }
    if (strlen($val) > 8 * 1024 * 1024) { http_response_code(413); echo '{"error":"veri cok buyuk"}'; exit; }
    $path = "$dir/$f";
    $tmp = $path . '.tmp.' . getmypid();
    if (file_put_contents($tmp, $val, LOCK_EX) === false || !rename($tmp, $path)) {
        @unlink($tmp);
        http_response_code(500); echo '{"error":"yazma hatasi"}'; exit;
    }
    echo json_encode(['ok'=>true, 'key'=>$key]);
    exit;
}

http_response_code(405);
echo '{"error":"desteklenmeyen metod"}';
