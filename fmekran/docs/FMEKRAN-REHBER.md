# 📡 FMEKRAN — Digital Signage Platformu

Çok firmalı, uçtan uca digital signage: **Yönetim Paneli + TV Player + Video Wall**.
Xibo/Yodeck mantığında, kendi sunucunuzda, tamamen size ait.

---

## 🔑 GİRİŞLER
| Rol | Bilgi |
|---|---|
| 👑 Süper Admin (siz) | `superadmin / fmekran123` |
| Firma yöneticisi | `yonetici / 1234` |

İlk girişte şifreleri değiştirin (sistem hatırlatır). Şifreler SHA-256 hash saklanır.

---

## 🚀 HIZLI BAŞLANGIÇ (5 dakikada ilk yayın)

1. **TV'de** tarayıcıyı açın → `http://SUNUCU/player.html` → ekranda **6 haneli kod** belirir
2. **Panelde** → Ekranlar → **+ Ekran Ekle** → kodu girin → TV saniyeler içinde bağlanır
3. **Medya** → görsel/video yükleyin (1 GB'a kadar, yüksek çözünürlük desteklenir)
   — ya da YouTube linki / web sayfası / hazır şablon (Saat, Duyuru) ekleyin
4. **Playlistler** → + Yeni → içerikleri sırayla ekleyin, sürelerini belirleyin
5. Ekranlar → ekranın **Playlist** düğmesi → atayın → **TV 10 sn içinde yayına başlar**

TV eşleştirmesini sıfırlamak: TV'de `player.html?reset=1`

---

## 🧱 VIDEO WALL (5 ekran = tek görüntü)

1. 5 TV'yi normal şekilde eşleştirin (yukarıdaki adım 1-2)
2. **Video Wall → + Yeni Duvar** → düzen seçin:
   - `1×5 YATAY` (5 ekran yan yana) veya `5×1 DİKEY` (üst üste) veya özel ızgara (2×2 vb.)
   - **Çerçeve payı (bezel):** TV çerçeveleri görüntüyü bölmesin diye % değer (bilmiyorsanız 0, tipik 2-5)
3. Duvar kartındaki **P1…P5 hücrelerine** ekranları yerleştirin
4. Duvara **playlist atayın**
5. **⚙️ Parçaları Hazırla** butonuna basın → **KAYIPSIZ RENDER:**
   yüklediğiniz yüksek çözünürlüklü görsel, duvar düzenine göre birebir piksel
   kesilerek parçalara bölünür (yeniden boyutlandırma yok) ve her TV kendi
   parçasını alır → 5 ekran tek kusursuz görüntü olur

**Önerilen kaynak çözünürlüğü** duvar kartında yazar (ör. 1×5 → 9600×1080).
**Video ve YouTube** duvarda otomatik dilimlenir ve tüm ekranlar **sunucu saatiyle
senkron** oynar (içerik geçişleri aynı anda, video kareleri hizalı).

---

## ⏰ ZAMANLAMA
Ekran veya duvarda **⏰** → kural ekleyin: günler + saat aralığı + playlist.
Örn: Hafta içi 08:00-18:00 → "Gündüz Menüsü", kalan saatlerde varsayılan playlist döner.

## 👑 SÜPER ADMİN
Firmalar ekler/siler, her firmaya **ekran limiti** ve **depolama (GB) limiti** tanımlar,
"Panele Gir →" ile firma panelini yönetir. Firmalar birbirinin verisini göremez.

---

## 🖥️ LOKAL TEST

1. PHP: Windows `winget install PHP.PHP.8.3` · Mac `brew install php` · Ubuntu `apt install php-cli`
2. **Windows:** `lokal-baslat.bat` çift tık · **Mac/Linux:** `bash lokal-baslat.sh`
3. Panel: `http://localhost:8080` → superadmin / fmekran123
4. "TV" simülasyonu: **yeni tarayıcı penceresi** → `http://localhost:8080/player.html`
   (5'li duvar denemek için 5 ayrı pencere açın, her birini ayrı ekran olarak eşleştirin)

### Test listesi
| # | Test | Beklenen |
|---|---|---|
| 1 | Süper admin girişi | Koyu panel, firma listesi |
| 2 | Panele Gir → Demo Firma | Aydınlık firma paneli |
| 3 | player.html aç, kodu panelde gir | TV "Yayın bekleniyor"a düşer, panelde ● ONLINE |
| 4 | Görsel yükle + playlist + ekrana ata | TV ~10 sn'de görseli basar |
| 5 | Duyuru şablonu ekle, playliste koy | TV'de renkli duyuru döner |
| 6 | 1×5 duvar kur, 5 player penceresi ata | Her pencere kendi dilimini gösterir |
| 7 | Parçaları Hazırla | "✅ render" mesajı, media klasöründe tile dosyaları |
| 8 | Paneli kapat-aç | Her şey yerinde (sunucuda kalıcı) |
| 9 | Grup kur + Toplu Yayın Ata | Tüm üye ekranlar aynı anda değişir |
| 10 | RSS şablonu ekle, alt banda koy | Haber başlıkları akar |

## ☁️ SUNUCU (Google Cloud)
Ubuntu 22.04 VM → dosyaları yükle → `sudo bash kurulum.sh` → bitti.
HTTPS: `sudo bash https-kur.sh ekran.firmaniz.com`
Yedek: `sudo tar -czf fmekran-yedek.tar.gz /var/www/fmekran/data /var/www/fmekran/media`

## 🗂️ EKRAN GRUPLARI & WIDGET'LAR (Faz 3)
- **Gruplar:** Ekranlar sayfasının altında. Grup kurun, üyeleri seçin, **Toplu Yayın Ata** ile hepsinin playlistini (ve isterseniz yerleşimini) tek tıkla değiştirin.
- **📰 RSS Haber:** Medya → Şablon → RSS. Metin alanına besleme adresini yazın (örn. bir haber sitesinin /rss adresi). Başlıklar kayan bant olarak akar; sunucu 5 dk önbellekler.
- **🌤️ Hava Durumu:** Medya → Şablon → Hava Durumu. Şehir adını yazın, sistem koordinata çevirir (Open-Meteo, ücretsiz, anahtarsız). TV'de anlık sıcaklık + 3 günlük tahmin gösterir. Not: TV'nin internete çıkışı olmalı.

## 📊 OYNATMA RAPORU (Faz 4)
Sol menü → **Raporlar**: hangi içerik hangi ekranda kaç kez oynadı (bugün / 7 gün / 30 gün) + **CSV indir**.
Reklam veya ekran kirası satarken müşteriye kanıt olarak sunun. Sayaçlar TV'lerden dakikada bir gelir.
Ayrıca: medya silmek artık sunucudaki dosyayı ve wall parçalarını da siler (disk dolmaz); depolama kotası
sunucu tarafında da zorlanır — firma limiti aşarsa yükleme reddedilir.

## 👥 KULLANICILAR · 🎨 BEYAZ ETİKET · ▶ CANLI İZLEME (Faz 5)
- **Kullanıcılar:** Genel Bakış'ın altında. Yönetici (tam yetki) ve Editör (medya/playlist/yerleşim/rapor yönetir; ekran-duvar ekleyemez/silemez, kullanıcı yönetemez) rolleri.
- **Beyaz etiket:** Süper admin → firmayı Düzenle → marka adı + ana renk. Müşterinin panelinde ve TV bekleme ekranında FMEkran yerine kendi markası ve rengi görünür.
- **Canlı izleme:** Ekranlar tablosunda ONLINE ekranların adının altında ▶ şu an oynayan içerik canlı yazar.

## 👁️ ÖNİZLEME · ✨ GEÇİŞLER · 🚨 ACİL DURUM (Faz 6)
- **Önizleme:** Ekran satırında, playlist ve duvar kartlarında 👁 — TV'ye gitmeden panelde canlı izleyin (duvar önizlemesi her hücreyi ayrı kutuda, senkron gösterir). Önizleme sayaçlara/raporlara YAZILMAZ.
- **Geçiş efektleri:** Ekran satırında ✎ → Yumuşak geçiş (fade) / Kaydırma / Yok. Varsayılan fade'dir.
- **Acil Durum Yayını:** Genel Bakış'taki kırmızı kart → mesaj + hedef (tüm ekranlar veya bir grup) → YAYINLA. Tüm hedef TV'ler ~10 sn içinde kesilir; Durdur deyince yayın kaldığı yerden döner. Yalnızca Yönetici kullanabilir.

## 🎨 SERBEST YERLEŞİM · YENİ WIDGET'LAR · TARİHLİ KURALLAR (Faz 7)
- **Serbest yerleşim (Xibo Layout Designer karşılığı):** Ekran ◫ Yerleşim → 🎨 Serbest. Bölgeleri fareyle sürükleyin, köşeden boyutlandırın (%5 ızgaraya oturur), 6 bölgeye kadar, her bölgeye ayrı playlist. Yeşil = ana bölge.
- **⏳ Geri Sayım:** hedef tarih-saat verin, TV'de gün + SS:DD:SS canlı akar.
- **🧾 Fiyat Listesi / Menü Panosu:** her satıra "Ürün;Fiyat" yazın, noktalı-çizgili şık menü panosu oluşur.
- **💱 Döviz Kurları:** USD/EUR/GBP → TL otomatik (frankfurter.app, anahtarsız; TV internete çıkmalı).
- **📅 Tarihli kurallar:** Zamanlamaya başlangıç/bitiş tarihi → tek seferlik etkinlik ve kampanyalar.
- **🔎 Medya arama:** kütüphane kalabalıklaşınca üstteki kutudan filtreleyin.

## ⏯ YAYIN KONTROLÜ · 🌙 UYKU · 📱 TV UYGULAMALARI (Faz 8)
- **Durdur/Başlat:** Ekran satırındaki ⏸/▶ ile tek ekranı, grup kartındaki butonlarla tüm grubu anında durdurun (ekran kararır) / başlatın.
- **🌙 Uyku saatleri:** Ekran ✎ → uyku başlangıç/uyanma saati (gece aşan aralık desteklenir, örn. 23:00→07:00). Ekran o saatlerde tam siyaha döner, sabah kendiliğinden uyanır.
- **📱 TV Uygulamaları:** tv-uygulamalari/ klasöründe Samsung Tizen, LG webOS ve Android APK kaynak paketleri + adım adım derleme rehberi (TV-UYGULAMA-REHBERI.md). En hızlı yol: Android'de Fully Kiosk Browser (rehberde). Uygulamalar yönlendiricidir — sistemi güncelleyince TV uygulamalarını yeniden derlemek GEREKMEZ.

## 📣 KAMPANYA · 📋 VERİ · 📈 GRAFİK · 🖥️ SAĞLIK · 🔒 KİLİT · 💾 YEDEK (Faz 9)
- **Kampanyalar:** Birden çok playlist'i pakete koyun → 📺 Ekranlara Ata ile tek hamlede dağıtın. Zamanlama kuralları kampanyadan üstündür; kampanya durdurulunca ekranlar normal playlistlerine döner.
- **🏷 Etiketler:** Medya kartındaki 🏷 ile etiket verin; arama kutusu ada VE etikete bakar.
- **Veri Tabloları:** Fiyat listesi gibi tabloları tanımlayın; Medya → 📊 Veri Tablosu şablonuyla ekrana koyun. Tabloda satırı değiştirip Kaydet deyin — o tabloyu gösteren TÜM ekranlar ~10 sn'de güncellenir.
- **📈 İstatistik:** Raporlar'ın üstünde son 7 gün grafikli özet: günlük oynatma, en çok oynayan içerik, ekran başına.
- **🖥️ Sağlık:** 90 sn yanıt vermeyen ekran menüde kırmızı rozetle sayılır; Genel Bakış'taki kartta "X dk önce görüldü" ile listelenir.
- **🔒 Playlist kilidi:** Karttaki 🔒 — kilitli playlist'i yalnızca Yönetici düzenler, Editör göremeden dener bile.
- **💾 Yedek:** Genel Bakış → Yedek İndir (tek JSON: medya kayıtları, playlistler, ekranlar, kampanyalar, tablolar…) / Geri Yükle (yalnız Yönetici, onaylı).

## ⚠️ NOTLAR
- TV tarayıcıları videoyu **sessiz** otomatik oynatır (tarayıcı kuralı) — signage'de standart
- Bazı web siteleri iframe'de açılmayı engeller (X-Frame-Options) — o site "Web Sayfası" olarak eklenemez
- YouTube duvarda dilimlenir ancak kare-kare senkron YouTube tarafında ~1-2 sn oynayabilir; kusursuz duvar videosu için MP4 yüklemeniz önerilir
