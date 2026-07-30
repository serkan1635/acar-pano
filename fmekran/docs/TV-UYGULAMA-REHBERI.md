# FMEkran TV Uygulamalari - Derleme ve Kurulum

Uc platformda da uygulama ayni islevi gorur: sunucu adresini saklar ve
`https://SUNUCU/player.html` sayfasini tam ekran acar. Tum yayin mantigi
sunucudadir, bu yuzden **sistemi guncelleyince TV uygulamalarini yeniden
derlemek gerekmez**.

Ortak arayuz kaynagi: `tv/common/` (`index.html`, `js/launcher.js`, `css/launcher.css`).

| Platform | Paket | Betik |
|---|---|---|
| Samsung Tizen | `.wgt` | `scripts/build-tizen.sh` |
| LG webOS | `.ipk` | `scripts/build-webos.sh` |
| Android / Android TV | `.apk` | `scripts/build-android.sh` |

## Kullanici akisi

1. Uygulamayi acin -> sunucu adresini girin (varsayilan `https://akran.aertieakran.net`).
2. **Baglantiyi test et** -> yesil yazi gorunce **Kaydet ve baslat**.
3. TV'de 6 haneli kod cikar -> panelde **Ekranlar -> + Ekran Ekle** ile girin.
4. Ekrana playlist atayin; TV ~10 saniyede yayina baslar.

Ayarlara donmek: Tizen/webOS'ta **GERI**, Android'de **GERI tusunu basili tutmak**.
Eslestirmeyi sifirlamak: Ayarlar -> **Eslestirmeyi sifirla** (player'i `?reset=1` ile acar).

## Samsung Tizen

Gereken: Tizen Studio (CLI) + Samsung sertifika profili + TV'de Developer Mode.

```bash
bash scripts/build-tizen.sh              # imzasiz paket (test/inceleme)
bash scripts/build-tizen.sh MyProfile    # imzali paket
sdb connect TV-IP
tizen install -n dist/FMEkranPlayer.wgt -t <hedef-adi>
```

Not: Samsung TV'ler imzasiz paketi kurmaz. Sertifika, Tizen Studio icindeki
Certificate Manager'dan Samsung hesabiniz ile olusturulur.

## LG webOS

Gereken: `@webos-tools/cli` (`npm i -g @webos-tools/cli`) + TV'de Developer Mode
(LG Developer hesabi, Developer Mode uygulamasi acik kalmali).

```bash
bash scripts/build-webos.sh
ares-setup-device
ares-install --device tv dist/FMEkranPlayer.ipk
ares-launch --device tv com.fmekran.player
```

## Android / Android TV

Gereken: Android SDK (cmdline-tools, platform 34, build-tools 34) + JDK 17.

```bash
export ANDROID_HOME=$HOME/Android/Sdk
bash scripts/build-android.sh             # debug APK (dogrudan kurulabilir)
bash scripts/build-android.sh release     # imzasiz release APK
```

Kurulum: `adb install -r dist/FMEkranPlayer-debug.apk` veya APK'yi cihaza
kopyalayip dosya yoneticisinden kurun.

Kiosk onerileri:
- Ekran uyumasin: uygulama `FLAG_KEEP_SCREEN_ON` kullanir; ayrica cihaz
  ayarlarindan uyku suresini "kapali" yapin.
- Uygulamanin ev ekrani yerine gecmesi icin manifest'teki launcher
  intent-filter'a `HOME` + `DEFAULT` kategorilerini ekleyin.
- Alternatif (derleme yapmadan): Fully Kiosk Browser gibi bir kiosk tarayiciya
  `https://SUNUCU/player.html` adresini verin.
