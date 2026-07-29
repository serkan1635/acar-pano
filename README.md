# Acar Digital Signage

Doviz ve altin fiyatlarini subelerdeki ekranlarda canli gosteren, uctan uca dijital tabela sistemi.

```
              +---------------------------+
              |  Sunucu (public_html)     |
              |  PHP API + panel + medya  |
              +-------------+-------------+
                            |
        +-------------------+-------------------+
        |                   |                   |
  Samsung Tizen         LG webOS           Android kiosk
   (.wgt)                (.ipk)               (.apk)
```

## Klasorler

| Klasor | Icerik |
|--------|--------|
| `server/` | Paylasimli hosting icin PHP API (`api/index.php`), `.htaccess`, giris sayfasi |
| `backend/` | Ayni API'nin Node.js/Express surumu (yerel gelistirme) |
| `admin/` | Yonetim paneli: fiyatlar, ekranlar (cihaz yonetimi), yayinlar (playlist + medya) |
| `prototype/` | Fiyat ekranlari (`doviz-dikey.html`, `altin-dikey.html`, `media.html`) - sunucuda `/display/` |
| `tv/common/` | TV/kiosk player (ES5, Tizen + webOS + Android WebView) |
| `tv/tizen/`, `tv/webos/` | Platforma ozel paket tanimlari (`config.xml`, `appinfo.json`, ikonlar) |
| `android-display/` | Android WebView kiosk uygulamasi |
| `mobile/` | Mobil PWA (musteri gorunumu + hizli fiyat guncelleme) |
| `scripts/` | Paketleme betikleri (web / tizen / webos / android) |
| `docs/KURULUM.md` | Adim adim kurulum ve TV'ye yukleme kilavuzu |

## Hizli baslangic

```bash
npm install
PORT=8080 node backend/server.js      # http://localhost:8080/admin/
npm test                              # jest
```

Yayina alma:

```bash
scripts/build-web.sh        # dist/public_html + zip  -> FileZilla ile public_html'e
scripts/build-tizen.sh      # dist/AcarSignage.wgt
scripts/build-webos.sh      # dist/AcarSignage.ipk
scripts/build-android.sh    # dist/AcarSignage-debug.apk
```

Detaylar: [docs/KURULUM.md](docs/KURULUM.md)

## API ozeti

| Uc | Aciklama |
|----|----------|
| `GET /api/prices?branch=merkez` | Sube fiyatlari |
| `PUT /api/prices` | Fiyat guncelle (yetki gerekir) |
| `GET /api/events` | SSE canli fiyat akisi |
| `GET /api/branches`, `POST`, `DELETE /api/branches/:id` | Sube yonetimi |
| `POST /api/devices/register`, `POST /api/devices/heartbeat` | Cihaz kaydi ve canli durum |
| `GET /api/devices`, `PUT /api/devices/:id`, `DELETE /api/devices/:id` | Ekran yonetimi |
| `GET /api/devices/:id/playlist` | Cihaza atanmis yayin |
| `GET/POST/PUT/DELETE /api/playlists` | Oynatma listeleri |
| `GET/POST/DELETE /api/media` | Medya kutuphanesi (gorsel/video) |
