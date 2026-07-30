#!/bin/bash
# ═══════════════════════════════════════════════════════
#  KOMANDA — Ücretsiz HTTPS (Let's Encrypt) Kurulumu
#  ÖN KOŞUL: Bir alan adınız olmalı ve DNS A kaydı bu
#  sunucunun IP'sine yönlendirilmiş olmalı.
#  Kullanım: sudo bash https-kur.sh adisyon.firmaniz.com
# ═══════════════════════════════════════════════════════
set -e
DOMAIN="$1"
if [ -z "$DOMAIN" ]; then
  echo "Kullanım: sudo bash https-kur.sh alanadi.com"
  echo "Örnek:    sudo bash https-kur.sh adisyon.firmam.com"
  exit 1
fi
echo "[1/3] Certbot kuruluyor..."
apt-get update -qq
DEBIAN_FRONTEND=noninteractive apt-get install -y certbot python3-certbot-nginx -qq
echo "[2/3] Nginx yapılandırmasına alan adı ekleniyor..."
sed -i "s/server_name _;/server_name $DOMAIN;/" /etc/nginx/sites-available/fmekran
nginx -t && systemctl reload nginx
echo "[3/3] SSL sertifikası alınıyor ($DOMAIN)..."
certbot --nginx -d "$DOMAIN" --non-interactive --agree-tos --register-unsafely-without-email --redirect
echo ""
echo "✅ HTTPS aktif: https://$DOMAIN"
echo "   Sertifika 90 günde bir otomatik yenilenir (certbot.timer)."
