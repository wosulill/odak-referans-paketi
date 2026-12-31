# Odak · Söğüt Vadisi — yeni sürüm (yarım)

**Durum: dünya, yapılar ve köylü modelleri hazır; oyun mantığı henüz yok.** Orijinal depo değiştirilmedi.

## Derleme
`npm install` → `node build.mjs` → `dist/index.html` (tek dosya, çevrimdışı). `--watch` sürekli derler.
- Parametresiz açılış: gezilebilir önizleme (`src/onizleme.js`).
- `?studio&list=0,1,1u,3&h=15&d=14` yapılar (`u` = konak), `?people=chop:.2,saz:.7&who=0,2` hareketler. Diğerleri: `h` saat, `s` mevsim 0-3, `rain`, `snow`, `fog`, `az`, `el`, `x`, `z`, `notrees`, `n` kare sayısı.

## Hazır olanlar
- `core/`: gölge, su yansıması, HDR, ortam kapanması, parıltı, alan derinliği; parça parça geometri kurucusu (`geo.js`, inşaat için `uBuild` 0..1).
- `world/`: arazi, nehir, gökyüzü/saat/mevsim/hava, orijinal 269 ağaç (aynı sıra), çim, çiçek, Dilek Söğüdü (seans = kurdele, saat = fener), ateş, parçacıklar, patika aşınması, gece ışık haritası.
- `build/`: 13 yapı + konak; ilk 5 yapının sırası ve fiyatı orijinalle aynı.
- `life/`: 20 kişilik kadro (`people.js`), hesaplanan iskelet ve yaklaşık 45 hareket (`poses.js`), eşyalar (`props.js`).

## Yapılmayanlar, önerilen sırayla
1. Yol bulma ve köylü davranışı: 0,5 birimlik ızgarada A*, aşınmış yolu tercih; odakta iş, molada semaver ve sohbet; ev, isim, düşünce.
2. İnşaat: istiften malzeme taşıma, çekiç, `setProg`, iskele, kutlama; ağaç kesme; taşı/kaldır/döndür. Geniş yapıların altında araziyi düzle (`heightAt` içine düzlük listesi).
3. Oyun durumu: 1 dakika odak = 1 emek; sekme gizlenince duraklat ve kaydet; kaldırınca `floor(fiyat/2)` iade; `#deneme` köyü 400 emek. Yeni kayıt anahtarı (ör. `odakVadi1`); eski `odakCamp1false` / `odakCamp1true` kaydını konumları 1,5 ile çarparak içe aktar.
4. Arayüz (Rakkas + Nunito): sayaç, dükkân, gökyüzü paneli, defter, ayarlar; dokunmatik kamera.
5. Hayvanlar, ses ve müzik, kalite kademeleri, gerçek tablet testi.

## Bilinen kusurlar
- Köprü ve iskele hiç görüntülenmedi; kış, sonbahar ve yağmur görünümleri de denenmedi.
- Kuyunun çıkrığı köylü boyuna göre yüksek; buğdayın altını fazla parlak.
- Çok yakında beyaz kollarda noktalı gölge var (gölge örnek noktasını güneşe doğru kaydırmak gerek).
- Hız yalnız yazılımsal görüntüleyicide görüldü; gerçek ekran kartında ölçülmedi.
