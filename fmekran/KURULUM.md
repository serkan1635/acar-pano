# FMEKRAN Signage - Kurulum Kilavuzu

Bu klasor, FMEKRAN digital signage platformunu (yonetim paneli + TV oynatici)
paylasimli hostingde calistirmak ve Samsung Tizen / LG webOS / Android TV
uygulamalarini uretmek icin gereken her seyi icerir.

```
fmekran/
  web/                 public_html'e yuklenecek dosyalar (panel + player + PHP)
  tv/common/           TV uygulamalarinin ortak launcher arayuzu
  tv/tizen/            Samsung Tizen paket bilgileri
  tv/webos/            LG webOS paket bilgileri
  tv/android/          Android APK kaynak projesi
  scripts/             paketleme ve sunucu betikleri
  docs/                FMEKRAN kullanim rehberi
```

## 1. Sunucu kurulumu (paylasimli hosting + FileZilla)

1. `scripts/build-web.sh` calistirin (ya da hazir `dist/fmekran-public_html.zip`
   dosyasini kullanin).
2. `dist/public_html` icindeki **dosyalari** FileZilla ile sunucudaki
   `public_html` klasorune yukleyin.
3. Klasor izinleri: `data` ve `media` yazilabilir olmali (755, gerekiyorsa 775).
4. Dogrulama:
   - `https://ADRESINIZ/sync.php?time=1` -> `{"now":...}`
   - `https://ADRESINIZ/` -> yonetim paneli
   - `https://ADRESINIZ/player.html` -> TV oynatici, 6 haneli eslestirme kodu
5. Ilk giris: `superadmin / fmekran123` - **ilk girişte degistirin**.

Yukleme limiti: hosting `upload_max_filesize` degerini `.htaccess` ile 1 GB'a
cekmeye calisir. Hosting buna izin vermiyorsa panelden yuklenebilecek en buyuk
dosya, hostingin limitidir (genelde 64-256 MB); limitin artirilmasi icin hosting
firmasina yazin.

### Kendi sunucunuz (VM) varsa

Ubuntu 22.04 VM icin nginx + PHP-FPM kurulumu tek komutla:

```bash
sudo bash scripts/kurulum.sh
sudo bash scripts/https-kur.sh ekran.alanadiniz.com   # Let's Encrypt
```

## 2. Lokal test

```bash
bash scripts/lokal-baslat.sh      # Windows: scripts\lokal-baslat.bat
```

- Panel: `http://localhost:8080`
- TV simulasyonu: yeni pencere -> `http://localhost:8080/player.html`

## 3. TV uygulamalari

Uygulamalar **yonlendiricidir**: sunucudaki `player.html` sayfasini tam ekran
acar. Sistemi guncelledikten sonra TV uygulamalarini yeniden derlemek gerekmez.

Ortak davranis:
- Ilk acilista sunucu adresi sorulur (varsayilan `https://akran.aertieakran.net`).
- Kaydedince TV'de 6 haneli eslestirme kodu cikar; kodu panelde
  **Ekranlar -> + Ekran Ekle** ile girin.
- Ayarlar: Tizen/webOS'ta **GERI** tusu, Android'de **GERI tusunu basili tutun**.
- Baglanti kesilirse sag altta uyari cikar, baglanti gelince yayin tazelenir.

### Samsung Tizen (.wgt)

```bash
bash scripts/build-tizen.sh                 # imzasiz paket
bash scripts/build-tizen.sh <sertifika>     # Tizen Studio CLI varsa imzali
```

TV'ye kurmak icin paketin **Samsung sertifikasi ile imzalanmasi** ve TV'de
Developer Mode acik olmasi gerekir:

```bash
sdb connect TV-IP
tizen install -n dist/FMEkranPlayer.wgt -t <hedef>
```

### LG webOS (.ipk)

```bash
bash scripts/build-webos.sh
ares-setup-device            # TV'yi tanimlayin (Developer Mode acik olmali)
ares-install --device tv dist/FMEkranPlayer.ipk
ares-launch --device tv com.fmekran.player
```

### Android / Android TV (.apk)

```bash
export ANDROID_HOME=$HOME/Android/Sdk
bash scripts/build-android.sh            # dist/FMEkranPlayer-debug.apk
bash scripts/build-android.sh release    # imzasiz release APK
```

Kurulum: APK'yi cihaza kopyalayin, "bilinmeyen kaynaklar"a izin verip kurun ya da
`adb install -r dist/FMEkranPlayer-debug.apk`.

Cihazi tam kiosk yapmak icin (uygulama ac gomulu ekran gibi davransin):
`app/src/main/AndroidManifest.xml` icindeki launcher intent-filter'a
`android.intent.category.HOME` ve `android.intent.category.DEFAULT`
kategorilerini ekleyip yeniden derleyin.

## 4. Guvenlik notlari

- Panel girisi tarayici tarafindadir; `sync.php` istekleri **kimlik dogrulamaz**.
  Yani sunucu adresini bilen biri veri yazabilir. Internete acik kullanimda
  panel dosyasini (`index.html`) hosting panelinden **.htpasswd** ile korumak
  veya `sync.php`'ye paylasilan bir anahtar eklemek onerilir.
- `data/` klasoru `.htaccess` ile web erisimine kapatilmistir; nginx
  kullaniyorsaniz `location /data/ { deny all; }` kuralini ekleyin.
- Ilk giristen sonra `superadmin` ve firma yonetici sifrelerini degistirin.

## 5. Yedekleme

Panelden: **Genel Bakis -> Yedek Indir**. Sunucudan tam yedek:

```bash
tar -czf fmekran-yedek.tar.gz public_html/data public_html/media
```
