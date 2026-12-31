# Söğüt Vadisi • Karşılaştırma ve kabul protokolü

Bu bölüm deney tasarımıdır. Aday henüz yapılmadı. Aşağıdaki sayılar önerilen kabul eşikleridir. Tablet ölçümü yapılmış gibi yorumlama. Son kullanıcı testi ve nihai karar Mert'e ait.

## A. Aynı başlangıç koşulları

1. Tek dosyalık temel sürümü ve aday sürümü ayrı, temiz tarayıcı profillerinde, internet kapalıyken aç. Gerçek kullanıcı verilerini kullanma. Hangi dosyanın açıldığını, sürüm özetini, cihazı, işletim sistemini, tarayıcıyı, ekran ve piksel oranını, GPU'yu, pil ve termal durumu kaydet. Otomatik kalite seçimini raporla.
2. Eşit görüntü karşılaştırması için 1440 × 900, DPR 1, yatay, ortografik kamera (9,21,27) → (0,0,0), ölçek 1. Yakın çekim 2,2. Her iki sürümde de aynı açı ve yerleşim. Kullanıcı arayüzü iki tarafta da açık. Geceyi elle seç. Gerçek tablette ayrıca doğal ekran çözünürlüğü ve dokunmayı dene.
3. Üç senaryo kullan. A boş kamp. B beş yapı. C tek ev inşaatı. Her biri için tohum, başlangıç kaydı ve saat aynı kalsın. Ana sürümde kaynak dizininin dışından çalışan yardımcı çekim betiği, oluşturduğu kayıtları yalnız yeni geçici tarayıcı bağlamına yazar. Zamanı sabitleyerek görsel karşılaştırma yapar. **FPS veya gerçek zaman doğrulaması için kullanma.**
4. Betik isteğe bağlıdır. Node.js, Playwright Core ve Edge olan bir geliştirme bilgisayarında paket kökünden çalıştır. Sürüm değişirse temel sürümdeki global adları bekleyen betiğe aday için ayrı bir adaptör yaz. Eski betiği değiştirme.

~~~text
npm install --no-save --no-package-lock playwright-core@1.66.1
node cekim.cjs camp/index.html temel-cekimi
node sinama.cjs camp/index.html
~~~

| Kod | Yerleşim ve an | Mevcut kanıt |
|---|---|---|
| SA1 | Kamp 1 sn | odak/01-kamp.png |
| SA2 | Aynı an, ölçek 2, x yönünde −3 | odak/02-kiyi.png |
| SB1 | 5 sn, gündüz, 85 emek | odak/03-koy.png |
| SB2 | Aynı an, elle gece | odak/04-gece.png |
| SB3 | Aynı an, yakın, x +2 | odak/05-tarla.png |
| SC1–3 | Ev şantiyesi 0,5 / 3,5 / 8,5 sn, yakın, x +2 | odak/06-ev.png, 07-ev.png, 08-ev.png |

B için [tür,x,z] sırası [[0,-2,-4],[1,1,-4],[4,4,-2],[2,4,1],[3,2,4]]. C için [[1,3.6,0]], pending [0]. Bunlar önceden oluşturulmuş gösterim kayıtlarıdır. Kullanıcı etkileşiminin doğrulaması için aşağıdaki akışı ayrıca elle oyna. Adayın yapımı uzun sürerse aynı zamanlara ek olarak aynı aşamada da çek. Çekimin kendisini uygulama kanıtı sayma.

## B. İlk oynama • müdahale etmeden önce izle

Açılışta bir oyuncuya 3 saniye göster, ekranı kapat. Ateş, boş alan ve suyu nerede gördüğünü sor. Sonra deneme köyünde bir ev kurdur. İlk izleyişte açıklama yapma. Kimin işi üstlendiğini, hangi aşamaya geldiğini ve hangi aleti kullandığını sor. Ekranı 30 saniye kendi halinde bırak. Oyuncunun kendi isteğiyle yakınlaştırdığı veya takip ettiği yeri not et. “Sence daha iyi mi?” yerine “Nerede yapay hissettirdi?” diye sor.

## C. Kritik işlevler • birinin kaybı teslimi durdurur

