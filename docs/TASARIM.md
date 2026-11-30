# Hâkimiyet — Oyun Tasarım Belgesi (Taslak v0.8)

## v0.8 değişiklikleri

### Ekonomi (G7)
- **Eyalet vergisi** = nüfus (milyon) × kişi başı vergi × yönetim çarpanı × ülke özelliği × bağlılık (%). Eyaletin verimi bağlılıkla orantılıdır.
- **Bina bakımı:** seviye başına 2 altın (karakol dahil; dökümde ayrı gösterilir).
- **Ordu bakımı:** her bin asker için tur başına 1 altın (taslak).
- **Altın açığı:** açık, stokta toplam değeri en yüksek kaynaktan başlanarak kapatılır; açığı kapatacak kadar birim yok olur. Kaynak kalmazsa kalan açık silinir, altın 0'da kalır.
- Vergi her eyalette ayrı ayarlanır; Altın penceresinden bütün eyaletlere birden de uygulanabilir. Vergi seviyesinin mutluluk etkisi G13'te (mutluluk) devreye girecek.

### Üretim ve inşaat (G8)
- **Doğal kaynak üretimi** (eyalette bulunan her kaynak için) = (1 + maden üretimi) × ülke özelliği × bağlılık. Maden üretimi seviyeye göre 2 · 4 · 7 · 11 · 16. Değerli maden özelliği Platin, Zümrüt ve Elmas'a uygulanır.
- **Fabrika ve atölyeler** seviye başına 1 hammadde → 1 ürün. Hammadde ülke stoğundan harcanır, yettiği kadar işlenir. Enerjisiz eyalette 2 turda bir çalışır.
- **Üretim sırası:** Bina sıraya eklenirken inşaat malzemesi ödenir (seviye × 10; Bina maliyeti özelliği uygulanır). Aynı anda tek iş ilerler. Sıradan çıkarılan iş tam iade edilir; aynı binanın daha yüksek seviyeleri de sıradan çıkar.
- Polis karakolu da sıraya girer (v0.5), ana metindeki "anında kurulur" kuralı geçersiz.
- Tur sırasında önce üretim, sonra bakımlar hesaplanır.
- Nadir Element İşleme Tesisi (G16) ve Atom Bombası Tesisi (G17) henüz kurulamaz. Enerji binaları, hastane, eğitim binası ve kale kurulabilir; etkileri kendi görevlerinde (G9, G10, G12, G15) çalışmaya başlayacak.

### Gıda ve nüfus (G9)
- **Gıda üretimi** (eyalet) = (Tarım + Hayvancılık tablodan) × ülke özelliği × bağlılık. **Tüketim** ülke nüfusundan: 10 milyon kişi başına 1.
- **Nüfus artışı:** gıda yeterse her eyalet tur başına binde 1 büyür (yılda yaklaşık %1,2). Hastane +%5, ülke özelliği (Nüfus artışı) uygulanır. Küsurat olasılıkla yuvarlanır, küçük eyaletler de büyür.
- **Kıtlık:** gıda stoğu biterse stok 0'da kalır, nüfus tur başına %1 azalır (açık kısmi ise orantılı).
- **Başlangıç:** kalabalık ülkeler kıtlıkla başlamasın diye çiftlikler üretim tüketimin 1,2 katına ulaşana kadar yükseltilir (örneğin Hindistan, Çin). Diğer ülkelerde Tarım 1, Hayvancılık 1.
- Hastanenin mutluluk etkisi G13'te devreye girecek.

