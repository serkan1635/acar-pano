#!/bin/bash
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
echo "Güncelleniyor..."
for f in index.html player.html sync.php upload.php rss.php delete.php; do
  cp "$SCRIPT_DIR/$f" /var/www/fmekran/ 2>/dev/null && echo "  ✅ $f"
done
chown www-data:www-data /var/www/fmekran/*.html /var/www/fmekran/*.php 2>/dev/null
systemctl reload nginx
echo "✅ Bitti. Panelde Ctrl+F5 · TV'ler 10 sn içinde günceli alır (medya/veri korunur)."
