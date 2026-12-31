# Söğüt Vadisi • Model için uygulama talimatı

Odak, ders çalışarak büyüyen çevrimdışı bir tablet köyü. Bu paketin içindeki oyunu geliştir. İstenen teslim, açıldığında oynanabilen bağımsız bir sürüm ve sonuçlarını doğrulayabileceğimiz kanıtlar. İşe başlamadan önce 01-Sanat.md, 02-Sahneler.md ve 03-Kabul.md dosyalarını oku. Görüntü görebiliyorsan Atlas.html içindeki ikilileri veya doğrudan odak/, ref/ ve video/ dosyalarını incele. Göremediğin görseli incelediğini söyleme. Sekiz oyunun referanslarını karşılaştırıp Odak için özgün görsel yönü kendin belirle. Renk paleti, mimari biçimler ve malzeme tarifleri isteğe bağlı örneklerdir. Seçimlerini sahnelerden somut gözlemlerle gerekçelendir. Oynanış kuralları ve kabul testleri geçerlidir.

**İlk deneyim** — Oyuncu bir ev için yer seçer. İşçi nehir kıyısındaki çayırdan yürür, yükünü bırakır, iskeleti kurar. İş bitince ocağı tüten eve giden kısa patika ve sıcak bir pencere kalır. Bir sonraki çalışma seansı boyunca oyuncu ekrana dokunmak zorunda kalmaz.

## Çalışma sırası

1. camp/ klasörünü Odak-V2/ adıyla kopyala. Kaynak ve kayıt örneklerini koru. Mevcut sürümü aç, beş yapılı deneme sahnesini ve kayıt mantığını incele. Başlangıç kaynağı camp/index.html ve camp/village.js. Odak-Kamp.html bunların tek dosyalık temel sürümü. Yalnız HTML kabuğunu düzenleyip gerçek kaynakları geride bırakma.
2. Önce çayır, bir işçi ve bir ev üzerinde oynanabilir örnek kur. Geçerli zeminde inşaat ilerlesin. İşçiyi testte geçici olarak durdurduğunda üretim de dursun. Aynı örneği düzelterek çalıştır. Bu kanıtı almadan beş yapıya yayma.
3. Üç işe yoğunlaş. Çevre ve su • köylülerin hareket ve kararları • mimari ve inşaat. Her üçünü aynı oynanışta göster. 01-Sanat.md içindeki öncelikleri izle. Arayüzde mevcut işlevleri ve okunabilirliği koru. Görev kapsamına yeni menüler, hava sistemi, çağlar, karakter seviyesi veya rekabet ekleme.
4. Dünya gerçek zamanlı, kamerayla gezilebilir ve etkileşimli kalsın. İllüstrasyonu zemine koyma. Render edilmiş sahte video, sabit arka plan, fotoğraf kaplama, görseli oyuna yapıştırma veya yalnız filtre değişikliği kabul edilmez. Özgün model ve malzeme üret. Üçüncü taraf kareleri sadece inceleme içindir. Oyuna başka oyunların modellerini, arayüzlerini, sesini ya da dokularını aktarma.
5. Görsel çeşitlilik aynı dünya tohumunda tutarlı kalsın. Ağaç indekslerini bozmamak için dekoratif rastgeleliği ayrı üret. Bir işçinin aleti, yükü, hedefi ve şantiye görünümü aynı durumdan beslensin. Oyun mantığını kare hızından bağımsız kur.
6. Emek tek harcanabilir kaynak. Ahşap taşıma bir animasyon. Oyuncuya odun toplama, yemek, bakım veya çevrimiçi olma şartı getirme. Çalışılmayan günler kayıp yaratmasın. Zaman sayacı dışındaki hareketler puan üretmesin.
7. Yeni sürümü file:// ile, haricî sunucu, ağ, API anahtarı veya kurulum gerekmeden başlat. Adayın kayıt alanını ayır. Eski veriyi yalnız örnek kopyalardan okuyup şema geçişini sınayabilirsin. Kullanıcının gerçek kaydını değiştirme. Üçüncü taraf lisanslarını koru.

## Teslim sözleşmesi

- Odak-V2/ kaynakları ve tek başına açılan Odak-V2.html. Kullanılan başlatma dosyasını açıkça belirt. Ana oyuna veya Flutter projesine birleştirme yapma.
- Kanit/ içinde aynı kameradan gündüz ve gece, kıyı yakını, çalışan işçi, evin aşamaları. En az 20 saniye kesintisiz normal hızlı oyun kaydı veya kayıt olanağı yoksa zaman damgalı kare dizisi ve aynı aralığın olay günlüğü. Yakın planı ve normal oyun mesafesini göster. Eksik cihaz testlerini ve yaptığın değişiklikleri Sonuc.md içine yaz.
- 03-Kabul.md maddelerini kimlikleriyle yanıtla. Her madde için geçti, kaldı veya ölçülmedi ve bir kanıt yolu ver. Adaya özel otomatik kontrolleri ve çalıştırma komutunu ekle. Ekranda yalnız mevcut olan özelliğe yeni geliştirme deme.
- Farklı çözüm seçebilirsin. Renk ve zaman aralıkları sanat önerisidir. Korunacak davranışlar, çalışma ekonomisi, etkileşim ve dürüst ölçüm zorunludur. Eksik bir özellik varsa açıkça belirt. Görevi plan veya yapılacaklar listesiyle bitirme.
