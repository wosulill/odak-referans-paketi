# ODAK · Söğüt Vadisi — Geliştirme araştırma dosyası

**Tarih:** 1 Ocak 2027 · **Kapsam:** Altı GPT-6.2 Astra Ultra araştırma ajanı + bağımsız proje incelemesi.

**Amaç:** Yeni bir kodlama modeline, hazır 3B dünyayı gerçek, huzurlu ve oynanabilir bir odak oyununa dönüştürecek somut referanslar vermek. Bu dosya bir geliştirme planıdır; oyuna henüz değişiklik uygulanmadı, testler çalıştırılmadı.

## 1. Önce mevcut projeyi koru

Güncel `Sources/` kaynak ağacı, `Sources/BENIOKU.md` ve Vadi önizlemesi temel girdilerdir. Bu deponun eski `camp/` ve `Odak-Kamp.html` prototipini tarihsel referans olarak koru; güncel Vadi kaynakları yoksa bunları eski kamp dosyalarıyla karıştırma.

**Doğrudan incelenen kanıt:**
- `main.js` Three.js kullanıyor; varsayılan giriş `preview()` fonksiyonuna yönleniyor. Önizleme sahnesi gerçek ekonomi, kayıt veya köylü AI sistemi değil.
- `Vadi önizlemesi.html` içindeki Three.js sürüm işareti **r176**; dosyada Three.js lisans bildirimi de var. Motoru değiştirip sıfırdan başlama. İlk derleme denemesinde r176 uyumluluğunu esas al; kesin bağımlılıkları doğrula.
- `core/renderer.js` özel gölge, su yansıması, HDR/MSAA, AO, bloom ve DoF hattı içeriyor. `q.pr, q.msaa, q.shadow, q.ao, q.bloom, q.dof, q.refl, q.reflSize` zaten var; `shEvery` ile gölge yenileme sıklığı ayarlanıyor. Kalite modu mevcut tasarıma bağlanmalı.
- `build/catalog.js` 13 yapı türü + konak yükseltmesi; ilk beş tür ve fiyat korunur: çadır 30, ahşap ev 60, tarla 60, kuyu 45, değirmen 120. `Building.setProg(p)` yerleşik ve gölge/aksesuar görünürlüğüyle ilişkili. `geo.js` geometrik parçaların doğuş sırasını saklıyor.
- `life/people.js` hazır köylü kadrosu, ad/iş/ölçek, 18 kemikli IK, `play(fn, opts)`, `take(slot, geo)`, `drop()`, `update(dt, env)` arayüzlerini sağlıyor; `poses.js` yürüyüş, taşıma, çekiç, biçme, çay, oturma, kitap okuma gibi hareketleri zaten barındırıyor. Yeni animasyonları çizmeden bunları bağla.
- `world/layout.js` sabit vadi, `heightAt`, `riverDist`, sınırlar, söğüt, ateş ve orijinal ağaç dağılımını içeriyor. Eski konumların ×1,5 aktarımı README'deki gereksinim.
- Üç özel referans görüntüsünü inceledim: gündüz sahnesinde sıcak kiremitler, turkuaz su, yoğun yeşillik; gecede sıcak pencereler ve ateş, soğuk mavi-yeşil çevre; köylü kadrosunda yuvarlak, oyuncak karakterler, renkli geleneksel kıyafetler. Bu kimlik korunmalı. Yapıları ve karakterleri referans oyunların kopyalarıyla değiştirme.

