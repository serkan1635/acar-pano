# FMEKRAN Signage

Markadan bagimsiz, cok firmali digital signage platformu (Xibo/Yodeck mantigi):
yonetim paneli + TV oynatici + video wall, kendi sunucunuzda.

- Panel ve oynatici: `web/index.html`, `web/player.html`
- Sunucu tarafi: `web/sync.php` (veri), `web/upload.php` (medya), `web/delete.php`,
  `web/rss.php` (RSS koprusu) - PHP, veritabani gerekmez
- TV uygulamalari: `tv/` (Samsung Tizen, LG webOS, Android)
- Kurulum: [KURULUM.md](KURULUM.md) - TV derleme: [docs/TV-UYGULAMA-REHBERI.md](docs/TV-UYGULAMA-REHBERI.md)
- Platform ozellikleri: [docs/FMEKRAN-REHBER.md](docs/FMEKRAN-REHBER.md)

## Hizli baslangic

```bash
bash scripts/lokal-baslat.sh          # http://localhost:8080 (panel)
bash scripts/build-web.sh             # dist/public_html + dist/fmekran-public_html.zip
bash scripts/build-tizen.sh           # dist/FMEkranPlayer.wgt
bash scripts/build-webos.sh           # dist/FMEkranPlayer.ipk
bash scripts/build-android.sh         # dist/FMEkranPlayer-debug.apk
```

Ilk giris: `superadmin / fmekran123` (degistirin).

TV baglama: TV uygulamasinda sunucu adresini girin -> ekranda cikan 6 haneli kodu
panelde **Ekranlar -> + Ekran Ekle** ile girin.
