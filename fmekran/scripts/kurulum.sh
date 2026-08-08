#!/bin/bash
# ═══════════════════════════════════════════════
#  FMEKRAN SIGNAGE — Sunucu Kurulumu (Ubuntu 22.04)
#  Kullanım: sudo bash kurulum.sh
# ═══════════════════════════════════════════════
set -e
echo "═══ FMEKRAN SIGNAGE Kurulumu ═══"
echo "[1/7] Paketler güncelleniyor..."
apt-get update -qq
echo "[2/7] Nginx + PHP kuruluyor..."
DEBIAN_FRONTEND=noninteractive apt-get install -y nginx php-fpm php-xml -qq
PHPVER=$(php -r 'echo PHP_MAJOR_VERSION.".".PHP_MINOR_VERSION;')
PHPSOCK="/run/php/php${PHPVER}-fpm.sock"
echo "      PHP ${PHPVER}"
echo "[3/7] Büyük dosya yükleme ayarları (1 GB)..."
PHPINI="/etc/php/${PHPVER}/fpm/conf.d/90-fmekran.ini"
cat > "$PHPINI" << INI
upload_max_filesize = 1024M
post_max_size = 1040M
max_execution_time = 600
memory_limit = 512M
INI
echo "[4/7] Site klasörü..."
mkdir -p /var/www/fmekran/data /var/www/fmekran/media
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cp "$SCRIPT_DIR/index.html" "$SCRIPT_DIR/player.html" "$SCRIPT_DIR/sync.php" "$SCRIPT_DIR/upload.php" "$SCRIPT_DIR/rss.php" "$SCRIPT_DIR/delete.php" /var/www/fmekran/
chown -R www-data:www-data /var/www/fmekran
chmod -R 755 /var/www/fmekran
chmod 770 /var/www/fmekran/data
echo "[5/7] Nginx yapılandırması..."
cat > /etc/nginx/sites-available/fmekran << NGINX
server {
    listen 80 default_server;
    listen [::]:80 default_server;
    server_name _;
    root /var/www/fmekran;
    index index.html;
    client_max_body_size 1100M;

    location /data/ { deny all; return 404; }

    location ~ ^/(sync|upload|rss|delete)\.php\$ {
        include snippets/fastcgi-php.conf;
        fastcgi_pass unix:${PHPSOCK};
        fastcgi_read_timeout 600;
    }
    location /media/ {
        add_header Cache-Control "public, max-age=86400";
    }
    location / { try_files \$uri \$uri/ =404; }

    gzip on;
    gzip_types text/html text/css application/javascript application/json;
    location ~* \.(html)\$ { add_header Cache-Control "no-cache, must-revalidate"; }
}
NGINX
rm -f /etc/nginx/sites-enabled/default
ln -sf /etc/nginx/sites-available/fmekran /etc/nginx/sites-enabled/fmekran
echo "[6/7] Servisler..."
systemctl restart "php${PHPVER}-fpm"; systemctl enable "php${PHPVER}-fpm" >/dev/null 2>&1
nginx -t && systemctl restart nginx; systemctl enable nginx >/dev/null 2>&1
echo "[7/7] Tamam!"
IP=$(curl -s ifconfig.me 2>/dev/null || echo "SUNUCU-IP")
echo ""
echo "═══════════════════════════════════════════"
echo "  ✅ FMEKRAN HAZIR"
echo "  Panel:  http://$IP/"
echo "  TV'ler: http://$IP/player.html"
echo "  Giriş:  superadmin / fmekran123  (hemen değiştirin!)"
echo "  Medya:  /var/www/fmekran/media · Veri: /var/www/fmekran/data"
echo "═══════════════════════════════════════════"