**Derleme boşluğu:** İncelenen güncel kaynak paketinde `Sources/src` altında 26 JS dosyası, Sources altında BENIOKU.md bulunuyor. Ekran görüntülerinde görülen `build.mjs, package.json, package-lock.json, LISANSLAR.md` yüklenmemiş; Odak-Referans-Paketi.zip içinde de yok. Asıl dosyalar edinilemezse yeni, açıkça belgelendirilmiş derleme düzeni kurulabilir; eski dosyaların birebir geri getirildiği iddia edilmemeli. Çalışan eski HTML önizlemeyi değiştirmeden sakla.
- [Three.js r176](https://github.com/mrdoob/three.js/releases/tag/r176)
- [esbuild: bundle ve legal comments](https://esbuild.github.io/api/#bundle) — yeni derleme alternatifi; mevcut olmayan build.mjs'nin içeriğinin kanıtı değildir.

## 2. Tek cümlelik tasarım hedefi

> Sen çalışırken vadi sessizce yaşar. Sen mola verdiğinde vadi de mola verir. Birikimin, geriye dönüp baktığında görebildiğin bir köydür.

Bu oyun bir şehir yönetim simülasyonu değil, **gerçek çalışmanın görsel karşılığı**. Yönetim oyunlarının üretim zincirleri, açlık, günlük zorunluluk, ceza ve yığılmış görevleri odağa zarar verebilir. Ödül menüsüne değil köyün kendisine bakınca ilerleme anlaşılmalı.

## 3. Referans rotası A — Odak ve ilerleme

| Birincil referans | ODAK'a alınacak tasarım ilkesi |
|---|---|
| [Forest – resmi site](https://www.forestapp.cc/) | Geçen süreyle büyüyen görünür dünya. ODAK karşılığı: söğüde seans kurdelesi, saat başına fener. |
| [Spirit City – geliştirici mağaza sayfası](https://store.steampowered.com/app/2113850/Spirit_City_Lofi_Sessions/) | Görev/timer/kişiselleştirme ayrı; odakta az etkileşim. |
| [Rusty's Retirement – resmi mağaza](https://store.steampowered.com/app/2666510/Rustys_Retirement/) | Sakin odak modu; küçük ve kendi kendine çalışan dünya. |
| [Focusmate: nasıl çalışır](https://www.focusmate.com/how-it-works/) | Başlangıç niyeti, sonda isteğe bağlı geri bakış. |
| [Time Timer](https://www.timetimer.com/pages/our-story) | Kalan süreyi sessiz görsel gösterge ve sayı ile okunabilir kıl. |
| [Calm Technology – Amber Case](https://calmtech.com/) | Odak anında bildirim, modal ve zorunlu tıklama yerine çevresel değişim. |
| [Biwer ve ark., mola biçimleri araştırması](https://bpspsychub.onlinelibrary.wiley.com/doi/full/10.1111/bjep.12593) | Kısa/uzun odak seçenekleri sun; tüm kullanıcılar için tek optimum Pomodoro oranı iddia etme. |
| [Leroy & Glomb – işe dönüş planı](https://doi.org/10.1287/orsc.2017.1184) | İşten ayrılmadan önce kısa dönme planı fikri. |
| [Kinder World – Lumi'nin uygulama açıklaması](https://play.google.com/store/apps/details?id=com.LumiInteractive.KinderWorldGreen) | Oyun dışındayken bitkilerin ölmemesi gibi bağışlayıcı tasarım; bir hafta yoksa birikim kaybı yok. |
| [Neko Atsume – resmi oyun açıklaması](https://www.nekoatsume.com/en/about.html) | Ziyaret/hatıra defteri; kaçırılan süreli etkinlik değil, kalıcı bir anı. |

**Uygulama:** Durum makinesi ready → focus → paused veya break → ready. 60 gerçek aktif saniye = 1 emek. Süre tamamlanınca tam bir kez oturum yaz. İsteğe bağlı 12/3, 25/5 ve kişisel süre; dakika birim fiyatı aynı. Mola ekranında isteğe bağlı “Söğüt Ayracı”: *Dönünce ilk adımım…*; cihazda saklanır, puan vermez.

Sekme gizlendiğinde duraklatma, mevcut README kuralıdır. Başlatmadan önce açıkça duyur. Kullanıcının başka uygulamada çalışmasına izin veren ayrı mod ancak ürün kararıyla, hedefi aşmayan ve dönüşte onaylanan taslak süreyle eklenebilir; varsayılan kuralı sessizce değiştirme.

## 4. Referans rotası B — Köylüler, dolaşım ve canlı köy

| Birincil kaynak | Somut uygulama |
|---|---|
| [Red Blob Games – A* kavramı](https://www.redblobgames.com/pathfinding/a-star/introduction.html) / [uygulama](https://www.redblobgames.com/pathfinding/a-star/implementation.html) | 0,5 birim hücre, duvar/su/yapı engeli, farklı maliyetli zemin. Navigasyon ile yumuşak hareketi ayrı tut. |
| [Craig Reynolds – Steering Behaviors](https://www.red3d.com/cwr/steer/gdc99/) | Hedefte yavaşlama, hafif komşu ayrımı, koridor içindeki doğal hareket. |
| [David Silver – Cooperative Pathfinding](https://ocs.aaai.org/Library/AIIDE/2005/aiide05-020.php) | Yalnız kritik dar geçitler için sıra/rezervasyon; 20 kişilik sahneye başlangıçta karmaşık global algoritma gerekmez. |
| [Helbing ve ark. – yaya patikaları](https://arxiv.org/abs/cond-mat/9805158) | Geçişler patika izini güçlendirir, kullanılmayan yollar kademeli solar. |
| [David Graham – Utility Theory](https://www.gameaipro.com/GameAIPro/GameAIPro_Chapter09_An_Introduction_to_Utility_Theory.pdf) | Açıklanabilir iş seçimi: mod, mesafe, uygunluk, boş yer ve devam eden işe avantaj. |
| [Rune Skovbo Johansen – Locomotion](https://runevision.com/thesis/) | Var olan yürüyüş döngüsünü karakterin gerçek hızına bağla, ayak kaymasını azalt. |
| [Foundation – geliştirici basın kiti](https://www.polymorph.games/presskit/) | İhtiyaca göre doğal yollar ve konut/çalışma hayatı; görsel olarak okunabilir şehir. |
| [UNESCO çay kültürü](https://ich.unesco.org/en/RL/culture-of-cay-tea-a-symbol-of-identity-hospitality-and-social-interaction-01685) | Çay, sosyal buluşma ve misafirlik çağrışımı; köyün mola sistemi için kültürel referans. |

**Önerilen mimari:** WalkableGrid, JobBoard, VillagerState, Reservations, TrailField. Izgara mevcut BOUNDS'dan hesaplanır; sekiz yön varsa köşe kesme engeli ve diagonal maliyet. Pozitif, sınırlı maliyet indirimi (ör. aşınmış yol 1 maliyet, normal yol 1,2); gerçek geçişte iz, su ve yapı içlerinde asla iz yok. Tek bir rastgelelik tohumu ile tekrar üretilebilir simülasyon. Bir iş yalnız tek köylüye rezerve edilir; varış/başarısızlık/iptal durumunda rezervasyon bırakılır. İş ve animasyon seçimini ayrı tut, yaklaşma hızını gerçek yürüme hızıyla bağla.

**İmza sahne — İkinci Bardak:** Mola başladığında bir komşu söğüt altında boş tabureye ikinci çayı bırakır. Bir diğeri gelir ve oturur; tekrar eden buluşmaların yolunda patika belirir. Oyuncudan tıklama istemez. Odakta gösterilen zorunlu olay yok, gerçek durumu dışında kart üretmez.

## 5. Referans rotası C — İnşa ve yerleştirme

| Birincil kaynak | Uygulama ilkesi |
|---|---|
| [Widelands geliştirici sunumu, s.7](https://www.widelands.org/~sirver/wihack2010/WiHack2010Talk.pdf#page=7) | Taşıyıcı malzemeyi getirir, usta inşa eder, sonra sakin kullanır. Yalnız bu okunabilirliği aktar. |
| [Widelands oduncu kulübesi veri tanımı](https://raw.githubusercontent.com/widelands/widelands/master/data/tribes/buildings/productionsites/barbarians/lumberjacks_hut/init.lua) | İnşa bedeli, iade ve görsel aşamaları ayrı veri alanları yap; ODAK'ın yarım iade kuralını değiştirme. |
| [Tiny Glade geliştirici günlüğü](https://store.steampowered.com/news/app/2198150/view/4220517501568004801) | Yapı ve yolun ilişkisi okunabilir olsun: ODAK'ta kapıya ulaşan yolun eşiğinde otomatik birkaç taş. |
| [Townscaper – geliştirici sayfası](https://store.steampowered.com/app/1291340/Townscaper/) | Yerleştirme sonucunun güzel görünmesine odaklan; zorlayıcı şehir ekonomisini alma. |
| [Dorfromantik – geliştirici sayfası](https://store.steampowered.com/app/1455840/Dorfromantik/) | Arazi/su/köy uyumunu anlaşılır göster; sınırlı kaynak baskısı zorunlu olmasın. |
| [Red Blob Games – Grid Parts](https://www.redblobgames.com/grids/parts/) | Döndürülmüş ayak izi, kenar, giriş alanı ve köşeler ayrı. |
| [Three.js Raycaster](https://threejs.org/docs/pages/Raycaster) | Zemine dokun, inşa alanının dünya koordinatını al; UI tıklaması zemine sızmasın. r176 ile teyit et. |
| [Terrain3D Height Tool](https://terrain3d.readthedocs.io/en/1.1/docs/keyboard_shortcuts.html#height-tool) | Temel düzleşir, çevresi yumuşak geçişle birleşir; referans, bağımlılık değil. |
| [Three.js BufferGeometry](https://threejs.org/docs/pages/BufferGeometry.html) | Değişen arazi koordinatları, normal ve sınır verileri güncellensin. |
| [W3C dragging alternatives](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements) | Sürükleme dışında dokun → döndür → onayla. |

**Uygulama:** Hayalet yapı geçerli/geçersiz durumu hem şekil/metin hem renkle gösterir. Zeminin geçerliliği tam ayak izi ve giriş noktasından doğrulanır; iptal sırasında bakiye ve mesh değişmez. Onaylamada tek atomik işlem ücret alır; mevcut Building.setProg ile 0 → 0,25 → 0,65 → 1 örnek aşamaları çalıştır. Eşikler parçaların doğuş sırasına göre ayarlanır. Taşıyıcı `carryLog` veya uygun taşıma hareketi, usta `hammer`; varışta ve geçerli onHit olayında ilerleme, ham animasyon sayısına bağlı çift ödeme yok. Söküm `floor(fiyat/2)`; yalnız bir kez. Arazi düzleştirme hem heightAt hem görünür mesh ve grid için ortak değişiklik kaydı kullanır.

**İmza sahne — Ustanın İpi:** Dört kazıkla işaretli parsel; ipin zemine göre yüksekliği eğimi gösterir. Kapı tarafında kısa giriş çizgisi. Güzel, ucuz geometri; mobilde dokun, 90° döndür, onayla.

## 6. Referans rotası D — Anadolu sanat kimliği

| Birincil kaynak | ODAK'a uyarlama |
|---|---|
| [Bursa Alan Başkanlığı – Cumalıkızık envanteri, s.2](https://alanbaskanligi.bursa.bel.tr/wp-content/uploads/cumalikizik-koyu.pdf#page=2) | Kapı → avlu → hayat/işlik ilişkisi; evlerin arasına yaşam alanı. Bire bir Söğüt tarihi rekonstrüksiyonu değildir. |
| [UNESCO Bursa ve Cumalıkızık](https://whc.unesco.org/en/list/1452/) | Kırsal yerleşim ile kamusal/üretim alanlarının ilişkisi. |
| [UNESCO Safranbolu](https://whc.unesco.org/en/list/614) | Ahşap ve taş yapıların katmanları, organik yerleşim; var olan konak kimliğini güçlendir. |
| [Söğüt Ertuğrul Gazi Müzesi](https://bilecik.ktb.gov.tr/TR-69097/sogut-ertugrul-gazi-muzesi.html) | Yerel dokuma, peşkir, tartı ve ölçü aletleri; pazar tezgâhı/eşyaları için form referansı. |
| [Pazaryeri Kaymakamlığı – Kınık çömlekçilik](https://www.pazaryeri.gov.tr/kinik-ky-geleneksel-mlekilik-senligi) | Aynı kap modelini farklı kuruma tonlarında göster. |
| [Jane Ng, Firewatch sanat sunumu, s.50](https://media.gdcvault.com/gdcchina15/slides/Ng_Jane_Art%20of%20Firewatch_EN.pdf#page=50) | Uzak planların renk ve sis ile ayrılması; ODAK'ın kendi görünüşünü koruyarak ön/orta/arka planı okut. |
| [UNESCO Ebru](https://ich.unesco.org/en/RL/traditional-turkish-art-of-ebru-00644) | Suluboya benzeri özgün seans anısı için teknik ilham. |
| [UNESCO Hıdrellez](https://ich.unesco.org/en/RL/spring-celebration-hidrellez-01284) | Doğanın uyanması ve bahar atmosferi; gelenekleri doğru, özgün ve saygılı yorumla. |
| [Poly Haven lisansı](https://polyhaven.com/license) | İndirilebilir varlıklar CC0; tüm site görselleri aynı statüde değil. Gerektiğinde özgün stile uyarlanmış düşük maliyetli varlık. |

**Görsel imza — Yağmurdan Sonra Avlu:** İki mevcut yapının arasında taş döşeli, yarı açık kapılı, çömlek, katlı peşkir ve küçük terazili bir avlu. Yeni büyük bina gerekmez. Zemin ıslaklığı, ışık ve birkaç prop ile hikâye anlat. Kuyu çıkrığı boyunu köylüye uydur; buğday altındaki parlaklığı azalt; beyaz koldaki noktalı gölgeyi kontrollü örnek farkıyla incele. Her görüntüde görece düşük sayıda kontrastlı odak noktası. Gece sıcak pencereler, soğuk çevre; düşük kalite de aynı kompozisyonu taşır.

**Vadi Postası:** Bir seans bittiğinde sahnedeki gerçek olaydan, o anki nehrin/ışığın üç renginden özgün ebru esintili statik kart oluştur. Olay günlüğü yoksa sade tarih ve tamamlanan süre; hayalî olayı gerçekleşmiş gibi yazma. Kartlar kalır; günlük seri, kaçırma korkusu ve ayrı para yok. Azaltılmış hareket modu her zaman statik.

## 7. Referans rotası E — WebGL performansı, tablet ve çevrimdışı

| Birincil kaynak | Uygulama |
|---|---|
| [MDN WebGL best practices](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices) | Ölçüm, batch, GPU maliyeti, senkron beklemelerden kaçınma. |
| [Three.js InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html) / [çok nesne optimizasyonu](https://threejs.org/manual/pages/optimize-lots-of-objects.html) | Zaten bulunan instancing kullanımını incele; 269 ağacı koruyup tür/malzeme/bölge düzeyinde maliyeti düşür. |
| [MDN drawElementsInstanced](https://developer.mozilla.org/en-US/docs/Web/API/WebGL2RenderingContext/drawElementsInstanced) | Ortak geometri/instance çizim mantığı. |
| [Khronos GPU timer query](https://registry.khronos.org/webgl/extensions/EXT_disjoint_timer_query_webgl2/) | Destekleniyorsa asenkron GPU geçiş ölçümü; yoksa CPU + frame interval verilerini ayrı raporla. |
| [Unity planar reflection örüntüsü](https://docs.unity3d.com/Packages/com.unity.render-pipelines.high-definition@17.0/manual/Planar-Reflection-Probe.html) | Yansıma seyrek/isteğe bağlı güncellenebilir; Unity'ye geçiş önerisi değil. |
| [Three.js responsive render](https://threejs.org/manual/pages/responsive.html) | CSS ekran ve render buffer çözünürlüklerini ayır. |
| [Three.js on-demand render](https://threejs.org/manual/pages/rendering-on-demand.html) | Durağan görünümde yalnız değişiklikte çiz. |
| [Chrome gerçek Android uzaktan ölçüm](https://developer.chrome.com/docs/devtools/remote-debugging/) | Gerçek cihazla test; görüntü aktarımını kapatarak performans ölç. |
| [W3C Pointer Events](https://www.w3.org/TR/pointerevents3/) | Pointer capture, cancellation, çoklu dokunma ve sıfır takılma. |
| [Playwright offline](https://playwright.dev/docs/api/class-browsercontext#browser-context-set-offline) | Dağıtımın ağ olmadan çalışmasını otomatik test et. |

**Kritik optimizasyon:** `renderer.js` şu anda yansıma isteniyorsa her render'da `_reflect()` çağırıyor. Nehir görünmüyorsa yansıma kapat; sabit kamerada tablet profili için en fazla 10 Hz yansıma yenilemesi dene. Su dalgası normal hızda; kamera değiştiğinde veya çevre/ışık dramatik değiştiğinde önbelleği geçersiz kıl. A/B testinde belirgin kayma veya p95 kötüleşmesi varsa geri al. Gölge zaten `shEvery` destekliyor; kullan. Düşük kalite: pr ~0,75–1, MSAA azalt, AO/DoF kapalı, yansıma küçült/kapalı. Dengeli: azaltılmış AO/çözünürlük, DoF kapalı. Sinematik: mevcut görünüm. Kesin değerleri cihaz ölçümü belirler. DOM arayüzü her kalitede net kalır.

**Söğüt Gölgesi:** Kullanıcı odaktayken isterse sahne tek karelik kartpostala geçer, ses isteğe bağlıdır, oyun saati gerçek aktif süreyle devam eder. Düşük pil tüketimi/az hareket; arayüzde tek düğmeyle canlı görünüme dön.

## 8. Referans rotası F — Arayüz, kayıt, erişilebilirlik ve ses

- [MDN Page Visibility API](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API) / [visibilitychange](https://developer.mozilla.org/en-US/docs/Web/API/Document/visibilitychange_event): sekme gizlenince duraklat ve kaydet; background interval çağrıları doğru süre kanıtı değil.
- [MDN performance.now](https://developer.mozilla.org/en-US/docs/Web/API/Performance/now): aktif zaman farkını ölç. Uyku/yeniden başlatma ve görünürlük olayları ayrı test edilmeli.
- [MDN localStorage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage): file: URL davranışı garanti değil. JSON içe/dışa aktarımı, hata/bozuk kayıt durumunda bilgilendirme; eski veriyi silme.
- [W3C ARIA timer](https://www.w3.org/TR/wai-aria-1.2/#timer): saniye saniye ekran okuyucu anonsu yapma; ayrı durum alanı yalnız başlatma/duraklama/bitiş.
- [WCAG hedef boyutu](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html): hedef 44×44 CSS px; ilgili WCAG AA minimum kriteri 24 CSS px ve istisnalara sahip.
- [WCAG sürükleme alternatifleri](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html): kamera için ±/sol/sağ, yerleştirme için dokunma ve döndürme düğmesi.
- [MDN Web Audio best practices](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices): yalnız kullanıcı ses açtığında başlat; sessiz modda metinsel durum bilgisi var.
- [Playwright Clock](https://playwright.dev/docs/clock) ve [Emulation](https://playwright.dev/docs/emulation): zamanlı senaryolar ve dokunmatik emülasyon; gerçek telefon cihaz testinin yerine geçmez.

**Tasarım:** Rakkas başlıklarda, Nunito fiyat/kalan süre/işlevsel metinde; Türkçe karakterler, yerel gömülen ve lisanslı fontlar, gerektiğinde sistem yazı tipi. Tam ekran canvas üzerinde gerçek HTML kontrolleri. Mağaza, günlük, gökyüzü ve ayarlar bir dokunuş; panel kapanınca klavye odağı açan düğmeye döner. Aksesuarları seçince ad/durum gösterebilirsin; hiçbir zorunlu okuma odak sürerken çıkmaz.

**Ses:** Nehir, rüzgâr, kuş, odun ve çay fincanı için özgün veya lisansı açık ses efektleri. Başka oyunun müziğini/efektini indirme ya da taklit etme; kaynak ve lisansları kaydet. Müzik şart değil. Ses seviyesi ve her katman gönüllü, varsayılan sessiz veya kullanıcı tercihi. Saz animasyonu müzik üretmeyi gerektirmez.

## 9. Öncelik sırası ve ilk test sahnesi

| Öncelik | Çıkış koşulu |
|---|---|
| P0 | İndirilebilir bağımsız oyun derlemesi; eski önizleme ve stüdyo parametreleri korunur. |
| P1 | Zaman, emek, kayıt, eski kayıt aktarımı, demo ayrımı, erişilebilir odak UI gerçekten çalışır. |
| P2 | Tek evin bütün döngüsü: hayalet → onay → iş → taşıma/çekiç → tamamlanma → yükle → söküm. |
| P3 | A*, köprünün açılması, iş/mola durumları, gerçek patika aşınması ve İkinci Bardak. |
| P4 | Üç kalite modu; gece, kış/sonbahar, yağmur ve gerçek tablet doğrulaması. |
| P5 | Vadi Postası, Söğüt Ayracı, özgün sesler, daha fazla yapı ve yaşam. |

**Kabul testleri özet:**
- 59 sn aktif + 120 sn gizli = 0 emek; 1 sn daha = 1. Yenilemede ikinci ödeme yok. Ayrı kayıt anahtarları; demo 400 emek gerçek süreye yazılmaz.
- Eski konum (2,-4) → (3,-6); ikinci yüklemede tekrar ölçeklenmez. Bozuk kayıt kaybedilmez, kullanıcıya geri kazanım sunulur.
- 60 emeklik ev: onayda 60 azalır, çift onayda tekrar azalmaz; iptal 0, söküm bir kez +30. Yetersiz emek, su/çarpışma ve sınır yerleştirmesi reddedilir. Kaydet/yüklede hayalet iki binaya dönüşmez.
- İki karşı uçtan 10'ar kişi tek dar köprüden geçer; sınırsız bekleme ve çakışma yok. Tek tabureye yalnız bir kişi. Kapatılan rotaya tekrar yol verilmez; eski iz söner, su/duvara iz yazılmaz.
- 25 dakikalık odak boyunca zorunlu tıklama, modal, ödül sesi ve oyun içi zaman baskısı sıfır. Oyun dışındaki bir hafta, kazanılmış emek veya binayı azaltmaz.
- Aynı sabit kamera ile öğlen/gece, sonbahar/kış, açık/yağmurlu/sisli, köprü/iskele, kuyu, beyaz kollardaki gölge testleri. 360 px genişlik ve gri tonlamada ana odaklar okunur.
- Gerçek Android tablette aynı rota: üç × 60 sn, 10 sn ısınma; başlangıç hedefi p95 kare aralığı ≤35 ms, p99 ≤67 ms. Gerçek cihaz yoksa “ölçülmedi” de, performans başarısı iddia etme.
- Temiz profil ve uçak modu: dış ağ isteği olmadan oyun açılmalı; JSON içe/dışa aktarımı sonrası süre, binalar, ayarlar eşleşmeli.
- Dokunma: 10× iki parmaktan teke geçiş, 10× menüye dokun, hareket ortasında ekran döndürme, uygulama değişimi; yanlış yerleştirme/kitlenen kamera yok.
- Var olmayan bir binanın tamamlanması kartpostala yazılmaz; gerçek olaylar tekrarlanabilir seed ve kayıtla desteklenir.

**Yaratıcı referansların kullanım sınırı:** Kaynaklardaki oyun görseli, model, doku, müzik ve marka yalnızca tasarım prensibi referansıdır; yeniden üretme veya kopyalama izni sayılmaz. Özgün varlıkları ve lisans belgelerini koru. Açık lisanslı bir kaynak kullanılacaksa her varlığın lisansı ayrıca doğrulansın. Araştırma ve öneriler doğrulanmış web kaynaklarına dayanır; bu projede uygulanıp ölçülmüş sonuçlar değildir.