### Enerji (G10)
- **İhtiyaç** (eyalet) = temel (10 milyon kişi başına 1, en az 1) + binalar (seviye başına: maden 1, fabrika/atölye 2, nadir işleme 3, hastane 2, eğitim 3, kale 1, atom tesisi 5). Tarım, hayvancılık, karakol ve enerji binaları enerji istemez.
- **Üretim** ülke genelinde toplanır: Rüzgar seviye başına 2, Baraj 5 (bedava); Doğalgaz Rafinerisi seviye başına 2 doğalgaz → 8; Nükleer Santral seviye başına 1 uranyum → 30; petrol, Ülke sekmesindeki paya göre (stoğun en fazla %0/25/50/75/100'ü), 1 petrol → 2 enerji.
- Yakıt sadece kullanılan enerji kadar yakılır (önce bedava kaynaklar, sonra doğalgaz, uranyum, petrol). Fazla enerji yok olur (satışı G18'de).
- **Dağıtım:** enerjisi açık eyaletler sırayla beslenir: önce başkent, sonra binaları çok enerji isteyenler. Bir eyalet ya tamamen beslenir ya hiç. Oyuncu eyalet panelinden enerjiyi kesip açabilir.
- Enerjisiz eyalette fabrika ve atölyeler 2 turda bir çalışır. Tur sırasında enerji, üretimden önce dağıtılır.
- **Başlangıç:** her ülke temel ihtiyacını karşılayacak kadar rüzgar türbini (yetmezse baraj) ile başlar; başkent ve kalabalık eyaletler önce.

### Ordu (G11)
- **Askere alma hedefi** (eyalet) = (nüfus + o eyaletten bugüne kadar alınan) × seviye oranı (binde 0/5/10/30/50) × yönetim çarpanı. Başlangıç ordusu (nüfusun binde 4'ü) alınmış sayılır.
- Eyalet her tur hedefle alınan arasındaki farkın onda birini alır (ülke özelliği Ordu artışı uygulanır, küsurat olasılıkla yuvarlanır). Alınanlar nüfustan düşer.
- Her 5 bin yeni asker 1 demir ister; demir yetmezse ülke genelinde demirin yettiği kadar alınır.
- Yeni askerler başkentte duran orduya katılır; orada ordu yoksa toplanır, 10 bini bulunca yeni ordu olur.
- **Bölme:** iki parça da en az 10 bin. **Birleştirme:** aynı eyalette duran kendi orduları.
- **Yürüyüş:** sadece kendi topraklarından geçen en kısa yolla (yabancı topraklar savaşla, G12). Tam petrolde eyalet başına 1 tur.
- **Petrol:** yürüyen ordu her tur, her 50 bin asker için 1 petrol yakar (en az 1). Ordu petrolü enerjiden önce alır; enerji payı kalan stoktan hesaplanır. Petrol oranı (karşılanan / ihtiyaç) güç çarpanını (0,5 + 0,5 × oran) ve hızı belirler: tam 1 tur, yarı 2 tur, hiç 3 tur.
- Duran ordu petrol harcamaz.

### Savaş (G12)
- **Savaş açma:** savaşta olmadığın bir ülkenin eyaletine yürüme emri verince sorulur. **Bahane:** 5 tur sonra ilan edilebilir, bütün eyaletlerde mutluluk -5. **Sürpriz:** hemen, mutluluk -15. Savaş iki taraflıdır. Özerk bölgelere savaş açmadan girilir.
- Ordular girilebilen eyaletlerden (kendi, özerk, savaştığın ülke) geçen en kısa yolla yürür; yoldaki her düşman eyaletinde durup çarpışır ya da eyaleti alır.
- **Çarpışma:** saldıran tek ordu, eyaletteki sahibin bütün ordularına karşı. Saldırı = asker × (1 + Askerî × 0,1) × ülke özelliği × drone × petrol çarpanı; savunma = asker × (1 + Askerî × 0,1) × ülke özelliği × kale (×2, kendi eyaletinde) × tank × petrol çarpanı. Şans: iki güç de ×0,9–1,1. Arazi henüz yok.
- Güçlü olan kazanır, kaybedenin orduları tamamen yok olur. **Kazanan, kaybedenin gücünün yarısı oranında asker kaybeder** (karar bekleyen maddedeki öneri uygulandı; değiştirilebilir).
- **Fetih:** eyalet yeni sahibine geçer, bağlılık %10'dan başlar (eski çekirdek toprağı geri alınırsa %100), üretim sırası silinir.
- **Başkent alınırsa:** o ülkenin bütün stokları fatihe geçer, ülke yıkılır: kalan eyaletleri özerk olur, orduları dağılır, savaşları biter. Oyuncunun başkenti düşerse oyun biter.
- Barış yapma henüz yok (botlarla birlikte G20'de düşünülecek).

### Mutluluk, bağlılık, isyan (G13)
- **Mutluluk hedefi** (eyalet) = 60 + vergi (+10/+5/0/-10/-25) + askere alma (0/0/-2/-5/-10) + yönetim (+15/0/-15) + ülke özelliği + hastane (+10) + savaş (her savaş -3) + kıtlık (-20) + enerji yok (-5) + özerk komşu (her biri -5, en fazla -15) + Baskı (-10). Mutluluk her tur hedefe en fazla 3 puan yaklaşır. Savaş açmanın anlık bedeli (-5 / -15) de böyle zamanla geri gelir.
- **Bağlılık artışı** (fethedilmiş eyalet, tur başına) = 1 × kültür çarpanı (aynı 2, akraba 1,3, farklı 1) × ülke özelliği × politika + karakol seviye başına 0,3 + çekirdek toprağa komşuysa 0,5. Mutluluk %30'un altındaysa yarıya iner. Bağlılık 100 olunca eyalet çekirdek toprak olur.
- **Politika:** Hoşgörü (×1), Baskı (asimilasyon durur, isyan riski -25, mutluluk -10), İskân (×3; her tur başkentten 50 bin kişi ve 20 altın; yetmezse Hoşgörü'ye döner).
- **İsyan riski** = (50 − mutluluk, 0'dan az değil) + (100 − bağlılık) × 0,3 + özerk komşu başına 10 − karakol seviye başına 8 + politika; ülke özelliği (İsyan riski) uygulanır; %0–100. Başkent isyan etmez.
- Risk %40'ı geçince uyarı; %60'ı geçince eyalet her tur (risk − 50)% ihtimalle isyan edip **özerk** olur. Sahibinin oradaki ordusu komşu kendi eyaletine çekilir.
- Özerk eyalet komşularının mutluluğunu düşürür ve riskini artırır: isyan yayılır, sınır ötesine de sıçrar. Özerk eyalete savaş açmadan girilir; nüfusun binde 3'ü kadar milis savunur. Ele geçirilince bağlılık %0'dan başlar.
- Haritaya İsyan riski modu eklendi. Propaganda ve kültür pasiflerinin çoğu henüz yok.

### Yönetim şekli (G14)
- **Demokrasi +2 araştırma yuvası** (kullanıcı kararı; v0.5'teki +1'in yerine).

### Teknoloji (G15)
- **Yuva:** 1 temel + her Eğitim ve Araştırma Binası +1 + Demokrasi +2. Sıranın başından yuva sayısı kadar araştırma aynı anda ilerler; aynı teknolojinin iki seviyesi aynı anda ilerlemez.
- **Hız:** tur başına 1 × (1 + Eğitim seviyesi × 0,25) × ülke özelliği (Araştırma); başkentte enerji yoksa yarı hız. Seviye süresi dallarda 10, Kaynak alt dallarında 5 tur.
- **Nadir element:** 4. seviye 5, 5. seviye 10; araştırma başlarken harcanır. Yetmezse o iş bekler, yerine sıradaki başlar. Sıradan çıkarılan başlamış iş ilerlemesini kaybeder, nadir element iade edilir.
- **Etkiler:** Askerî saldırı ve savunma +%10, ordu bakımı -%10, kale süresi -%10; Kaynak alt dalı o kaynağın üretimi +%10 (Gıda dahil); Sanayi demir +%10, yürüyüş petrolü -%10, inşaat malzemesi ihtiyacı -%10, fabrika ürünü +%10; Eğitim araştırma hızı +%25; İç Güvenlik karakolun ve asimilasyonun etkisi +%25; Refah: Bilgisayar Sanayi etkisini +%10, Yemek Tabletleri gıdayı +%25, Hastane Ekipmanı hastaneli eyaletlerde mutluluk +2 ve nüfus artışı +%5 artırır. Refahta dünya ortalamasının 2 seviye gerisinde kalan ülkede mutluluk -5 (botlar gelince anlam kazanır). İstihbarat ve Cep Telefonu G19'da.

### Nadir element işleme ve atılımlar (G16)
- İşleme tesisi her eyalete kurulur. Atılım 10 işlenmiş nadir element, her biri bir kez; Verimli Motor yürüyüş petrolünü yarıya indirir.

### Atom bombası (G17, kullanıcı kararı)
- Atom Bombası Tesisi Kaynak dalında Uranyum 5. seviye ister. Tesisi olan ülke 50 uranyumla bomba yapar (anında).
- Bomba herhangi bir eyalete atılır (kendi eyaletin hariç); hedefte ve komşularında nüfus, binalar ve bütün ordular (kendi ordun dahil) yok olur. **Eyaletler sahiplerinde kalır.**
- **Bedeli:** atanın bütün eyaletlerinde mutluluk -20. Etkilenen eyaletlerin sahipleriyle savaşta değilsen savaş başlar. Botların tepkisi G20'de.
- Nüfusu sıfırlanan eyalet kendiliğinden büyümez (nüfus artışı orantılı).

### Ticaret (G18)
- Komşular: eyaletlerine kara ya da deniz geçişiyle komşu eyaleti olan ülkeler (toprakla değişir). Savaştaki ülkeyle ticaret yok.
- Takas edilebilen: bütün kaynaklar ve **altın** (değeri 1). Oran değerlerden okunur (10 Gıda = 3 Petrol, 1 Petrol = 10 Altın); teklif oranın katıyla.
- **Tek seferlik:** kabul edilirse hemen yapılır. **Düzenli:** ilki hemen, sonra her tur "Ticaret teslimatları" aşamasında; savaş, komşuluğun bitmesi ya da iptal ile biter; o tur stok yetmezse yapılmaz.
- Alınan kaynağa ülke özelliği (Ticaret +%) eklenir (ör. Türkiye +%15).
- Pasif ülke kabul eder: verdiği kaynak elinde yedeğin (gıda 30, altın 300, diğerleri 10) üstünde kalıyorsa. **Talep ettikleri:** yedeğin altında olanlar; **verebildikleri:** yedeğin iki katından fazla olanlar.
- Altınlı düzenli anlaşmalar gelir/gider dökümünde görünür. Fazla enerjinin satışı henüz yok.

### İstihbarat (G19)
- **Görünürlük farkı** = senin İstihbarat seviyen − onunki. v0.6 rakip eyalet kartı tablosu uygulandı (10. bölümdeki eski tablo yerine): her zaman kaynak, kültür, durum, yönetim, eyalet sayısı; ≥ -1 yaklaşık ordu (haritada "~250B"); ≥ 0 kesin ordu ve mutluluk; ≥ +1 teknoloji; ≥ +2 ajan faaliyetleri (karışıklığın kimden geldiği); ≥ +3 kaynak stokları. -1'in altında ordu "?" görünür, savaş penceresinde savunma bilinmez.
- **Ajan yuvası** = 1 + İstihbarat seviyesi. Görev 5 tur sürer; Cep Telefonu her seviyede -%25 (en az 1).
- **CounterSpy** (kendi eyaletin): mutluluk +5, bağlılık artışı +0,5/tur, isyan riski -10; oradaki rakip ajanların yakalanma şansı +%30 (Teknoloji çal için ülkede herhangi bir CounterSpy yeter).
- **Karışıklık çıkar** (rakip eyalet): her tur mutluluk -3, isyan riski +15.
- **Teknoloji çal** (rakip ülke): görev sonunda hedefin senden ileride olduğu teknolojilerden rastgele birinde +1 seviye.
- **Yakalanma** (saldırı görevleri, her tur): %10 + (hedefin seviyesi − seninki) × %8 + CounterSpy %30; %3–90 arası. Yakalanan görev biter; olay iki tarafın raporuna ve "Yakalanan operasyonlar" listesine düşer.

### Botlar (G20)
- **Seçim:** en fazla 10 bot: oyuncunun başkentine en yakın 6 oynanabilir ülke + en kalabalık 4. Diğer herkes pasif. 6 tip (Saldırgan / Dengeli / Savunmacı × ticaret seven / istemeyen) karıştırılıp sırayla dağıtılır.
- **Dünya gerginliği** %0–100: ilk 30 tur 0, 90. turda 100; atom bombası kalıcı olarak +20 ekler. Botun her tur savaş açma ihtimali = tip ihtimali (Saldırgan %8, Dengeli %3,5, Savunmacı %0,5) × gerginlik.
- **Savaş açma:** ordusu hedefinkinin belli katından büyükse (Saldırgan 1,3, Dengeli 1,6, Savunmacı 2,5) en zayıf komşuya bahane hazırlar, hazır olunca ilan eder. Botlar birbirleriyle de savaşır.
- **Lidere tepki:** bir ülke dünya eyaletlerinin %25'ini geçerse ona sınırı olan botlar ona bahane hazırlayıp savaş açar; lider varken başka savaş açılmaz.
- **Ordu:** savaşta, saldırı/savunma oranı en iyi olan komşu düşman ya da özerk eyalete yürür (başkentler daha cazip); başkentteki tek ordu yarısını bırakır.
- **Ekonomi:** vergi altına ve isyan riskine göre, askere alma tipe ve savaşa göre; tur başına bir inşaat (gıda, enerji, kale, karakol, madenler, eğitim, hastane sırasıyla); 2 araştırma sırada; gıda yetmezse komşudan altınla gıda alır; başkentte CounterSpy.
- **Oyuncuya tutum** (−100…100): oyuncu ona bahane üretirse −30, savaş açarsa −100 (diğer botlar −5, sürprizse −10), atom bombası atarsa hepsi −50, casusu yakalanırsa −15; süren ticaret her tur +1. Tutumu kötü bot ticaret teklifini reddeder; ticaret istemeyen bot düzenli anlaşma yapmaz; botlar tutumu kötü oyuncuya daha kolay saldırır.
- Barış yapma yok (sonraki sürümlerde diplomasiyle). `yeniOyun` varsayılan olarak botsuz başlar (testler ve simülasyon için); oyun ekranı 10 botla başlatır.

### Oyunun sonu (G21)
- **Kazanma:** dünya eyaletlerinin **%30'u** + ortalama bağlılık şartı (Hızlı ve Normal %50, Uzun %75) birlikte (G25 sonrası kullanıcı kararı; 1.1 tablosundaki %50 geçersiz). Ortalama bağlılık eyaletlerin düz ortalamasıdır. Şartı bir bot sağlarsa o kazanır, oyuncu kaybeder.
- **Kaybetme:** başkentin düşmesi.
- **Süre dolunca** (Hızlı 100, Normal 150, Uzun 250 tur) en yüksek **Hâkimiyet Puanı** kazanır; yarışanlar oyuncu ve botlar.
- **Hâkimiyet Puanı** = (eyalet sayısı ÷ başlangıçtaki eyalet sayısı) × ortalama bağlılık + 10 × toplam teknoloji seviyesi + 10 × refah seviyesi. Büyümeyi ölçer; büyük ülkeler baştan önde başlamaz (G25 sonrası kullanıcı kararı).
- Kazanma şartının %80'ine yaklaşan rakip bir kez herkese ilan edilir. Son 20 turda puan sıralaması öne çıkar (Ülke sayfasında sıralama her zaman var).
- Oyun süresi ve rakip sayısı (Yok/3/6/10) ana menüden seçilir (G23).


> Bölümler en yeniden eskiye sıralı: **v0.7 → v0.6 → v0.5 → v0.4 → ana metin.** Çelişki olursa en yeni bölüm geçerlidir. Görev listesi: `docs/GOREVLER.md`.

## v0.7 değişiklikleri

### Gıda
- **Tüketim: her 10 milyon kişi tur başına 1 gıda** (önceden 1 milyon başına 1). Eski oranla Çin tur başına 1.263 gıda isterdi; bir eyalet en fazla 152 üretebiliyor. Yeni oranla Çin 126, Türkiye 6 gıda tüketir.

### Ülkeler
- Oynanabilir 100 ülke `src/veri/ulkeler.ts` içinde. İsrail listede yok (kültür gruplarına uymuyor), Tayvan ve Kıbrıs var.

## v0.6 değişiklikleri

### Ülkeler
- **Bot olmayan ülkeler pasiftir:** sadece kendini savunur, ticarete açıktır, savaş açmaz.

### Kaynaklar
- **Kömür çıkarıldı, yerine Uranyum geldi.**
- Kaynaklar **madensiz de üretilir:** eyalette bulunan her kaynak, bina olmadan tur başına 1 adet verir. Maden bu miktarı artırır (1 + maden üretimi).
- Haritada eyalet başına kaynak sayısı artırıldı (en fazla 3), uranyum dağıtıldı.
- Başlangıç değerleri: Uranyum 40 altın.

### Enerji binaları

| Bina | Seviye | Seviye başına | Gereken | Üretim (taslak) |
|---|---|---|---|---|
| Rüzgar Türbini | 5 | 5 tur | Hiçbir şey | Seviye başına 2 enerji (az) |
| Baraj | 5 | 7 tur | Hiçbir şey | Seviye başına 5 enerji (orta) |
| Doğalgaz Rafinerisi | 5 | 5 tur | Doğalgaz (her eyalete kurulabilir) | Seviye başına 2 doğalgaz → 8 enerji |
| Nükleer Enerji Santrali | 5 | 10 tur | Uranyum | Seviye başına 1 uranyum → 30 enerji (çok) |

- Petrol de Ülke sekmesindeki sürgüyle enerjiye ayrılabilir (v0.3).
- Çıkarma binaları yeniden adlandırıldı: **Petrol Kuyusu**, **Doğalgaz Kuyusu**, **Uranyum Madeni** (diğer madenler aynı).

### Atom bombası
- **Atom Bombası Tesisi:** eyalete kurulur, yapımı **10 tur**. Kurabilmek için **Kaynak dalında Uranyum alt dalı 5. seviye** olmalı.
- **50 uranyum = 1 atom bombası.**
- **Etkisi:** Bombanın atıldığı eyalette **ve ona komşu bütün eyaletlerde** nüfus sıfırlanır, bütün binalar yıkılır, oradaki bütün ordular yok olur.
- **Menzil yok:** Bomba dünyanın herhangi bir eyaletine atılabilir.
- **[AÇIK]** Kullananın bedeli (mutluluk kaybı, botların tepkisi) ve sıfırlanan eyaletin sahibinde kalıp kalmayacağı.

### Savunma Kalesi
- Tek seviye, yapımı **5 tur**. Eyaletteki askerlerin **savunma gücünü 2 katına** çıkarır.

### Savaş
- Orduyu düşman eyaletine gönderince ordu modeli haritada o eyalete doğru yürür (3D model, lisanssız/CC0).
- **Çarpışma:** saldıranın saldırı gücü ile savunanın savunma gücü karşılaştırılır. Güçlü olan eyaleti alır/tutar, **kaybedenin ordusu tamamen yok olur.**
  - Saldırı gücü = asker × (1 + Askerî seviye × 0,1) × kültür/ülke bonusu × atılım (Drone ×1,5) × petrol cezası
  - Savunma gücü = asker × (1 + Askerî seviye × 0,1) × kale (×2) × atılım (Tank ×1,5) × arazi × petrol cezası
  - **[AÇIK]** Kazanan da kayıp versin mi? Önerim: kazanan ordu, kaybedenin gücünün yarısı oranında asker kaybeder. Yoksa güçlü ordu hiç erimeden dünyayı dolaşır.
- **Savaş raporu:** Her turun başında, bir önceki turun çarpışmaları rapor olarak okunur.
- **Başkent ele geçirilirse** o ülkenin stoktaki bütün kaynakları ele geçirene geçer.

### Ordu ve demir
- Demir askerin silahıdır. **Yeni asker = nüfus + demir.** Taslak oran: her 5 bin asker için 1 demir (yuvarlanır). Demir yetmezse sadece demirin yettiği kadar asker alınır.

### Nadir elementler ve askerî atılımlar
- **Nadir Element İşleme Tesisi** (eyalete kurulur, 5 seviye, seviye başına 5 tur): seviye başına 1 nadir element → 1 **işlenmiş nadir element**.
- **10 işlenmiş nadir element** ile bir **askerî atılım** yapılır. Üç atılım var, her biri **bir kez** yapılabilir:

| Atılım | Etkisi (kalıcı) |
|---|---|
| Saldırı Drone'u | Ordunun saldırı gücü ×1,5 |
| Savunma Tankı | Ordunun savunma gücü ×1,5 |
| Verimli Motor | Ordunun petrol tüketimi -%50 |

- Ham nadir element teknoloji 4. ve 5. seviyeleri için de harcanmaya devam eder (v0.5).

### Rakip eyalet kartı (istihbarata bağlı)

| İstihbarat farkı | Görünen |
|---|---|
| Her zaman | Eyaletteki kaynaklar, kültür, bot bilgisi (tip ya da pasif) |
| ≥ -1 | Eyaletteki ordu sayısı (yaklaşık) |
| ≥ 0 | Eyaletteki ordu sayısı (kesin), mutluluk |
| ≥ +1 | Ülkenin teknoloji seviyeleri |
| ≥ +2 | Ajan faaliyetleri |
| ≥ +3 | **Kaynak stokları** (en değerli istihbarat bilgisi) |

- Düğmeler: Savaş bahanesi üret · Sürpriz savaş aç · Ticaret teklif et.

### Harita: eyalet bölümü
- Polonya 2, Fransa 3, İtalya 3, İspanya 2, Birleşik Krallık 3, Finlandiya 2, Suudi Arabistan 2, Romanya 2, Portekiz 2.
- Rusya'nın batıdaki her eyaleti 2'ye, Güney Rusya 2'ye bölünür.
- Kanada'nın güneybatı ve doğu eyaletleri 2'şer; Çin'in güney eyaleti 2'ye bölünür.

## v0.5 değişiklikleri

### Yönetim şekli
- Her ülke **Nötr** başlar; istediği zaman Demokrasi ya da Otoriter'e geçebilir. Geçtikten sonra **10 tur** değiştiremez.

| | Demokrasi | Nötr | Otoriter |
|---|---|---|---|
| Vergi | ×0,7 | ×1 | ×1,3 |
| Askere alma oranı | ×0,2 (örn. %5 → %1) | ×1 | ×2 |
| Mutluluk | +15 | 0 | -15 |
| Araştırma yuvası | +1 | — | — |

### Vergi ve askere alma (eyalet başına)
- **Vergi = eyalet nüfusu × kişi başı vergi.** Kişi başı (milyon kişi başına altın, taslak): Sıfır 0 · Az 5 · Orta 10 · Çok 20 · Aşırı 30. Mutluluk: +10 / +5 / 0 / -10 / -25.
- **Askere alma** nüfusun hangi yüzdesinin askerde olacağını belirler (taslak): Yok %0 · Gönüllü %0,5 · Zorunlu %1 · Toplama %3 · Seferberlik %5. Eyalet her tur hedefle mevcut durum arasındaki farkın onda birini askere alır.
- **Askere alınanlar nüfustan düşer.** Savaş dışında ölmezler, ömür boyu askerde kalırlar. Yeni askerler başkentte toplanır.

### Savaş açma (ordu üzerinden)
- Savaşta olmadığın bir ülkenin eyaletine orduyu yürütmek isteyince iki seçenek çıkar: **Savaş bahanesi üret** (5 tur bekletir) ya da **Sürpriz savaş aç**.

### Gıda
- Gıda **doğal kaynak değildir**; her eyalette **Tarım Arazisi** ve **Hayvancılık Çiftliği** ile üretilir.
- **Tüketim:** her 1 milyon kişi tur başına 1 gıda (taslak). Eyalet panelinde üretim ve tüketim görünür.
- **Gıda biterse** nüfus artmaz, azalmaya başlar.
- Tarım ve hayvancılık binaları en fazla 10 seviye, her seviye 5 tur. Seviyeye göre üretim: 3 · 7 · 13 · 19 · 26 · 34 · 43 · 53 · 64 · 76.

### Doğal kaynaklar
- Bir eyalette **en fazla 3 kaynak**.
- Gıdanın yerine **Kömür** geldi: enerji üretiminde doğalgaz ve petrolün yanında üçüncü seçenek (ucuz). **[AÇIK]** Kömür uygun mu, yoksa başka bir kaynak mı?
- **Kaynak sadece binayla çıkar.** Ülkeler oyuna sahip oldukları kaynakların 1. seviye madenleriyle başlar.

### Binalar (hepsi inşaat malzemesiyle kurulur, her tur altın bakım ister, üretim sırasına girer)
- Bir eyalette aynı anda **tek inşaat** ilerler; diğerleri sırada bekler.
- **Polis karakolu da artık sıraya girer** (seviye başına 5 tur, geri alınamaz).

| Bina | En yüksek seviye | Seviye başına | Ne yapar |
|---|---|---|---|
| Tarım Arazisi | 10 | 5 tur | Gıda (yukarıdaki tablo) |
| Hayvancılık Çiftliği | 10 | 5 tur | Gıda (aynı tablo) |
| Taş Ocağı | 5 | 5 tur | İnşaat malzemesi |
| Kömür / Demir / Platin / Zümrüt / Elmas / Nadir Element Madeni | 5 | 5 tur | İlgili kaynak (seviyeye göre 2 · 4 · 7 · 11 · 16) |
| Petrol Rafinerisi | 5 | 5 tur | Petrol |
| Doğalgaz Tesisi | 5 | 5 tur | Doğalgaz |
| Çip Fabrikası | 5 | 5 tur | Seviye başına 1 platin → 1 çip |
| Pırlanta Atölyesi | 5 | 5 tur | Seviye başına 1 elmas → 1 pırlanta |
| Mücevher Atölyesi | 5 | 5 tur | Seviye başına 1 zümrüt → 1 mücevher |
| Hastane | 1 | 5 tur | Mutluluk +%10, nüfus artışı +%5 |
| Eğitim ve Araştırma Binası | 1 | 10 tur | +1 araştırma yuvası |
| Savunma Kalesi | 5 | 5 tur | Savunma |
| Polis Karakolu | 5 | 5 tur | Güvenlik (görünmez), isyan riski düşer |

- Madenler ve fabrikalar sadece o kaynak bulunan eyalette kurulabilir.
- Enerjisi olmayan eyalette fabrikalar ve Eğitim ve Araştırma Binası yarı hızda çalışır.

### Zümrüt
- Zümrüt artık **Mücevher Atölyesi**nde **Mücevher**e işlenir (değeri 48). Elmas → Pırlanta, Platin → Çip aynı kaldı.

### Nadir elementler
- İşlenmez, ham kullanılır.
- Kullanım: teknoloji dallarının **4. ve 5. seviyelerini** araştırmak için harcanır. Öneri: 4. seviye 5 adet, 5. seviye 10 adet.
- Ayrıca satılabilir; değeri yüksektir (45). Nadir elementi olmayan ülke bunu ticaretle almak zorundadır; bu da geç oyunda ticareti ve savaşı tetikler.

### Refah teknolojisi
- Yeni alt dal: **Hastane Ekipmanı** (en fazla 5 seviye): her seviye mutluluk +%10, nüfus artışı +%5.

### Tam sayı kuralı
- Bütün kaynak miktarları tam sayıdır. Hesap küsuratlı çıkarsa en yakın tam sayıya yuvarlanır.

### Araştırma yuvası
- Herkes **1 temel yuva** ile başlar. Her Eğitim ve Araştırma Binası +1, Demokrasi +1.

### Bot olmayan ülkeler
- Taslakta **pasif** gösteriliyor: sadece kendini savunur, ticarete açıktır. **[AÇIK]** Kesin karar bekleniyor.

### Oyunu ~150 turda bitirme (denge mekanizması önerisi)
1. **Tur sınırı ve puan:** Normal oyun **150 turda** (Haziran 2012) biter. O ana kadar kimse kazanma koşulunu sağlamadıysa en yüksek **Hâkimiyet Puanı** alan kazanır: eyalet sayısı × ortalama bağlılık + teknoloji + refah. Böylece oyun hiçbir zaman sürüklenmez. Hızlı oyun 100 tur, Uzun oyun 250 tur.
2. **Dünya gerginliği:** Her tur küçük bir miktar artan bir değer. Yükseldikçe botların savaş açma eğilimi artar. İlk 30 tur sakin (kurulum), 30–90 arası genişleme, 90'dan sonra büyük savaşlar.
3. **Lidere tepki** (zaten var): Lider dünyanın %25'ini geçince botlar ona yönelir. Lider kaçamasın ama tamamen de durdurulmasın diye sadece sınır komşuları saldırır.
4. **Ritim hedefleri** (test sırasında ölçülecek): Fethedilen eyalet ~20 turda %50 bağlılığa ulaşmalı. 150 turda oyuncu araştırmaların yaklaşık yarısını açabilmeli. Bina seviyelerinin çoğu oyunun ortasında doluyor olmalı.
5. **Bitiş yaklaşınca:** Son 20 turda ekranda puan sıralaması görünür; kazanma koşuluna yakın ülke herkese ilan edilir.

---

> **v0.4 değişiklikleri** (eski bölümlerle çelişirse bu bölüm geçerlidir):
>
> - **Botlar:** Bir oyunda en fazla 10 bot. 6 tip = savaş eğilimi (Saldırgan / Dengeli / Savunmacı) × ticaret eğilimi (Ticaret seven / Ticaret istemeyen). Bot olmayan ülkeler: v0.5'e bakınız.
> - **Vergi (eyalet başına, 5 seviye):** Sıfır / Az / Orta / Çok / Aşırı. Gelir = eyalet nüfusu × seviye çarpanı. Vergi eyaletin mutluluğunu doğrudan etkiler; mutluluk da nüfus artışını, isyanı ve refahı etkiler.
> - **Altın biterse:** Açık kadar değerdeki kaynaklar yok olur (kimseye gitmez).
> - **Askere alma (eyalet başına, 5 seviye):** Asker yok / Gönüllü / Zorunlu / Toplama / Seferberlik. Seviye, o eyaletin nüfusunun ne kadarının askere alınacağını belirler. Askere alınan biri savaş dışında ölmez, ömür boyu askerde kalır. Yeni askerler başkentte toplanır. Askerler nüfustan düşülür (v0.5). **[AÇIK]** Yeni asker demir harcıyor mu?
> - **Güvenlik** ayrı bir değer olarak hiçbir yerde gösterilmez; oyuncu onu karakol seviyesi olarak görür.
> - **Petrol ve ordu:** Petrolün orduya giden payı arttıkça cezalar azalır. En kötü durumda güç -%50 ve bir eyaletten diğerine 3 tur; tam petrolde ceza yok ve 1 tur.
> - **Araştırma yuvaları:** Süreler aynı (dallar 10 tur, Kaynak alt dalları 5 tur). Her **Eğitim ve Araştırma Binası** +1 araştırma yuvası verir. Eyalet başına en fazla 1 bina; yapımı 10 tur ve başta inşaat malzemesi ister. Bina seviyesi yoktur. Herkes 1 temel yuvayla başlar (v0.5).
> - **Enerji eyalet eyalet yönetilir:** Eyalet panelinden "Enerji sağla / Enerjiyi kes". Enerji haritası yeşil/kırmızı gösterir.
> - **Fabrikalar:** Enerjisiz 2 turda 1, enerjili her tur 1 ürün.

> Tur bazlı, gerçek dünya haritasında geçen büyük strateji oyunu.
> Platform: iOS + Android (geliştirme ve test tarayıcıda).
> Durum: Tasarım netleşiyor. **[AÇIK]** işaretli maddeler karar bekliyor. Sayısal değerler test sırasında dengelenecek.

---

## 1. Özet

- **Başlangıç:** Ocak 2000. 1 tur = 1 ay.
- **Harita:** Gerçek dünya haritası, kaba eyaletlere bölünmüş (toplam ~250 eyalet, bkz. 2). Oyun, oyuncunun ülkesine yakınlaşmış olarak açılır.
- **100 ülke oynanabilir.** Çok küçük ülkeler haritada komşularıyla birleştirilir.
- **Rakipler:** En fazla 10 bot. Botlar birbirleriyle de savaşır. İlk sürüm tek oyunculu, internet gerektirmez.
- **Sis perdesi yok.** Ülke ayrıntılarını görmek istihbarat seviyesine bağlı.
- **Hava ve deniz harekâtı yok.** Deniz geçişleri haritada noktalı çizgiyle gösterilir ve kara bağlantısı gibi çalışır.
- **Din yok.** Ülke kimliği: ülke özelliği + kültür + yönetim şekli.
- **Oyun içinde emoji kullanılmaz.** Simgeler oyuna özel çizilir.
- **Aşırı genişleme cezası yok.** Genişlemeyi mutluluk, isyan, asimilasyon ve botların lidere tepkisi frenler.
- **Kaybetme:** Başkentin düşmesi.
- **Otomatik kayıt:** Her tur sonunda.

### 1.1 Oyun süresi (oyun başında seçilir)

| Süre | Kazanma koşulu |
|---|---|
| Hızlı | Dünya eyaletlerinin %30'u + ortalama bağlılık en az %50 |
| Normal | Dünya eyaletlerinin %50'si + ortalama bağlılık en az %50 |
| Uzun | Dünya eyaletlerinin %50'si + ortalama bağlılık en az %75 |

---

## 2. Harita

### 2.1 Eyalet sayısı kuralı

| Ülke büyüklüğü | Eyalet | Örnekler |
|---|---|---|
| Çok küçük | Komşusuyla birleşir | Lüksemburg, Andorra, Karayip adaları, Körfez'in küçük ülkeleri |
| Küçük | 1 | Gürcistan, Ermenistan, Belçika, Hollanda, Kuveyt |
| Orta | 2 | Yunanistan, Bulgaristan, Suriye, Irak, Polonya |
| Büyük | 3–4 | Türkiye (3), İran (3), Fransa (3), Almanya (3), Mısır (3), Meksika (4) |
| Dev | 6–10 | Rusya (10), ABD (8), Çin (8), Kanada (6), Brezilya (6), Avustralya (6), Hindistan (6) |

Toplam yaklaşık 250 eyalet. Eyaletler gerçek idari bölgelerin birleştirilmesiyle çizilir (Natural Earth verisi, açık lisans).

### 2.2 Komşuluk

- Kara sınırı paylaşan eyaletler komşudur.
- **Deniz geçişleri** (noktalı çizgi) de komşu sayılır. Örnekler: İngiltere–Fransa, Japonya–Kore, İspanya–Fas, Endonezya adaları arası, Avustralya–Yeni Gine, Sicilya–Tunus, Alaska–Sibirya.
- Komşuluk **dinamiktir**: yeni eyalet alınınca ülkenin komşuları (ticaret ve savaş için) otomatik güncellenir.

---

## 3. Ülke kimliği

| Katman | Örnek | Etkisi |
|---|---|---|
| Ülke özelliği | Türkiye → Köprü Millet | Ülkeye özgü bonus |
| Kültür grubu | Türk | Pasif özellik + asimilasyon hızı |
| Yönetim şekli | Nötr | Bkz. 3.3 |

### 3.1 Kültür grupları (sadece pasif özellik)

| Kültür | Pasif özellik (taslak) |
|---|---|
| Türk | Türk eyaletlerinde asimilasyon +%25 |
| Arap | Ülke geneli mutluluk +%10 |
| Fars | Fethedilen eyaletlerde başlangıç bağlılığı +%10 |
| Slav | Ordu artışı +%15 |
| Germen | Demir verimi +%15 |
| Latin (Avrupa) | Propaganda maliyeti -%25 |
| Balkan | Kendi topraklarında savunma +%10 |
| Kafkas | Dağlık eyaletlerde savunma +%20 |
| Anglo | Deniz geçişli komşularla ticarette +%10 |
| Kuzey Amerika | Rakiplerin asimile edilmemiş komşu eyaletlerinde isyan riski +%10 |
| Hispanik Amerika | Komşu özerk eyaletleri almak daha kolay (savunmaları -%25) |
| Brezilya | Kendi topraklarında savunma +%15 |
| Çin | Bina maliyeti -%15 |
| Hint | Gıda verimi +%15 |
| Japon-Kore | Araştırma hızı +%10 |
| Güneydoğu Asya | Ticaret gelirleri +%15 |
| Doğu ve Güney Afrika | Topraklarındaki düşman ordusu her tur %2 kayıp verir |
| Batı ve Orta Afrika | Değerli maden verimi +%15 |

**[AÇIK]** Balkan ve Kafkas grupları yeni eklendi (Yunanistan, Arnavutluk, Gürcistan, Ermenistan için).

### 3.2 Asimilasyon hızı (din çıkarıldı)

| Durum | Çarpan |
|---|---|
| Aynı kültür | ×2,0 |
| Akraba kültür (Türk–Fars, Latin–Germen, Balkan–Slav gibi) | ×1,3 |
| Farklı kültür | ×1,0 |

### 3.3 Yönetim şekli

| | Demokrasi | Nötr | Otoriter Rejim |
|---|---|---|---|
| Ordu artış hızı | -%25 | — | +%25 |
| Mutluluk | +%15 | — | -%15 |
| Ticaret | +%15 | — | — |
| Araştırma | +%15 | — | -%15 |
| Refah | — | — | -%15 |
| Vergi geliri | -%15 | — | +%20 |
| Savaşın mutluluğa etkisi | ×1,5 | ×1,0 | ×0,6 |

Yönetim şekli değiştirilebilir. Bedeli birkaç tur boyunca büyük mutluluk kaybıdır.

---

## 4. Ülke ve eyalet değerleri

### 4.1 Ülke geneli

| Değer | Açıklama |
|---|---|
| **Refah** | Bütün ülke için tek değer. Gıda, Refah teknolojisi, enerji ve eyaletlerin ortalama güvenliğinden gelir. Ordu artışını ve nüfus artışını hızlandırır |
| **Nüfus** | Eyalet nüfuslarının toplamı |
| **Ordu** | Toplam asker sayısı. Her tur otomatik artar (bkz. 7) |
| **Mutluluk (ülke)** | Savaş, propaganda, kıtlık, Refah teknolojisinde dünyanın gerisinde kalmak. Eyalet mutluluklarının temelidir |

### 4.2 Eyalet başına

| Değer | Açıklama |
|---|---|
| Bağlılık | %0–100. Fethedilen eyalet ~%10'dan başlar, %100'de **çekirdek toprak** olur. Eyaletin verimi bağlılıkla orantılıdır |
| Mutluluk | Ülke mutluluğu ± eyalete özgü etkiler (isyan komşuluğu, düşman ajanı, karakol) |
| İsyan riski | Düşük güvenlik ve düşük mutluluktan doğar |
| Güvenlik (arka planda) | Karakol seviyesi + CounterSpy ajanı − düşman ajanı − yakındaki isyan. Ayrı bir sayı olarak gösterilmez, karakol seviyesi olarak görünür |
| Nüfus | Ülke nüfusunun yüzde kaçı |
| Kaynak | Eyaletin ürettiği kaynak(lar) |
| Binalar | Kale, Eğitim ve Araştırma Binası, Çip Fabrikası, Pırlanta Fabrikası |
| Karakol seviyesi | 0–5 |
| Kültür | Eyaletin kültür grubu |

### 4.3 Asimilasyon

Bağlılığı artıranlar: doğal artış, çekirdek toprağa komşu olmak, kültür uyumu, karakol, CounterSpy ajanı, İç Güvenlik teknolojisi.

Her fethedilmiş eyalette bir politika seçilir:

| Politika | Etkisi |
|---|---|
| Hoşgörü | Asimilasyon yavaş, isyan riski düşük |
| Baskı | İsyan riskini hızla düşürür, asimilasyonu durdurur |
| İskân | Kendi nüfusunu göçmen olarak gönderirsin: asimilasyon çok hızlı, nüfus ve altın harcar |

### 4.4 İsyan

1. İsyan riski eşiği aşarsa eyalet **özerk** olur: **gri ve nötr**.
2. Özerk eyalet komşu eyaletlerin mutluluğunu ve güvenliğini düşürür, bir akım gibi yayılır, sınır ötesine de sıçrar.
3. Özerk eyalet her ülke tarafından tekrar fethedilebilir; ele geçirilince bağlılık %0'dan başlar.

### 4.5 Polis karakolu

- Eyalete kurulur, **seviye 1–5**. Panelde "Karakol: Seviye 2" diye görünür.
- **İnşaat malzemesi yeterliyse anında kurulur / seviye atlar.** Üretim sırasına girmez.
- **Geri alınamaz.**
- Her tur **altın bakım maliyeti** vardır (seviyeyle artar).
- Güvenliği artırır, asimilasyonu hızlandırır, isyan riskini düşürür.

### 4.6 Propaganda

Altınla yapılır. Savaşın mutluluğa etkisini azaltır. İç Güvenlik teknolojisiyle güçlenir.

---

## 5. Kaynaklar

### 5.1 Ülke içinde

| Kaynak | Nereden gelir? | Nerede kullanılır? |
|---|---|---|
| Altın | Ticaret, değerli maden satışı, vergi **[AÇIK]** | Bakımlar, propaganda, araştırma |
| Enerji | Doğalgaz ve petrolden (5.3) | Eyaletlere dağıtılır; fazlası satılabilir, depolanamaz |

### 5.2 Ticaret yapılabilen

Gıda, İnşaat Malzemeleri, Demir, Doğalgaz, Petrol, Platin, Zümrüt, Elmas, Nadir Element, Çip, Pırlanta ve fazla Enerji.

| Kaynak | Kullanım |
|---|---|
| Gıda | Refah ve nüfus artışı; yetmezse kıtlık (mutluluk düşer) |
| İnşaat Malzemeleri | Bütün binalar ve karakol |
| Demir | Ordu artışı **[AÇIK]**; verimi Sanayi teknolojisiyle artar |
| Doğalgaz | Enerji |
| Petrol | Ordu hareketi; istenirse enerjiye çevrilir |
| Platin | Çip Fabrikasında çipe dönüşür ya da satılır |
| Zümrüt, Elmas | Pırlanta Fabrikasında pırlantaya dönüşür ya da satılır |
| Nadir Element | Teknolojinin 4. ve 5. seviyeleri |
| Çip, Pırlanta | İşlenmiş ürün, hammaddeden daha değerli |
| Enerji (fazlası) | Sadece o tur satılabilir |

### 5.3 Enerji

- Her eyaletin enerji ihtiyacı vardır (temel ihtiyaç + binası varsa ek ihtiyaç).
- Enerji doğalgazdan gelir; petrol de enerjiye çevrilebilir (Ülke sekmesindeki sürgüyle).
- **Enerji haritası:** Üst çubuktaki enerji göstergesine dokununca harita enerjiyi gösterir: enerjisi karşılanan eyaletler **yeşil**, karşılanmayanlar **kırmızı**.
- Enerji yetmezse önce başkent ve binası olan eyaletler beslenir.
- Enerjili eyalette Eğitim ve Araştırma Binası ile fabrikalar daha hızlı çalışır.
- Fazla enerji ticaretle satılabilir; satılmazsa tur sonunda yok olur.

---

## 6. Binalar ve üretim sırası

- **Her eyaletin kendi üretim sırası vardır.** Oyuncu sıraya bina ekler; sıradaki bina birkaç turda tamamlanır.
- Binalar **inşaat malzemesiyle** kurulur ve her tur **altın bakım** ister.
- **Polis karakolu sıraya girmez,** anında kurulur (4.5).

| Bina | Etkisi | Enerji varsa |
|---|---|---|
| Savunma Kalesi | Eyalette savunma bonusu | — |
| Eğitim ve Araştırma Binası | Araştırma hızı; en fazla 5 seviye | Daha hızlı çalışır |
| Çip Fabrikası | Eyalette platin varsa her tur 1 çip | Daha hızlı çalışır |
| Pırlanta Fabrikası | Eyalette zümrüt veya elmas varsa her tur 1 pırlanta | Daha hızlı çalışır |

Öneri: Enerjisiz fabrika 2 turda 1 ürün, enerjili fabrika her tur 1 ürün çıkarsın.

Çip ve pırlanta ayrı bir "işleme" ekranından yapılmaz: fabrika varsa ve eyalette hammadde varsa her tur otomatik üretilir. Kaynaklar listesinden takip edilir.

---

## 7. Ordu

- **İnsan gücü diye bir kaynak yok.** Ordunun asker sayısı **her tur otomatik artar.** Artış hızını nüfus, refah ve yönetim şekli belirler.
- Yeni askerler her zaman **başkentte** doğar.
- Ordu istenildiği gibi parçalara bölünebilir; **bir ordu en az 10 bin askerdir.**
- **Hareket:** Bir eyaletten komşu eyalete **1 tur**. Petrolü olmayan ülkenin ordusu **3 tur**.
- **Petrolsüz ordu:** saldırı ve savunma gücü -%50 **[AÇIK: kalsın mı?]**.
- Her askerin her tur **altın bakım maliyeti** vardır.
- Çarpışma: asker sayısı × (Askerî teknoloji + ülke ve kültür bonusu + arazi + kale), üstüne küçük bir şans faktörü.

### 7.1 Savaş açma

| Yol | Bekleme | Bedeli |
|---|---|---|
| Casus belli | İlan edilir, 5 tur sonra savaş açılabilir | Az mutluluk kaybı |
| Sürpriz savaş | Hemen | Çok büyük mutluluk kaybı |

Savaş başlayınca iki taraf arasındaki bütün ticaret anlaşmaları biter.

---

## 8. Ticaret

- **Sadece komşularla** (deniz geçişleri dahil, komşuluk dinamik).
- Her komşu için iki liste görünür: **Talep ettikleri** ve **Verebildikleri** (istihbarat seviyesine göre).
- **Sabit takas oranları:** Takas, oyunun belirlediği oranlarla yapılır. Örnek: 10 Gıda = 3 Petrol. Teklif ancak bu oranın katlarıyla gönderilebilir. Oranlar geliştirme sırasında dengelenecek.
- **Tek seferlik ticaret:** Bir kez yapılır ve biter.
- **Düzenli ticaret:** Her tur tekrarlanır. Savaş başlarsa ya da bir taraf iptal ederse biter.
- Bot teklifi şunlara bakarak kabul eder: ihtiyacı, sana karşı tutumu, savaş durumu.

### 8.1 Başlangıç takas oranları (taslak, 1 birim = altın karşılığı)

| Kaynak | Değer |
|---|---|
| Gıda | 3 |
| Enerji | 4 |
| İnşaat Malzemeleri | 6 |
| Demir | 8 |
| Doğalgaz | 8 |
| Petrol | 10 |
| Platin | 24 |
| Zümrüt | 30 |
| Elmas | 36 |
| Çip | 42 |
| Nadir Element | 45 |
| Pırlanta | 54 |

Bu değerlerden okunan oran: 10 Gıda = 3 Petrol, 4 Demir = 1 Platin gibi.

---

## 9. Teknoloji

- **Araştırma süresi:** Her dalda bir seviye **10 tur**; **Kaynak dalının** her alt dalında bir seviye **5 tur**. Eğitim ve Araştırma Binaları ve enerji bu süreyi kısaltır.
- **Araştırma sırası:** Oyuncu birden fazla araştırmayı sıraya dizebilir; sıra Teknoloji sekmesinin üstünde görünür. Aynı anda bir araştırma ilerler **[AÇIK]**.
- 4. ve 5. seviyeler **nadir element** ister.

| Dal | Seviye | Her seviyenin etkisi |
|---|---|---|
| Askerî | 5 | Saldırı +%10, savunma +%10, kale inşa süresi -%10, ordu bakımı -%10 |
| İstihbarat | 5 | +1 ajan yuvası; bilgi görme ve koruma +1 |
| Kaynak | 9 alt dal × 5 | Seçilen kaynağın üretimi +%10. Alt dallar: Gıda, Doğalgaz, Platin, Zümrüt, Elmas, Nadir Element, Petrol, Demir, İnşaat Malzemeleri |
| Sanayi | 5 | Demir verimi +%10, ordunun petrol tüketimi -%10, inşaat malzemesi ihtiyacı -%10, fabrika verimi +%10 |
| Refah | 3 alt dal × 5 | Her seviye refah +%25 + alt dal bonusu: Cep Telefonu (ajan görev süresi -%25), Bilgisayar (Sanayi etkisi +%10), Yemek Tabletleri (gıda +%25) |
| Eğitim | 5 | Eğitim ve Araştırma Binası seviyesi; her seviye araştırma hızı +%25 |
| İç Güvenlik | 5 | Karakol etkisi +%25, propaganda +%25, isyan bastırma ve asimilasyon +%25 |

Refah teknolojisinde dünya ortalamasının gerisinde kalan ülke mutluluk kaybeder.

---

## 10. İstihbarat

| Operasyon | Hedef | Etkisi |
|---|---|---|
| CounterSpy | Kendi eyaletin | Asimilasyon, mutluluk ve güvenlik artar; rakip ajanları engeller |
| Karışıklık çıkar | Rakip eyalet | Mutluluk ve güvenlik düşer, isyan riski artar |
| Teknoloji çal | Rakip ülke | Rakibin senden ileride olduğu bir teknoloji seviyesini kazanırsın |

Başarı şansı: senin istihbarat seviyen − hedefin seviyesi − hedefteki CounterSpy etkisi.

| İstihbarat farkı | Görünen bilgi |
|---|---|
| ≤ -2 | Bayrak, yönetim şekli, eyalet sayısı |
| -1 | + Yaklaşık ordu büyüklüğü |
| 0 | + Kesin ordu, kaynak stokları |
| +1 | + Teknoloji seviyeleri, mutluluk |
| ≥ +2 | + Ajan faaliyetleri, ticaret anlaşmaları |

---

## 11. Ekranlar

### 11.1 Üst çubuk (her ekranda)

| Öğe | Dokununca |
|---|---|
| Bayrak, ülke adı, tarih ("Ocak 2000") | — |
| **Altın** (stok + tur başına değişim) | Gelir ve gider dökümü açılır |
| **Nüfus** (ülke toplamı) | Harita her eyaletin üstüne ülke nüfusunun yüzde kaçının orada olduğunu yazar; tekrar dokununca eski haline döner |
| **Ordu** (toplam asker) | Harita bütün orduları öne çıkarır |
| **Enerji** (karşılanan / ihtiyaç) | Harita enerji moduna geçer: yeşil = enerjisi var, kırmızı = yok |
| **Turu Bitir** | Tur çözülür, tur raporu açılır |

Mutluluk üst çubukta gösterilmez; Ülke sekmesinde görünür.

**Gelir:** ticaret gelirleri, değerli maden satışları, vergi **[AÇIK]**.
**Gider:** karakol bakımı, ordu bakımı, bina bakımı, ticaretteki ödemeler, propaganda.

### 11.2 Alt menü — 5 sekme

**Harita (ana ekran)**
- Oyun açılınca kendi ülkene yakınlaşmış olarak başlar; uzaklaşınca bütün dünya görünür.
- Harita modları: siyasi, bağlılık, isyan riski, kaynak, kültür, enerji, nüfus.
- Kendi eyaletinde tek bir durum noktası: yeşil (iyi), sarı (dikkat), kırmızı (isyan riski).
- **Kendi eyaletine dokununca** panel açılır:
  - Bağlılık, Mutluluk, İsyan riski
  - Kaynak(lar), binalar, karakol seviyesi, kültür, nüfus payı
  - Asimilasyon politikası (fethedilmiş eyaletlerde)
  - Eylemler: Karakol kur / yükselt (anında), Üretim sırasına bina ekle, Orduyu yürüt / böl
- **Yabancı eyalete dokununca** istihbarat seviyesine göre ülke kartı: Casus belli, Sürpriz savaş, Ticaret teklif et.
- Deniz geçişleri noktalı çizgiyle gösterilir.

**Ülke**
- Zafer ilerlemesi
- Uyarılar (isyan riski, petrol azalıyor, enerji açığı)
- Kaynak stokları ve tur başına değişim
- Enerji dağılımı (petrolün ordu / enerji payı)
- Yönetim şekli, propaganda, ülke mutluluğu
- Kimlik (ülke özelliği, kültür)
- Savaşlar ve casus belli geri sayımları

**Teknoloji**
- Üstte araştırma sırası (şu an araştırılan + sıradakiler, kalan tur)
- 7 dal; Kaynak ve Refah alt dallarıyla

**Ticaret**
- Komşular: talep ettikleri / verebildikleri
- Teklif ekranı: sabit oranlara göre takas, tek seferlik veya düzenli
- Aktif düzenli anlaşmalar

**İstihbarat**
- Ajan yuvaları ve görevler
- Ülkelere göre görünürlük
- Yakalanan operasyonlar

---

## 12. Tur akışı

1. **Tur raporu**
2. **Emirler:** oyuncu ve botlar
3. **Turu Bitir** → çözüm sırası:
   1. Ticaret teslimatları
   2. Ordu hareketleri ve savaşlar (aynı anda)
   3. Toprak değişimleri, komşulukların güncellenmesi
   4. Üretim (kaynaklar, fabrikalar, enerji dağıtımı) ve tüketim (petrol, gıda, bakımlar)
   5. Ordu artışı (başkentte)
   6. Refah, mutluluk, güvenlik ve bağlılık güncellemesi
   7. İsyan kontrolü ve yayılması
   8. Ajan görevleri
   9. Bina sıraları ve araştırma ilerlemesi
   10. Kazanma ve kaybetme kontrolü

---

## 13. Bot yapay zekâsı

- Bir oyunda en fazla 10 bot.
- Her botun tipi iki eksenden oluşur, toplam 6 tip:

| | Ticaret seven | Ticaret istemeyen |
|---|---|---|
| **Saldırgan** | Savaşır ve ticaretle besler | Sadece savaşla büyür |
| **Dengeli** | Fırsat kollar, ticarete açık | Fırsat kollar, kendine yeter |
| **Savunmacı** | Ticaretle zenginleşir, savunur | Kapanır, karakol ve kale kurar |
- Botlar birbirleriyle de savaşır.
- **Lidere tepki:** Bir ülke dünya eyaletlerinin %25'ini geçince botlar birbirleriyle yeni savaş açmayı bırakıp ona yönelir. Diplomasi gelince gerçek koalisyona dönüşür.

---

## 14. Teknik yol

- TypeScript + HTML5 Canvas, tarayıcıda geliştirme ve test.
- iOS ve Android paketleri Capacitor ile çıkarılır; iOS için Mac ya da bulut derleme gerekir.
- Harita: Natural Earth (açık lisans) sınırlarından ~250 eyalete birleştirilir.

---

## 15. Denge notları

- Refah dalı: 3 alt dal × 5 seviye × %25 = +%375 refah, büyük ihtimalle fazla.
- Araştırma süreleri: Kaynak 45 seviye × 5 tur + diğer dallar 40 seviye × 10 tur ≈ 625 tur. Normal oyun 150–300 tur sürecekse oyuncu teknolojilerin ancak bir kısmını açabilir. Bu bilinçli bir seçim olabilir (uzmanlaşma), ama sayılar test edilmeli.

---

## 16. Sonraki sürümler

- Diplomasi: ittifak, saldırmazlık paktı, vasallık
- Barış masası
- Tur sonu gazetesi
- Tarihi senaryolar
- Online çok oyunculu mod
