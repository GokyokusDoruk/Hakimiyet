# Hâkimiyet — Geliştirme Görevleri

Kurallar için `docs/TASARIM.md`, ekran fikri için `taslak/ekran-taslagi.html`.

**Teknik yol:** TypeScript + Vite · harita SVG · oyun kuralları arayüzden ayrı, saf TypeScript modüllerinde ve Vitest ile test edilir · ordu modelleri için Three.js · mobil paket Capacitor.

**Çalışma şekli:** Her görev kendi dalında yapılır, testleri geçince birleştirilir. Her görevin sonunda oyun tarayıcıda açılıp denenebilir olmalı.

Durum: `[ ]` bekliyor · `[~]` sürüyor · `[x]` bitti

---

## Faz 0 — Kurulum ve veri

- [x] **G1. Proje iskeleti**
  Vite + TypeScript + Vitest, klasör yapısı (`src/oyun` kurallar, `src/arayuz` ekranlar, `src/veri` sabitler), README.
  Bitti sayılır: `npm run dev` boş oyun ekranını açar, `npm test` geçer.
- [x] **G2. Harita aracı v2**
  Tasarımdaki eyalet bölümleri (Polonya 2, Fransa 3, Rusya batısı 2'şer…), eyalet başına en fazla 3 kaynak, uranyum, Türkçe eyalet isimleri için elle düzeltme dosyası, harita verisi JSON olarak.
  Bitti sayılır: araç tek komutla `src/veri/harita.json` üretir; eyalet sayısı ve komşuluklar test edilir.
  Sonuç: 372 eyalet (225 ülke kaydı, minik ada ülkeleri dahil), bölge isimleri büyük ülkelerde gerçek isim, diğerlerinde yöne göre. Oynanabilir 100 ülke G3'te seçilecek.
- [x] **G3. Oyun verileri**
  100 oynanabilir ülke listesi, ülke özellikleri, kültür grupları, başlangıç stokları ve binaları, bina/teknoloji/kaynak tabloları tek yerde.
  Bitti sayılır: veri doğrulama testi (her ülkenin başkenti, kültürü, en az bir eyaleti var).
  Sonuç: `src/veri/ulkeler.ts` (100 ülke, 2000 nüfusu, başkent, özellik), `kultur.ts`, `tablolar.ts`, `baslangic.ts` (başkent eyaleti, eyalet nüfusları, stok, bina, ordu). Başlangıç: her eyalette Tarım 1, Hayvancılık 1, Karakol 1; ordu nüfusun binde 4'ü.

## Faz 1 — Çekirdek oyun (tek oyunculu, botsuz)

- [x] **G4. Oyun durumu ve tur motoru**
  Durum modeli, tur aşamaları (tasarımdaki sıra), tam sayı yuvarlama, tekrarlanabilir rastgele sayı.
  Sonuç: `src/oyun/durum.ts` (JSON'a çevrilebilir durum, `yeniOyun`), `tur.ts` (10 aşama, giren durumu değiştirmeyen `turuBitir`), `rastgele.ts` (durumu kayıtta saklanan üreteç). Aşamaların içi ilgili görevlerde dolacak; şimdilik sadece tarih, başkent kaybı ve süre/fetih kontrolü çalışıyor.
- [x] **G5. Harita görünümü**
  SVG harita, kaydırma, yakınlaştırma, iki parmak, kendi ülkene yakınlaşarak açılış, harita modları, deniz geçişleri.
  Sonuç: `src/arayuz/harita.ts` (dokunma ve fare), `gorunum.ts` (kaydırma/yakınlaştırma hesapları), `modlar.ts` (Siyasi, Kaynak, Nüfus, Kültür, Bağlılık, Enerji ve açıklamaları). Ülke şimdilik adres satırından seçiliyor: `?ulke=Japan`. İki parmakla yakınlaştırma gerçek telefonda G26'da denenecek.
  Düzeltme: Rusya ve Kanada isimli merkez noktalarına göre yeniden bölündü (Rusya 21, Kanada 13 eyalet; Moskova/Smolensk, Krasnoyarsk/Evenkiya, Alberta/Saskatchewan, Kuzeybatı Toprakları/Mackenzie ayrı). Yunanistan ve Grönland 2 eyalet. Komşu ülkeler farklı renkte (graf boyama), ülke sınırları kalın çizgiyle. Toplam 385 eyalet.
  Düzeltme 2: Fransa, İspanya ve Portekiz de isimli noktalara göre bölünüyor (eskiden Fransız Guyanası, Réunion, Kanarya ve Azorlar ayrı eyalet sayılıp anakara tek kalıyordu). Fransa: Paris, Güney Fransa; İspanya: Madrid, Endülüs; Portekiz: Porto, Lizbon. Toplam 384 eyalet.
- [x] **G6. Ekran kabuğu**
  Üst çubuk (altın, nüfus, ordu, enerji ve dokununca açılanlar), 5 sekme, alttan açılan panel, tur raporu penceresi.
  Sonuç: `src/arayuz/kabuk.ts` (üst çubuk, Harita/Ülke/Teknoloji/Ticaret/İstihbarat sekmeleri, eyalet ve ordu paneli, pencere), `ozet.ts` (ekrandaki sayılar). Turu Bitir tur motorunu çalıştırıp raporu gösteriyor; oyun bitince düğme kapanıyor. Nüfus ve Enerji düğmeleri harita modunu açıp kapatıyor. Teknoloji, Ticaret ve İstihbarat sayfaları kendi görevlerinde dolacak; altın gelir/gider dökümü G7'de.
- [x] **G7. Ekonomi**
  Vergi (eyalet başına 5 seviye), bakımlar, altın açığında kaynakların yok olması.
  Sonuç: `src/oyun/ekonomi.ts` (vergi, bina/karakol/ordu bakımı, altın açığı, gelir-gider dökümü), tur motorunun "Üretim ve tüketim" aşamasında çalışıyor. Üst çubukta altının tur başı değişimi, Altın penceresinde döküm ve bütün eyaletlere vergi, eyalet panelinde vergi seçimi. Kurallar TASARIM v0.8'de.
- [x] **G8. Kaynaklar, binalar, üretim sırası**
  Madensiz 1 üretim, madenler, kuyular, fabrikalar/atölyeler, eyalet başına tek inşaat ve sıra.
  Sonuç: `src/oyun/uretim.ts` (doğal üretim, işleme, gelecek tur tahmini), `insaat.ts` (seçenekler, ekleme, iptal ve iade, tur ilerlemesi). Eyalet panelinde üretim sırası ve bina listesi, Ülke sayfasında stok ve tur başı üretim. Kurallar TASARIM v0.8'de.
- [x] **G9. Gıda ve nüfus**
  Tarım ve hayvancılık, tüketim, kıtlıkta nüfus azalması, hastane.
  Sonuç: `src/oyun/gida.ts` (gıda üretimi ve tüketimi, nüfus artışı, kıtlık, başlangıç çiftlikleri, nüfus tahmini). Eyalet panelinde gıda, Ülke sayfasında gıda dengesi ve tur başı nüfus değişimi, tur raporunda gıda ve nüfus satırları. Kurallar TASARIM v0.8'de.
- [x] **G10. Enerji**
  Eyalet eyalet enerji, rüzgar, baraj, doğalgaz rafinerisi, nükleer santral, petrol dağılımı.
  Sonuç: `src/oyun/enerji.ts` (ihtiyaç, kaynaklar, öncelikli dağıtım, yakıt yakma, başlangıç enerjisi, enerji aç/kes, petrol payı). Üst çubukta karşılanan/ihtiyaç, eyalet panelinde Enerjiyi kes / Enerji sağla, Ülke sayfasında enerji kartı ve petrol payı, enerji haritasında kesilen eyaletler ayrı renkte. Kurallar TASARIM v0.8'de.
- [x] **G11. Ordu**
  Askere alma (nüfus + demir), başkentte toplanma, bölme (en az 10B), yürütme, petrol cezası.
  Sonuç: `src/oyun/ordu.ts` (askere alma ve tahmini, demir, başkentte toplanma, rota, yürüyüş, bölme, birleştirme, durdurma, petrol oranı ve güç çarpanı). Haritada ordu işaretleri (ekranda sabit boy, uzaktayken yabancılar gizli) ve rota çizgisi; ordu paneli (Yürüt, Durdur, Böl, Birleştir), eyalet panelinde askere alma seçimi, Ordularım panelinde askere alma ve petrol özeti. Kurallar TASARIM v0.8'de.
- [x] **G12. Savaş**
  Savaş bahanesi (5 tur) ve sürpriz savaş, çarpışma çözümü, fetih, başkent alınınca stok aktarımı, savaş raporu.
  Sonuç: `src/oyun/savas.ts` (bahane, sürpriz savaş, saldırı ve savunma gücü, çarpışma, fetih, başkent düşünce stok aktarımı ve ülkenin yıkılması). Yabancı eyalete yürüme emrinde savaş penceresi (güç karşılaştırması, bahane, sürpriz savaş), Ülke sayfasında savaşlar ve bahaneler, tur raporunda çarpışma satırları. Kurallar TASARIM v0.8'de.
- [x] **G13. Asimilasyon, mutluluk, isyan**
  Bağlılık, politika, karakol, isyanın yayılması, özerk bölgeler.
  Sonuç: `src/oyun/toplum.ts` (mutluluk hedefi ve kalemleri, bağlılık artışı, Hoşgörü/Baskı/İskân, isyan riski, isyan ve özerklik), özerk eyalette milis savunması (`savas.ts`). Eyalet panelinde bağlılık/mutluluk/isyan riski çubukları ve mutluluğun nedenleri, politika seçimi; Ülke sayfasında ortalama mutluluk ve isyan uyarıları; haritada İsyan riski modu. Kurallar TASARIM v0.8'de. Propaganda ve kültür pasifleri sonraya kaldı.
- [x] **G14. Yönetim şekli**
  Nötr / Demokrasi / Otoriter, 10 tur kilit.
  Sonuç: `src/oyun/yonetim.ts` (değiştirme, 10 tur kilit, etkilerin yazısı). Etkiler v0.5 tablosundan: vergi ×0,7/×1/×1,3, askere alma ×0,2/×1/×2, mutluluk +15/0/-15; Demokrasi +2 araştırma yuvası (kullanıcı kararı). Ülke sayfasında yönetim kartı ve onay penceresi.
- [x] **G15. Teknoloji**
  Dallar ve alt dallar, araştırma yuvaları, sıra, nadir element şartı.
  Sonuç: `src/oyun/teknoloji.ts` (yuvalar, hız, sıra, öne alma, çıkarma, nadir element, tur ilerlemesi), etkiler ilgili kurallara bağlandı (ekonomi, üretim, gıda, ordu, inşaat, toplum). Teknoloji sekmesi: araştırma sırası ve ilerleme, dallar ve alt dallar, seviye kutucukları. Demokrasi +2 yuva (kullanıcı kararı).
- [x] **G16. Nadir element işleme ve askerî atılımlar**
  İşleme tesisi, Drone / Tank / Verimli Motor seçimi.
  Sonuç: Nadir Element İşleme Tesisi kurulabilir (her eyalete; seviye başına 1 nadir element → 1 işlenmiş). `src/oyun/atilim.ts`: 10 işlenmiş nadir element ile atılım, her biri bir kez; Drone saldırı ×1,5, Tank savunma ×1,5, Verimli Motor yürüyüş petrolü -%50. Teknoloji sekmesinde atılım kartı.
- [x] **G17. Uranyum ve atom bombası**
  Nükleer santral, bomba tesisi, bombayı herhangi bir eyalete atma (hedef + komşuları: nüfus, bina, ordu sıfırlanır).
  Sonuç: `src/oyun/atom.ts` (bomba yapma, atma, bedel). Tesis Uranyum 5. seviye ister; nükleer santral G10'da. Ülke sayfasında atom kartı, haritada hedef seçimi ve etkilenen eyaletleri gösteren onay penceresi. Kullanıcı kararı: atan bütün eyaletlerinde mutluluk -20, eyaletler sahibinde kalır.
- [x] **G18. Ticaret**
  Dinamik komşular, talep/arz listeleri, sabit oranlı teklif, tek seferlik ve düzenli anlaşmalar.
  Sonuç: `src/oyun/ticaret.ts` (komşular, talep/arz, oran, kabul kontrolü, tek seferlik ve düzenli anlaşma, savaşta bitme, tur teslimatı). Ticaret sekmesi (komşular, teklif, anlaşmalar), yabancı eyalet panelinde "Ticaret teklif et", altınlı anlaşmalar dökümde. Kurallar TASARIM v0.8'de. Fazla enerji satışı sonraya kaldı.
- [x] **G19. İstihbarat**
  Görünürlük seviyeleri, ajan yuvaları, üç görev tipi, yakalanan operasyonlar.
  Sonuç: `src/oyun/istihbarat.ts` (görünürlük, ordu yazısı, yuvalar, CounterSpy / Karışıklık / Teknoloji çal, yakalanma, kayıt). İstihbarat sekmesi; haritada, eyalet panelinde, ordu panelinde ve savaş penceresinde yabancı bilgiler görünürlüğe göre. Kurallar TASARIM v0.8'de.

## Faz 2 — Rakipler ve oyun döngüsü

- [x] **G20. Bot yapay zekâsı**
  6 bot tipi, en fazla 10 bot, pasif ülkeler, dünya gerginliği, lidere tepki.
  Sonuç: `src/oyun/bot.ts` (bot seçimi ve tipleri, gerginlik, lider, tutum, her tur ekonomi/araştırma/ticaret/casusluk/savaş/ordu kararları). Tur başında "Bot emirleri" aşaması. Ülke sayfasında Dünya kartı (gerginlik, lider, rakipler, tutum), yabancı eyalet panelinde bot tipi ve tutumu. 150 turluk simülasyonda tur başına ~14 ms. Kurallar TASARIM v0.8'de.
- [x] **G21. Oyunun sonu**
  Kazanma ve kaybetme koşulları, 150 tur sınırı, Hâkimiyet Puanı, oyun süresi seçenekleri.
  Sonuç: `src/oyun/sonuc.ts` (Hâkimiyet Puanı, sıralama, zafer durumu, kazanma/kaybetme/süre, yaklaşanın ilanı). Ülke sayfasında puan sıralaması, bitiş penceresinde sonuç, ilk 5 ve "Yeni oyun". Süre şimdilik `?sure=Hızlı`.
- [x] **G22. Kayıt ve yükleme**
  Her tur otomatik kayıt, kaldığın yerden devam.
  Sonuç: `src/oyun/kayit.ts` (soyut depo, kaydet, yükle, sürüm ve bozukluk kontrolü, özet, sil). Her tur sonunda ve sayfa kapanırken/arka plana geçerken otomatik kayıt (tarayıcıda localStorage, ~200 KB). Açılışta kayıt varsa kaldığın yerden devam; yeni oyun `?ulke=…` ya da `?yeni=1` ile (G23'te menüden). Yüklenen oyun rastgele üreteç dahil aynen devam eder.
- [x] **G23. Ana menü**
  Yeni oyun, ülke seçimi (100 ülke), süre seçimi, devam et.
  Sonuç: `src/arayuz/menu.ts`. Açılışta menü: kayıt varsa "Devam et" (ülke, tarih, süre), "Yeni oyun": aranabilir 100 ülke listesi, seçilen ülkenin harita önizlemesi, özelliği ve kültür pasifi, süre (Hızlı/Normal/Uzun ve kazanma şartları), rakip sayısı (Yok/3/6/10). Oyunda Ülke sayfasından ve oyun sonundan ana menüye dönülür. Geliştirici kısa yolu: `?ulke=Japan&sure=Hızlı`.
- [x] **G24. 3D ordu modeli**
  Lisanssız (CC0) bir asker modeli, haritada eyaletten eyalete yürüme animasyonu.
  Sonuç: `public/modeller/asker.glb` (Quaternius "Character Soldier", CC0, 1,3 MB; `LISANS.txt`), Three.js 0.187 (MIT). `src/arayuz/ordu3d.ts`: SVG haritanın üstünde şeffaf WebGL katmanı, haritayla aynı ortografik görünüm. Yürüyen her ordunun üstünde koşan asker (Run_Gun animasyonu), gideceği yöne döner; tur bitince eski yerinden yeni yerine yürür, varınca kaybolur. En fazla 24 asker, ekranda sabit boy. Three.js ayrı parça olarak sonradan yüklenir (gzip ~190 KB); WebGL yoksa 2D işaretler yeter.
- [x] **G25. Denge simülasyonu**
  Botların kendi aralarında 150 tur oynadığı otomatik test; oyun süresi, ekonomi ve savaş dengesinin ölçülmesi.
  Sonuç: `src/oyun/denge.ts` (oyuncu ülkesi de bot oynar; her 30 turda ölçüm), `npm run denge` 4 oyun oynatıp `docs/DENGE.md` raporunu yazar; kısa bir Hızlı oyun her testte koşar. Tur başına ~14–19 ms.
  Bulgular ve düzeltmeler:
  - Büyük ülkeler (Çin) ordu bakımından iflas ediyordu (Çin 150. turda tur başına -8.537 altın, 30 milyon asker). Düzeltme: bakımı karşılayamayan bot asker almıyor. Sonra Çin -425/tur, 14,6 milyon asker.
  - Enerji açığı çok sıktı (ülke-tur başına %40). Düzeltme: bot enerjiyi 4 birim pay bırakacak şekilde önceden kuruyor. Açık yarıya indi.
  - Kıtlık hiç yaşanmadı. Savaş: oyun başına 8–12 savaş ilanı, 1–4 küçük ülke yıkılıyor; gerginlik 60. turda %50, 90. turda %100.
  - Fethedilen eyaletler 20 turda ~%50 bağlılığa ulaşıyor (hedefle uyumlu, testli).
  - **Kazanma:** en büyük ülke bile dünyanın ~%4'üne ulaşıyor; %30/%50 eyalet şartı bu haliyle pratikte hiç sağlanmıyor, oyun hep puanla bitiyor.
  - **Hâkimiyet Puanı:** 4 oyunun 3'ünü başlangıçta büyük olan ülke (Çin, ABD) kazandı. Puanın başlangıca göre büyümeyi ölçmesi önerilir (karar bekliyor).
  - Altının harcanacak yeri az: büyük botlar 100 binlerce altın biriktiriyor.
  - **Kullanıcı kararı sonrası:** eyalet şartı her sürede %30; puan büyümeyi ölçüyor. Yeni simülasyonda kazananlar Hindistan, Bulgaristan, ABD ve Brezilya (bot olarak oynayan oyuncu ülkesi, 6 → 22 eyalet) oldu; büyük ülke tekeli kalktı.

## Faz 3 — Mobil

- [ ] **G26. Android paketi** (Capacitor)
- [ ] **G27. iOS paketi** (Mac ya da bulut derleme)
- [ ] **G28. Performans, simgeler, mağaza hazırlığı**

---

## Karar bekleyenler

- Savaşta kazanan ordunun kaybı: şimdilik tasarımdaki öneri uygulandı (kaybedenin gücünün yarısı). Değiştirilebilir.
- Altının harcanacak yeri az (propaganda, satın alınabilir şeyler yok).
- Barış yapma: yok; savaşlar biri yıkılana kadar sürüyor (diplomasiyle birlikte düşünülmeli).
- Ekonomi dengesi (G25): başlangıçta Katar, Moğolistan ve Kıbrıs tur başına 1–2 altın açık veriyor; Çin +7.524, Hindistan +6.282 kazanıyor. Vergi nüfusla doğru orantılı olduğu için büyük ülkeler çok hızlı zenginleşiyor.
- İsrail oynanabilir listede yok: tasarımdaki kültür gruplarından hiçbirine uymuyor. Haritada şimdilik Arap kültüründe ve pasif.
- Küçük ada ülkelerinin kültürü haritada varsayılan olarak Batı-Orta Afrika; pasif oldukları için şimdilik sorun değil.
