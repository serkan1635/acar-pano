#!/usr/bin/env bash
# FMEkran gercek zamanli sunucu kurulumu (Ubuntu/Debian + VPS, root gerekir)
#   sudo bash kur.sh
set -euo pipefail

APP_DIR="${APP_DIR:-/var/www/fmekran}"
DB_NAME="${DB_NAME:-fmekran}"
DB_USER="${DB_USER:-fmekran}"
DB_PASSWORD="${DB_PASSWORD:-}"
PORT="${PORT:-8090}"

if [ "$(id -u)" != "0" ]; then echo "Bu betigi root olarak calistirin (sudo)."; exit 1; fi
if [ -z "$DB_PASSWORD" ]; then
  DB_PASSWORD="$(head -c 18 /dev/urandom | base64 | tr -dc 'A-Za-z0-9')"
  echo "MySQL sifresi uretildi (kaydedildi: $APP_DIR/realtime/.env)"
fi

command -v node >/dev/null || { curl -fsSL https://deb.nodesource.com/setup_20.x | bash -; apt-get install -y nodejs; }
command -v mysql >/dev/null || apt-get install -y mariadb-server

mysql -e "CREATE DATABASE IF NOT EXISTS \`$DB_NAME\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -e "CREATE USER IF NOT EXISTS '$DB_USER'@'localhost' IDENTIFIED BY '$DB_PASSWORD';"
mysql -e "ALTER USER '$DB_USER'@'localhost' IDENTIFIED BY '$DB_PASSWORD';"
mysql -e "GRANT ALL PRIVILEGES ON \`$DB_NAME\`.* TO '$DB_USER'@'localhost'; FLUSH PRIVILEGES;"

mkdir -p "$APP_DIR"
# Bu betik realtime/deploy icinden calistirilir; realtime klasorunu hedefe kopyalar
SRC="$(cd "$(dirname "$0")/.." && pwd)"
mkdir -p "$APP_DIR/realtime"
cp -r "$SRC"/. "$APP_DIR/realtime/"
rm -rf "$APP_DIR/realtime/node_modules"

cat > "$APP_DIR/realtime/.env" <<EOF
PORT=$PORT
HOST=127.0.0.1
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=$DB_USER
DB_PASSWORD=$DB_PASSWORD
DB_NAME=$DB_NAME
WEB_ROOT=$APP_DIR/public_html
OFFLINE_AFTER_MS=90000
EOF
chmod 600 "$APP_DIR/realtime/.env"

cd "$APP_DIR/realtime"
npm install --omit=dev --no-audit --no-fund
mysql "$DB_NAME" < schema.sql

sed "s#/var/www/fmekran#$APP_DIR#g" deploy/fmekran-realtime.service > /etc/systemd/system/fmekran-realtime.service
chown -R www-data:www-data "$APP_DIR/realtime"
systemctl daemon-reload
systemctl enable --now fmekran-realtime
sleep 2
systemctl --no-pager status fmekran-realtime | head -5

echo
echo "Kontrol:  curl -s http://127.0.0.1:$PORT/rt/health"
echo "Sirada:   nginx'e deploy/nginx-fmekran.conf.example icindeki /rt/ blogunu ekleyip 'systemctl reload nginx'"
echo "Veri aktarimi (JSON -> MySQL):  cd $APP_DIR/realtime && node migrate-json.js $APP_DIR/public_html/data"