| Kimlik | İşlem | Beklenen sonuç |
|---|---|---|
| K01 | Ağı kapat. HTML'yi aç, yakınlaştır, sürükle. Dokunmayla tekrarla. | Dünya açılır. Ağ zorunluluğu, boş ekran ve sürüklemede yanlış seçim yok. Konsolda engelleyici hata yok. |
| K02 | Ana köyde 59.999 ms, 60.000 ms, 120 sn duraklatma, ardından sekme gizleme. Bir sınırı kontrollü saatle ve gerçek 1 dk ile tekrarla. | İlk iki değer 0 ve 1. Duraklamada artış yok. Gizlenince durur. Yeterli emek yoksa ödeme ve yerleşim yok. |
| K03 | Eski biçim deneme kaydı, yeni kayıt ve ana köy arasında geç. Deneme sıfırlamasını önce reddet, sonra onayla. | Eski başlangıç 350 korunur. Yeni ve sıfır sonrası 400. Sıfırlama yapıları, kesimleri ve işleri temizler. Ana kayıtta aynı veri kalır. Sıfırlama düğmesi yalnız denemede. |
| K04 | 400 ile çadır, ev, tarla, kuyu, değirmen kur. Biri tamamlanmadan yeniden aç. | Bedeller 30, 60, 60, 45, 120. Sonuç 85. Kaydet ve yenile sırasında ikinci ücret veya sahipsiz temel yok. |
| K05 | Kamp ortası, nehir, ağaç, başka yapı, boş çayır, yoldaki işçi üzerinde önizle. İşçi geçince parmağı sabit tut. | Red nedeni okunur. Yeşil/kırmızı yanında metin var. Sabit önizleme kendini yeniler. Dokunmada ikinci onay, farede geçerli tıklama. İptalde harcama yok. |
| K06 | Tarlayı ücretsiz taşı. Kuyuyu kaldırmayı reddet, sonra onayla. K04 sonunda değirmen hâlâ inşa halindeyken dene. Altıncı bir yapı ekleme. | Otlar sadece ayak izinde kaybolur ve eski yerde geri gelir. Taşıma ve iptal ücretsiz. Kuyu iadesi 22. 85 → 107. Devam eden iş doğru yapıya bağlı kalır. |
| K07 | Yolu açık, tek ağacın engellediği bir arsa seç. Ağacı kestir. Kesim sırasında ve sonrasında yenile. | İşçi varır, keser, seçilen ağaç kaybolur, alan açılır. Diğer ağaçlar kalır. Aynı emir iki kere çalışmaz. |
| K08 | Eve işçi giderken geçide yeni yapı taşı. Ardından iki işçiyi karşı yönlere gönder. | Yeniden yönlenme, bekleme veya açıklamalı ret. İşçi suya, duvara, tarlanın içine geçmez. Ulaşılamayan yerde puan silinmez. |
| K09 | Kaydı yüklerken eski listedeki ağaç, yapı, harcama ve bekleyen işler ile yeni oturumu karşılaştır. | Eski veri okunur. Aday ana kaynak depolamasını ezmez. Ev taşıma, değirmen dönüşü ve silme, ışık modu ve sayaç çalışır. |

Kontrollü olumsuz örnekler sadece geçici kopyada. K02 için yanlışlıkla 59.999 ms'de puan veren sürümü, K06 için iadeyi iki kez yapan sürümü kullan. Sağlam → bozuk → düzeltilmiş sonuçlarını yaz. Bozuk sürüm de geçiyorsa testi geçersiz say. Gerçek kayıt üzerinde bozma deneyi yapma.

## D. Görsel ve davranışsal inceleme

| Kimlik | Ölçüm ve örnek eşik | Kanıt |
|---|---|---|
| G1 | Beş yapı 360 piksel genişliğe küçültülmüş sahnede isim etiketi olmadan ayırt edilir. 3 kişiden en az 2'si beşini de tanır. | Kör yanıtlar ve SB1 |
| G2 | Gündüz ve gece aynı açı. Ateş, kapı, tarla, kıyı ve arsa sınırı gösterilebilir. Gece ev ile karanlık orman birleşmez. | SB1 ve SB2, iki yakın detay |
| G3 | Aynı kıyı taşı üzerinde 5 sn yavaş inceleme. Akışta en az iki izi üç ayrı anda takip et. Kök tabanı sabit. | SA2 ve üç işaretli kare |
| C1 | 60 sn içinde boşta yürüyüş, bekleme, dönüş veya sosyal karşılaşmadan en az üçü. Üç kişinin aynı zamanda aynı döngüye kilitlenmediğini göster. | 3 aktörün zaman damgalı eylem listesi |
| C2 | Normal oyun hızında rüzgâr yönü değiştiğinde çim, taç ve dumanın farklı gecikmelerle tepkisini izle. | Aynı görüntüden önce ve sonra |
| M1 | 10 iş ataması, 2 karşılaşma ve 1 yol kapatma. Çakışma, sonsuz bekleme ve ışınlanma sıfır. | Konum günlüğü ve video |
| M2 | İşçiyi geçici testte varıştan önce 3 sn durdur. İş ilerlemesin. Devamında evin en az beş mantıksal evresi ve diğer yapılara özgü sıra var. | İşçi kimliği, aşama, temas ve zaman |
| M3 | Şantiyeyi üç ayrı aşamada yenile. İş son kaydedilmiş aşamadan devam eder. Bir şantiye başına tek tahsilat. | Her denemede bakiye ve aşama |
| A1 | Video 0,25 hızda. En az 8 adımda sabit basan ayağın yerle teması, omuzdaki yükün bağlantısı, çapada iki el. Belirgin kayma ve kopma varsa örnek zamanı yaz. | Yakın plan |
| A2 | 5 vuruşta temas ile ilk yerel tepki arasında önerilen tolerans 100 ms. İşçisiz toz veya boşa giden darbe yok. | Kare hızı bilinen video veya olay günlüğü |
| P1 | Aynı donanım ve aynı çözünürlükte her sürüm için 10 sn ısınma ardından 3 × 60 sn. İlk 20 sn sabit köy, 20 sn kaydırma, 20 sn yakın şantiye. | Ham kare aralıkları, ortanca ve p95, etkin DPR, cihaz |
| P2 | 10 kez kur, taşı ve kaldır. Bellek, geometri ve malzeme sayısını aynı boş durumda karşılaştır. Sürekli artış varsa araştır. | Önce/sonra sayaçları, ısınma notu |

