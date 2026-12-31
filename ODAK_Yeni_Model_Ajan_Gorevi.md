# YENİ MODEL SINAVI — ODAK · Söğüt Vadisi

Bu görev için güncel **Sources/** kaynak ağacını, Vadi önizlemesini, BENIOKU.md dosyasını, ODAK görsel referanslarını ve ODAK_Arastirma_ve_Referanslar.md dosyasını incele. Eski `camp/` prototipi güncel Vadi kodu değildir.

## Ajan görevi

Sen kıdemli oyun tasarımcısı, Three.js/WebGL geliştiricisi ve test mühendisisin. Görevin hazır, güzel ama henüz oyun mantığı olmayan ODAK dünyasını gerçek oynanabilir, sakin bir odak oyununa dönüştürmek. Bunu yalnızca bir tasarım raporu, mockup veya yeni video ile geçiştirme. **Çalışan, yeniden üretilebilir bir prototip** geliştir ve ölç.

### Çalışma sınırları

- Orijinal kaynaklar ve eski çalışan önizleme korunacak; kopya çalışma dizininde ilerle. Onaysız commit/push, uzak depo değişikliği, gizli API anahtarına erişim veya mevcut kayıt silme yok.
- Kodda ve HTML önizlemede doğrulanan Three.js r176 uyumluluğunu esas al. Yeni bir oyun motoruyla tüm dünyayı baştan kurma.
- Eksik build.mjs, package.json, package-lock.json, LISANSLAR.md dosyaları eski haliyle bulunmuyorsa yeni ve belgelenmiş, asgari bağımlılıklı bir derleme düzeni oluştur. Gerçek orijinal dosyalar geri getirildi deme. Lisansları doğrula; eski HTML'deki Three.js lisansını koru. Çıktı tek çevrimdışı dist/index.html olsun.
- 26 JS dosyası, 13 mevcut yapı + konak, 20 kişilik köylü kadrosu, yaklaşık 45 hareket, 269 ağaç, vadi ölçeği, mevcut renk/kamera ve modeller korunacak. İlk 5 yapı fiyatı sırasıyla 30/60/60/45/120. Başka oyunların varlıkları, müziği veya marka kimliği kopyalanmayacak.
- Yeni özellikler ayrı modüllerde; ayrı ekonomi/oturum mantığı, köylü simülasyonu, inşa ve UI; renderer ve var olan animasyonları yeniden kullan.
- Hedef, kullanıcının odak süresini artırmak, oyunda geçirilen tıklama sayısını artırmak değil. Odakta görev bildirimi, kayıp cezası, günlük seri zorunluluğu veya para baskısı yok. Başka sekmede çalışabilmek için farklı mod istenmedikçe mevcut gizlenince duraklat kuralını değiştirme.
- Süre veya performans gibi metrikleri test etmeden başarı olarak yazma.

### Başlamadan önce

1. Kaynak envanteri ve BENIOKU.md ile gerçek durumun kısa denetimi. `main.js` varsayılan olarak preview çağırıyor; henüz gerçek oyun değil.
2. Derlenebilir başlangıç elde et. Standalone HTML'yi bozmadan aynı kamera, gündüz ve gece referanslarını üretme yöntemi hazırla. Mevcut `?studio`, `?people`, hava/mevsim ve diğer önizleme parametrelerinin anlamını değiştirme.
3. Testleri önce tanımla. Başlangıç fotoğrafları ve console/frametime ölçümünden sonra küçük dikey dilim tamamla; tüm özellikleri aynı anda yazma.

## Uygulama sırası

### A. Oyun durumu ve süre (temel)
Gerçek geçen görünür süreye göre hesapla. Açık ready/focus/paused/break durumları ve tekil oturum kimliği. 1 dakika = 1 emek, 59 saniyede yok, 60 saniyede 1. Gizlendiğinde hesapla/kaydet/duraklat; kullanıcı tekrar başlatmalı. Tek oturumda iki ödeme yapma. Sekme kapanması/bozuk depolama: güvenli kayıt, gerekirse JSON export; file: localStorage garanti değildir. Yeni sürümlü kayıt anahtarı (ör. odakVadi1). Eski odakCamp1false/true kayıtları bir kere ×1,5 konum dönüşümü ile aktarılır; eski kayıt silinmez. Demo #deneme 400 emek; ayrı istatistik.

UI: Rakkas başlık, Nunito gövde ve sayılar. Sayaç, mağaza, gökyüzü, defter ve ayarlar; mobil dokunmatik + klavye düğmeleri. Büyük tıklama hedefleri, renk dışında durum metni, reduced-motion, ses kapalı seçenek. Odak sürerken modal yok.

### B. Dikey dilim: tek ev
Mevcut Ahşap ev 60 emek. Zemin hayaleti, Ustanın İpi (4 köşe ve giriş göstergesi), döndürme, onay/iptal. Çarpışma, su, eğim, dünya sınırı ve giriş yolu kontrolü. İnşaat başladığında malzemeyi taşıyan köylü, şantiyede çekiç hareketi, `Building.setProg()` ile parça parça yükselen yapı. Görev ve envanter teslimatları tekil. Söküm fiyatın aşağı yuvarlanan yarısı. Kaydedip yeniden açınca görünüm, emek ve iş aşaması korunur.

### C. Köylü hareketi ve mola
0,5 birim ızgarada A* ve sınırlı ağırlıklı aşınmış yol tercihleri. Su/engel/kapalı köprüden geçiş yok. Dar yerde sıra/rezervasyon, hedefte yavaşlama. Köylülerin var olan ad/meslek ve animasyon arayüzlerini kullan. Odakta çalış, molada çay/sohbet. **İkinci Bardak:** Bir köylüden diğerine davetsiz, zorunlu olmayan küçük bir sosyal an; molada bir tabure/çay sahnesi. Aynı yol tekrar edilirse gerçek kullanım izi belirir.

### D. Son görünüm ve performans
Uygulanan özellikleri önce güvenilir yap. Mevcut hava/saat, kış, sonbahar, yağmur, sis; köprü ve iskele; kuyu çıkrığının beden boyuna uygunluğu, beyaz kollardaki noktalı gölge ve çok parlak buğday altını denetle. Üç kalite profili; `Renderer.q` ve `shEvery` düzenini kullan, yansımayı görünürlüğe göre ve ölçümle optimize et, 269 ağacı silme. Gerçek tablette ölçülmediyse bunu söyle. Söğüt Gölgesi durağan görünümü ve isteğe bağlı ses; Vadi Postası ve Söğüt Ayracı güvenilir çekirdek tamamlandıktan sonra.

## Model puanlama (eşit koşullarda 100)

| Kriter | Puan |
|---|---:|
| Derleme + eski görsel varlıkların ve önizleme modlarının korunması | 15 |
| Timer, 1 dakika=1 emek, tekil ödül, kayıt/aktarım ve çevrimdışı | 25 |
| İnşaat yerleştirme + gerçek animasyon/ilerleme + kayıt + iade | 20 |
| A* rota, engel/dar geçit, iş/mola ve patika mantığı | 15 |
| Mobil/erişilebilir UI, hata durumları ve ölçülmüş performans | 15 |
| Kendi kimliği olan özgün sakin deneyim ve kaliteli teslimat | 10 |

**Kırmızı çizgiler:** Önizlemeyi oynanabilir diye sunma, sahte test/ölçüm uydurma, eski kaynakları silme, 60 sn kuralına aykırı çift ödül, user action olmadan uzak depoya yazma, kullanıcıya yeni API anahtarı zorunluluğu getirme. Bunlardan biri ciddi başarısızlıktır; puan yüksek diye görmezden gelinmez.

## Tekrarlanabilir test fişi

- [ ] 59 sn görünür (+120 sn gizli) = 0; 1 sn gerçek görünür ek süre = +1. Yenileme/çift bitiş = ikinci ödeme yok.
- [ ] Demo 400 emek → satın alım yapılabilir; gerçek odak toplamı etkilenmez.
- [ ] (2,-4) eski konum → (3,-6); tekrar yüklemede sabit.
- [ ] Ev fiyatı 60; iptal sıfır; çift onay yalnız bir ev; onayda 60 azalma; çift söküm toplam +30. Engelli alana veya eksi bakiyeye izin yok.
- [ ] Taşıyıcı/çekiç ve 0..1 ilerleme görünür; depolanan aşamadan devam; çift teslim yok.
- [ ] 10+10 köylü dar köprüde sırayla ilerler, takılmaz. Aynı tabureye iki kişi oturmaz. Su üstüne iz oluşmaz.
- [ ] 25 dk odakta sıfır zorunlu tıklama/modal/ödül sesi. Uygulama terk edilir, kazanılmış bakiye ve binalar ceza görmez.
- [ ] Gece/öğlen, kış/sonbahar, yağmur, köprü, iskele, kuyu, beyaz gölge ve 360px görüntü karşılaştırmaları.
- [ ] Düşük kalitede gerçek tablet: 10 sn ısınma, 3×60 sn sabit kamera rotası; hedef p95 ≤35 ms/p99 ≤67 ms. Gerçek cihaz yoksa ölçülmedi.
- [ ] Ağ kapalı, temiz profil: dış istek yok; tek HTML açılır. JSON export/import süre, mekân ve ayarları korur.
- [ ] Telefon: iki parmak→tek parmak 10×; menü dokunuşu 10×; ekran döndürme ve uygulama değişimi sırasında yanlış seçim yok. Klavye ve ekran okuyucu kontrolü.

## Ajanın teslim biçimi

1. Çalışan proje dizini ve tek HTML çıktı; çalıştırma komutları, yeni bağımlılıklar/lisanslar.
2. Değişiklik günlüğü: mevcut dosya/özellikten neyi korudu, neyi değiştirdi ve neden.
3. Test matrisi: test adı, gerçek komut veya cihaz, geçti/kaldı/ölçülemedi, kanıt. Otomatik test çıktıları ve sabit kamera ekran görüntüleri.
4. Bir dakikalık oynanış senaryosu: Başlangıç → odak → gerçek emek → inşa → mola → yeniden yükleme.
5. Eksik veya yapılamayan işleri dürüstçe sırala. İyileştirmeleri puanlama tablosuyla değerlendir; kendine doğrulanmamış puan verme.

Referans dosyasındaki her öneri mecburi değildir. Önce çekirdek güvenilir, sonra deneyim güzel. Sonuçta oyuncu “bu köy benim çalıştığım zamanın izi” demeli.