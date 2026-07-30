<?php
/* ═══════════════════════════════════════════════════
   FMEKRAN SIGNAGE — Medya Yükleme (upload.php)
   POST multipart: firm=F_ID, file=<dosya>
   → {"ok":true,"url":"media/F_ID/....","size":123}
   Panelin ürettiği wall parçaları (tile) da buradan yüklenir.
   ═══════════════════════════════════════════════════ */
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

$MAX = 1024 * 1024 * 1024;           // dosya başı 1 GB üst sınır
$IZINLI = ['jpg','jpeg','png','gif','webp','mp4','webm','m4v','mov'];

if(($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST'){ http_response_code(405); echo '{"error":"metod"}'; exit; }

$firm = $_POST['firm'] ?? '';
if(!preg_match('/^[A-Za-z0-9_-]{1,40}$/', $firm)){ http_response_code(400); echo '{"error":"firma"}'; exit; }
if(empty($_FILES['file'])){ http_response_code(400); echo '{"error":"dosya yok"}'; exit; }

$f = $_FILES['file'];
if($f['error'] !== UPLOAD_ERR_OK){ http_response_code(400); echo json_encode(['error'=>'yukleme hatasi','code'=>$f['error']]); exit; }
if($f['size'] > $MAX){ http_response_code(413); echo '{"error":"dosya cok buyuk (max 1GB)"}'; exit; }

$ext = strtolower(pathinfo($f['name'], PATHINFO_EXTENSION));
if(!in_array($ext, $IZINLI)){ http_response_code(400); echo '{"error":"desteklenmeyen tur: '.$ext.'"}'; exit; }

$dir = __DIR__ . '/media/' . $firm;
if(!is_dir($dir) && !@mkdir($dir, 0770, true)){ http_response_code(500); echo '{"error":"klasor"}'; exit; }

/* ── SUNUCU TARAFI KOTA: firma limiti (GB) sync verisinden okunur, aşılırsa red ── */
$limitGB = 5.0;                                        // varsayılan
$ff = __DIR__ . '/data/ds__global__firms.json';
if(is_file($ff)){
  $fj = json_decode(file_get_contents($ff), true);
  if(is_array($fj)) foreach($fj as $fr){
    if(($fr['id'] ?? '') === $firm && isset($fr['storageGB'])){ $limitGB = (float)$fr['storageGB']; break; }
  }
}
$kullanilan = 0;
foreach(scandir($dir) as $x){ if(is_file("$dir/$x")) $kullanilan += filesize("$dir/$x"); }
if($kullanilan + $f['size'] > $limitGB * 1073741824){
  http_response_code(413);
  echo json_encode(['error'=>'depolama kotasi asildi ('.round($limitGB,2).' GB) - super adminden artirin']); exit;
}

$base = preg_replace('/[^A-Za-z0-9._-]/', '_', pathinfo($f['name'], PATHINFO_FILENAME));
$name = time() . '_' . substr(bin2hex(random_bytes(4)),0,8) . '_' . substr($base,0,60) . '.' . $ext;
$path = "$dir/$name";
if(!move_uploaded_file($f['tmp_name'], $path)){ http_response_code(500); echo '{"error":"kayit"}'; exit; }

/* firma klasörünün toplam boyutu (kota gösterimi için) */
$tot = 0; foreach(scandir($dir) as $x){ if(is_file("$dir/$x")) $tot += filesize("$dir/$x"); }

echo json_encode(['ok'=>true, 'url'=>"media/$firm/$name", 'size'=>$f['size'], 'firmTotal'=>$tot]);
