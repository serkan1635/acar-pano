<?php
/* FMEKRAN — RSS köprüsü: tarayıcı CORS engelini aşar, sunucuda çekip sadeleştirir.
   GET rss.php?u=https://ornek.com/feed  →  {"ok":true,"items":["başlık1",...]}
   5 dk sunucu önbelleği (data/rsscache/). */
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

$u = $_GET['u'] ?? '';
if(!preg_match('#^https?://[^\s]{5,500}$#i', $u)){ http_response_code(400); echo '{"ok":false,"error":"adres"}'; exit; }
$host = strtolower(parse_url($u, PHP_URL_HOST) ?? '');
if($host==='' || $host==='localhost' || preg_match('/^(127\.|10\.|192\.168\.|169\.254\.|0\.)/',$host) || preg_match('/^172\.(1[6-9]|2\d|3[01])\./',$host)){
  http_response_code(400); echo '{"ok":false,"error":"yerel adres engellendi"}'; exit;
}

$dir = __DIR__.'/data/rsscache';
if(!is_dir($dir)) @mkdir($dir, 0770, true);
$cf = $dir.'/'.md5($u).'.json';
if(is_file($cf) && (time()-filemtime($cf)) < 300){ readfile($cf); exit; }

$ctx = stream_context_create(['http'=>['timeout'=>6,'user_agent'=>'FMEkran-RSS/1.0','follow_location'=>1,'max_redirects'=>3]]);
$xmlStr = @file_get_contents($u, false, $ctx);
if($xmlStr===false){
  if(is_file($cf)){ readfile($cf); exit; }           // bayat da olsa önbellek varsa ver
  http_response_code(502); echo '{"ok":false,"error":"kaynak yanit vermedi"}'; exit;
}
$items = [];
if(function_exists('simplexml_load_string')){
  libxml_use_internal_errors(true);
  $x = simplexml_load_string($xmlStr);
  if($x){
    if(isset($x->channel->item)){                     // RSS 2.0
      foreach($x->channel->item as $it){ $items[] = trim((string)$it->title); if(count($items)>=15) break; }
    } elseif(isset($x->entry)){                        // Atom
      foreach($x->entry as $it){ $items[] = trim((string)$it->title); if(count($items)>=15) break; }
    }
  }
}
if(!$items){                                          // yedek: regex çözümleyici (php-xml yoksa da çalışır)
  if(preg_match_all('#<item[\s>].*?<title[^>]*>(.*?)</title>#si', $xmlStr, $m) && $m[1]){
    $items = $m[1];
  } elseif(preg_match_all('#<entry[\s>].*?<title[^>]*>(.*?)</title>#si', $xmlStr, $m) && $m[1]){
    $items = $m[1];
  }
  $items = array_slice(array_map(fn($t)=>trim(html_entity_decode(strip_tags(str_replace(['<![CDATA[',']]>'],'',$t)), ENT_QUOTES|ENT_HTML5, 'UTF-8')), $items), 0, 15);
}
$items = array_values(array_filter($items, fn($t)=>$t!==''));
if(!$items){ http_response_code(422); echo '{"ok":false,"error":"basliklar okunamadi"}'; exit; }
$out = json_encode(['ok'=>true,'items'=>$items], JSON_UNESCAPED_UNICODE);
@file_put_contents($cf, $out);
echo $out;