P1 önerilen tablet hedefi p95 kare süresi ≤ 33,3 ms ve temel sürüme göre en fazla %15 artış. Ölçüm rAF aralıklarıyla, sekme öndeyken, kayıt yükü iki tarafta da eşitken yapılır. Sıralı örneklerde p95 sırası ceil(0,95 × N). Üç tekrarın ayrı sonuçlarını ve medyanını bildir. Öykünme fiziksel tablet ölçümü yerine geçmez. Başlangıç SB1 için tek yazılımsal Edge çekiminde Three.js ana render sayacı 1055 çağrı ve 31.000 üçgen gösterdi. Bu bir darboğaz hipotezi, FPS ölçümü değildir.

## E. Tarafsız değerlendirme

İlk değerlendirmede sürüm adlarını sakla, A/B sırasını rastgele belirle. Aynı kayıttan aynı açıyı göster. Yazarı ve diğer incelemeleri ilk cevaplar alınana kadar gizle. Sonra davranış testleri ve performans sonuçlarını aç. Bulguyu aynı adımlarla yeniden üret. Düzeltmeyi tekrar denetlet.

Önerilen ağırlıklar G grafik %25, C canlılık %20, M mekanik %20, A animasyon %15, P performans %10, K korunma %10. Her test 0 = gözlenen başarısızlık, 1 = kısmi, 2 = ölçütü karşıladı. Ölçülmeyen hücre boş kalır. Bütün kanıtlar tam ve tüm kritikler geçmişse kategori katkısı = ağırlık × alınan puan / mümkün puan. Eksik kanıt, kritik kayıp veya eksik tablet testi varsa toplam puan verme. Görsel tercih ve ölçüm sonuçlarını ayrı yaz.


## F. Betiklerin sınırı ve örnek sonuç

Oyunu veya Atlas’ı açmak için Node.js gerekmiyor. Yalnız otomasyon istersen paketin geçici bir kopyasında, Node.js 24 ve Microsoft Edge bulunan ortamda yukarıdaki komutları kullan. İlk satır ağ üzerinden test bağımlılığını o kopyaya kurar. Playwright Core 1.66.1 zaten yerelde çözümleniyorsa bu adımı atla. Betikler yeni, çevrimdışı tarayıcı bağlamları açar ve günlük profile yazmaz.

sinama.cjs yalnız K02, K03 ve K06 maddelerinin bir bölümünü sınar. K02 kontrollü saatle sınır ve mola, K03 eski deneme tabanı, sıfırlama ve asıl köyün ayrımı, K06 tek kuyu ile iptal ve iade. K04 sonundaki beş yapılı bakiye senaryosu ayrıdır. Adayda global adlar veya veri yapısı değişirse ayrı bir uyarlama kullan. Doğrulama koşullarını gevşetme.

| Kopya | Beklenen | Gözlenen |
|---|---|---|
| Temel | 59.999 ms, 60.000 ms ve molada 0 / 1 / 1 | 0 / 1 / 1 |
| Bölende 60.000 yerine 59.999 | K02 hatası | 1 / 1 / 1, test durdu |
| İlk düzeltme | K02 geçer | 0 / 1 / 1 |
| İade iki kez | 350 − 45 + 22 yerine 349, K06 hatası | 349, test durdu |
| İkinci düzeltme | 327 ve kuyu sayısı 0 | 327 ve 0, K03 de geçti |

Yalnız temel oyunun geçici kopyaları sınandı. Aday bulunmadan karşılaştırma puanı hesaplanmadı.
