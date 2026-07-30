<?php
/* FMEKRAN — Medya silme: yalnızca media/FIRMA/ altındaki dosyaları siler.
   POST JSON: {"firm":"f1","urls":["media/f1/x.jpg", ...]}  →  {"ok":true,"deleted":N} */
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
if(($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST'){ http_response_code(405); echo '{"error":"metod"}'; exit; }
$in = json_decode(file_get_contents('php://input'), true);
$firm = $in['firm'] ?? '';
$urls = $in['urls'] ?? [];
if(!preg_match('/^[A-Za-z0-9_-]{1,40}$/', $firm) || !is_array($urls) || count($urls)>200){ http_response_code(400); echo '{"error":"istek"}'; exit; }
$base = realpath(__DIR__.'/media/'.$firm);
$del = 0;
foreach($urls as $u){
  if(!is_string($u)) continue;
  if(!preg_match('#^media/'.preg_quote($firm,'#').'/[A-Za-z0-9._-]+$#', $u)) continue;   // sadece düz dosya adı, alt klasör/tırmanma yok
  $p = realpath(__DIR__.'/'.$u);
  if($p && $base && strpos($p, $base.DIRECTORY_SEPARATOR)===0 && is_file($p)){ if(@unlink($p)) $del++; }
}
echo json_encode(['ok'=>true,'deleted'=>$del]);
