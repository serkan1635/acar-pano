<?php
/** Acar Digital Signage - giris sayfasi (kisayollar). */
declare(strict_types=1);

$base = rtrim(dirname($_SERVER['SCRIPT_NAME'] ?? '/'), '/');
$links = [
    'Yonetim Paneli' => $base . '/admin/',
    'Doviz Ekrani' => $base . '/display/doviz-dikey.html',
    'Altin Ekrani' => $base . '/display/altin-dikey.html',
    'TV Player (web)' => $base . '/tv/',
    'Mobil Uygulama' => $base . '/mobile/',
    'API Durumu' => $base . '/api/health',
];
?><!DOCTYPE html>
<html lang="tr">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Acar Digital Signage</title>
    <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #07080b; color: #f1f5f9; font-family: 'Segoe UI', Arial, sans-serif;
               min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 24px; }
        .card { background: #11141a; border: 1px solid rgba(255,255,255,0.1); border-radius: 18px;
                padding: 32px 36px; width: 100%; max-width: 520px; }
        .logo { width: 52px; height: 52px; border-radius: 14px; background: linear-gradient(135deg,#ffbd03,#e6a800);
                color: #07080b; font-size: 30px; font-weight: 900; display: flex; align-items: center;
                justify-content: center; margin-bottom: 18px; }
        h1 { font-size: 24px; letter-spacing: 1px; }
        p.sub { color: #ffbd03; font-size: 13px; letter-spacing: 3px; margin: 6px 0 24px; text-transform: uppercase; }
        a { display: flex; justify-content: space-between; align-items: center; text-decoration: none;
            color: #f1f5f9; background: #1b2029; border: 1px solid rgba(255,255,255,0.08);
            border-radius: 10px; padding: 14px 18px; margin-bottom: 10px; font-weight: 600; }
        a:hover { border-color: #ffbd03; color: #ffbd03; }
        .arrow { color: #8b96a8; }
    </style>
</head>
<body>
    <div class="card">
        <div class="logo">A</div>
        <h1>ACAR DOVIZ ALTIN A.S.</h1>
        <p class="sub">Digital Signage</p>
        <?php foreach ($links as $label => $href): ?>
            <a href="<?= htmlspecialchars($href, ENT_QUOTES) ?>"><span><?= htmlspecialchars($label, ENT_QUOTES) ?></span><span class="arrow">&rarr;</span></a>
        <?php endforeach; ?>
    </div>
</body>
</html>
