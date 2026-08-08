# FMEkran — Gerçek Zamanlı Sunucu (WebSocket + MySQL)

Panelde bir değişiklik yapıldığı anda ekranlar güncellenir (~100 ms).
Ekran durumu (çevrimiçi/çevrimdışı, çözünürlük, o an oynayan içerik) canlıdır ve
panelden ekrana **uzaktan komut** gönderilebilir (yenile / yeniden başlat / eşleştirmeyi sıfırla).

WebSocket kurulamazsa istemci kendiliğinden sürüm yoklamasına düşer — sistem her koşulda çalışır.

## 1) Kurulum (VPS / root erişimi)

```bash
cd fmekran/realtime/deploy
sudo bash kur.sh
```

Betik şunları yapar: Node.js 20 + MariaDB kurulumu, veritabanı ve kullanıcı oluşturma,
`.env` yazma (şifre üretilir), şema kurulumu, `systemd` servisi (`fmekran-realtime`).

Kontrol:

```bash
curl -s http://127.0.0.1:8090/rt/health     # {"ok":true,...}
systemctl status fmekran-realtime
journalctl -u fmekran-realtime -f
```

## 2) nginx (wss:// için zorunlu)

`fmekran/realtime/deploy/nginx-fmekran.conf.example` içindeki `/rt/` bloğunu site
yapılandırmanıza ekleyin, sonra:

```bash
nginx -t && systemctl reload nginx
```

Tarayıcıdan kontrol: panelde konsol hatası olmaması ve `wss://ADRES/rt/ws` bağlantısının
`101 Switching Protocols` alması yeterli.

## 3) Veri katmanı: iki kip

**A) PHP kipi (varsayılan, kurulum gerektirmez)**
Veriler `data/*.json` içinde kalır; `sync.php` her yazmadan sonra Node'a haber verir,
Node da ekranlara anında push eder. Hiçbir ek adım yok.

**B) MySQL kipi (önerilen, çok ekran/çok kullanıcı için)**
Veriyi Node + MySQL yönetir (eşzamanlı yazmada JSON dosyası veri kaybı riski taşır).

```bash
cd /var/www/fmekran/realtime
node migrate-json.js /var/www/fmekran/public_html/data   # mevcut veriyi aktar
```

Sonra nginx'te `location = /sync.php` proxy bloğunu açın (örnek dosyada yorumda) ve
nginx'i yeniden yükleyin. Panel/oynatıcı tarafında kod değişikliği gerekmez —
`sync.php` sözleşmesi birebir aynıdır.

## 4) Uçlar

| Uç | Açıklama |
|---|---|
| `GET /rt/health` | Sunucu ve bağlı istemci sayısı |
| `WS /rt/ws` | Gerçek zamanlı kanal (panel + oynatıcı) |
| `GET /rt/revs?keys=a,b` | Anahtar sürümleri (WebSocket yoksa yedek yoklama) |
| `GET /rt/screens?firm=f1` | Ekranların canlı durumu |
| `POST /rt/command` | `{firm,screenId,action}` → `refresh`, `reload`, `emergency`, `clear-emergency`, `pair-reset` |
| `POST /rt/log` | Oynatma günlüğü kaydı (raporlar) |
| `GET/POST /sync.php` | MySQL kipinde veri deposu (PHP ile aynı sözleşme) |

Çevrimdışı ekrana gönderilen komut `commands` tablosunda kuyrukta bekler ve ekran
bağlandığı anda iletilir.

## 5) Güvenlik

- `.env` içindeki `API_TOKEN` doldurulursa yazma ve komut uçları `X-Api-Token` başlığı ister.
- Node yalnızca `127.0.0.1` dinler; dışarıya sadece nginx üzerinden `/rt/` açılır.
- `/data/` dizini nginx tarafında `deny all` ile kapatılmalıdır (`.htaccess` nginx'te çalışmaz).
- İlk kurulumdan sonra panel şifrelerini değiştirin.

## 6) cPanel / paylaşımlı hosting

Root erişimi yoksa cPanel → **Setup Node.js App**: uygulama kökü `realtime/`,
başlangıç dosyası `server.js`, ortam değişkenleri `.env.example`'daki gibi girilir.
WebSocket'i cPanel'in kendi proxy'si taşır; taşımıyorsa istemci otomatik olarak
sürüm yoklamasına düşer ve sistem yine çalışır (gecikme ~5 sn).
