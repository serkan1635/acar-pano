# Acar Digital Signage - Kurulum Kilavuzu

Sistem uc parcadan olusur:

| Parca | Nerede calisir | Icerik |
|-------|----------------|--------|
| Sunucu (CMS) | `akran.aertieakran.net` -> `public_html` | PHP API + yonetim paneli + fiyat ekranlari + medya |
| TV uygulamalari | Samsung Tizen / LG webOS | `.wgt` / `.ipk` paketleri (sunucudaki icerigi oynatir) |
| Android kiosk | Android TV box / tablet | `.apk` (WebView kiosk) |

Tum istemciler sunucudan `\api\prices`, `\api\devices/...` uclarini kullanir; fiyat degisikligi ekranlara
SSE (`/api/events`) ile anlik, ayrica 5 saniyelik yoklama ile garantili sekilde yansir.

---

## 1. Sunucu kurulumu (FileZilla ile)

1. Paketi uret (bu repoda):

   ```bash
   scripts/build-web.sh
   # -> dist/public_html/  ve  dist/acar-signage-public_html.zip
   ```

2. `dist/public_html/` icindeki **tum dosyalari** FileZilla ile sunucudaki `public_html` klasorune yukleyin.
   (Zip'i sunucuya atip cPanel > File Manager > Extract yapmak daha hizlidir.)

3. Yonetim sifresini olusturun. cPanel > Terminal veya yerelde:

   ```bash
   php -r "echo password_hash('SIZIN_SIFRENIZ', PASSWORD_DEFAULT), PHP_EOL;"
   ```

4. `api/config.sample.php` dosyasini `api/config.php` olarak kopyalayin ve doldurun:

   ```php
   return [
       'admin_password_hash' => '$2y$10$....',   // 3. adimdaki cikti
       'api_key' => 'uzun-rastgele-bir-anahtar', // mobil/otomasyon icin (istege bagli)
       'allow_origin' => '*',
   ];
   ```

5. Klasor izinleri: `data/` ve `media/` klasorleri yazilabilir olmali (genelde `755`, bazi hostinglerde `775`).

6. Kontrol edin:

   | Adres | Beklenen |
   |-------|----------|
   | `https://akran.aertieakran.net/api/health` | `{"ok":true,...}` |
   | `https://akran.aertieakran.net/admin/` | Yonetim paneli |
   | `https://akran.aertieakran.net/display/doviz-dikey.html` | Doviz ekrani |
   | `https://akran.aertieakran.net/display/altin-dikey.html` | Altin ekrani |
   | `https://akran.aertieakran.net/tv/` | TV player (tarayicida test) |

   `\api\health` 404 donerse hosting'de `mod_rewrite` kapalidir; sistem otomatik olarak
   `\api\index.php\health` adresine duser, ek islem gerekmez.

### Panel kullanimi

- **Fiyatlar** (`/admin/`): alis/satis degerlerini girip "Tumu Kaydet".
- **Ekranlar** (`/admin/ekranlar.html`): kendini kaydeden TV/Android cihazlar listelenir; her cihaza
  ekran tipi (doviz / altin / sirayla), sube ve oynatma listesi atanir. "CANLI" isareti son 3 dakikada
  heartbeat gelmis demektir.
- **Yayinlar** (`/admin/yayinlar.html`): oynatma listeleri (fiyat ekrani + gorsel + video + web adresi,
  her oge icin sure) ve medya kutuphanesi (jpg/png/gif/webp/mp4/webm yukleme).

---

## 2. Samsung Tizen TV (.wgt)

```bash
scripts/build-tizen.sh                 # imzasiz paket (dist/AcarSignage.wgt)
scripts/build-tizen.sh <profil-adi>    # Tizen CLI kuruluysa imzali paket
```

TV'ye kurmak icin (Tizen Studio gerekir; Samsung TV'de imzali paket zorunludur):

