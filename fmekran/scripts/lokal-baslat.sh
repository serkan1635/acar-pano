#!/bin/bash
# FMEKRAN — Lokal Test Sunucusu (Mac/Linux)
cd "$(dirname "$0")"
echo "═══════════════════════════════════════════"
echo "  FMEKRAN SIGNAGE — Lokal Test"
echo "═══════════════════════════════════════════"
if ! command -v php >/dev/null 2>&1; then
  echo "[!] PHP bulunamadı."
  echo "    Mac:    brew install php"
  echo "    Ubuntu: sudo apt install php-cli"
  echo ""
  echo "[i] PHP kurmadan denemek için index.html'i tarayıcıda açabilirsiniz (tek cihaz modu)."
  exit 1
fi
echo "[OK] PHP bulundu."
echo ""
echo "  Bu bilgisayarda:  http://localhost:8080"
echo "  Menü Tabelası:    http://localhost:8080/menu-board.html"
echo ""
echo "  Diğer cihazlardan bağlanmak için bu bilgisayarın IP'si:"
(hostname -I 2>/dev/null || ipconfig getifaddr en0 2>/dev/null || echo "  (ifconfig ile bakın)") | tr ' ' '\n' | grep -E '^[0-9]+\.' | head -3 | sed 's/^/    http:\/\//;s/$/:8080/'
echo ""
echo "  Giriş: admin / admin123"
echo "  Durdurmak için: Ctrl+C"
echo "═══════════════════════════════════════════"
php -d upload_max_filesize=1024M -d post_max_size=1040M -d max_execution_time=600 -d memory_limit=512M -S 0.0.0.0:8080
