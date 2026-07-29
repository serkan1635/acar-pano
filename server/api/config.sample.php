<?php
/**
 * Bu dosyayi "config.php" olarak kopyalayin ve degerleri kendinize gore duzenleyin.
 *
 * admin_password_hash olusturmak icin (sunucuda veya yerelde):
 *   php -r "echo password_hash('YENI_SIFRE', PASSWORD_DEFAULT), PHP_EOL;"
 *
 * api_key: mobil/otomasyon istemcileri X-Api-Key basligi ile yazma yapabilir.
 * Bos birakilirsa (hem hash hem key bos) API korumasiz calisir - canliya almadan once mutlaka doldurun.
 */

return [
    'admin_password_hash' => '',
    'api_key' => '',
    'allow_origin' => '*',
];