1. TV'de **Apps** > `12345` yazip **Developer Mode: On**, PC IP adresini girin, TV'yi yeniden baslatin.
2. Tizen Studio > **Certificate Manager** ile Samsung author + distributor sertifikasi olusturun
   (Samsung Developer hesabi ve TV'nin DUID'i gerekir).
3. Paketi imzalayip kurun:

   ```bash
   sdb connect <TV_IP>
   sdb devices
   scripts/build-tizen.sh <sertifika-profili>
   tizen install -n dist/AcarSignage.wgt -t <TV_ID>
   ```

4. TV'de uygulamayi acin. Ilk acilista **Ayarlar** ekrani cikar: sunucu adresi
   `https://akran.aertieakran.net`, ekran tipi ve sube secilir. Sonrasinda ayarlar TV'de saklanir;
   tekrar acmak icin kumandada **RETURN/GERI** tusuna basin.

---

## 3. LG webOS TV (.ipk)

```bash
scripts/build-webos.sh   # -> dist/AcarSignage.ipk
```

Kurulum:

1. TV'de **Developer Mode** uygulamasini kurun (LG icerik magazasi), LG hesabinizla girip Dev Mode'u acin.
2. PC'de webOS CLI:

   ```bash
   npm install -g @webos-tools/cli
   ares-setup-device        # TV IP + passphrase
   ares-novacom --device <cihaz> --getkey
   ares-install --device <cihaz> dist/AcarSignage.ipk
   ares-launch --device <cihaz> com.acardoviz.signage
   ```

3. Ilk acilista ayar ekranindan sunucu adresini girin. Ayar ekranini tekrar acmak: kumandada **BACK**.

> Not: Dev Mode oturumu LG'de suresizdir ama her ~50 saatte "Dev Mode" uygulamasindan sure uzatmak gerekir.
> Magaza uzeri kalici dagitim icin LG Content Store yayinci hesabi gerekir.

---

## 4. Android kiosk (.apk)

```bash
export ANDROID_HOME=$HOME/Android/Sdk
scripts/build-android.sh            # dist/AcarSignage-debug.apk
scripts/build-android.sh release    # dist/AcarSignage-release-unsigned.apk (imzalanmali)
```

Kurulum:

```bash
adb install -r dist/AcarSignage-debug.apk
```

veya APK'yi cihaza kopyalayip "bilinmeyen kaynaklara izin ver" ile kurun.

- Uygulama tam ekran/kiosk modunda acilir, ekrani uyandirmayi engeller.
- **Ayarlar** icin: kiosk modunda GERI tusuna 1 saniye icinde **5 kez** basin.
- Varsayilan sunucu: `https://akran.aertieakran.net`.

---

## 5. Yerel gelistirme (Node.js)

PHP surumune ihtiyac duymadan denemek icin:

```bash
npm install
PORT=8080 node backend/server.js
# Panel:   http://localhost:8080/admin/
# Ekran:   http://localhost:8080/display/doviz-dikey.html
# TV:      http://localhost:8080/tv/
```

Testler: `npm test`

---

## 6. Sorun giderme

| Belirti | Cozum |
|---------|-------|
| Ekranda "SUNUCU BAGLANTISI YOK" | Sunucu adresi yanlis veya HTTPS sertifikasi gecersiz. TV ayar ekranindan "BAGLANTIYI TEST ET". |
| Panelde kaydet -> "yetkisiz" | `api/config.php` sifresi ile `/admin/giris.html` uzerinden giris yapin. |
| Fiyatlar guncellenmiyor | `data/` klasoru yazilabilir mi? `api/health` calisiyor mu? |
| Medya yuklenmiyor | Hosting `post_max_size` / `upload_max_filesize` limitleri (varsayilan 200M `.htaccess` ile denenir). |
| TV'de siyah ekran | `https` sertifikasi TV tarafindan kabul edilmiyor olabilir; gecerli bir SSL (Let's Encrypt) kurun. |
| Cihaz panelde gorunmuyor | Cihaz en az bir kez sunucuya baglanmali; ayar ekraninda kaydet'e basin. |
