/**
 * Oynanabilir 100 ülke (TASARIM 1, 3). Anahtar = harita verisindeki ülke anahtarı.
 * Nüfus 2000 yılı için yaklaşık değer (bin kişi). Başkent eyaleti, başkentin
 * koordinatına göre haritadan bulunur (bkz. baslangic.ts).
 * Kültür harita verisinden gelir; tek kaynak orası.
 */

/** Ülke özelliğinin makinece okunur etkisi. Değer yüzde (15 = +%15). */
export type EtkiTuru =
  | 'vergi' | 'gida' | 'insaat' | 'demir' | 'petrol' | 'dogalgaz' | 'uranyum' | 'degerliMaden' | 'nadirElement'
  | 'enerji' | 'arastirma' | 'ticaret' | 'saldiri' | 'savunma' | 'orduArtis' | 'orduBakim' | 'mutluluk'
  | 'asimilasyon' | 'binaMaliyeti' | 'nufusArtisi' | 'istihbarat' | 'propaganda' | 'isyan';

export interface UlkeOzelligi {
  ad: string;
  aciklama: string;
  etkiler: Partial<Record<EtkiTuru, number>>;
}

export interface OynanabilirUlke {
  anahtar: string;
  nufusBin: number;
  baskent: { ad: string; lon: number; lat: number };
  ozellik: UlkeOzelligi;
}

type Satir = [anahtar: string, nufusBin: number, baskent: string, lon: number, lat: number, ozellik: string, aciklama: string, etkiler: Partial<Record<EtkiTuru, number>>];

const S: Satir[] = [
  // Türkiye ve çevresi
  ['Turkey', 64000, 'Ankara', 32.85, 39.93, 'Köprü Millet', 'Komşularla ticaret +%15, asimilasyon +%10', { ticaret: 15, asimilasyon: 10 }],
  ['Azerbaijan', 8000, 'Bakü', 49.87, 40.41, 'Hazar Petrolü', 'Petrol üretimi +%20', { petrol: 20 }],
  ['Georgia', 4700, 'Tiflis', 44.79, 41.72, 'Kafkas Kapısı', 'Savunma +%15', { savunma: 15 }],
  ['Armenia', 3100, 'Erivan', 44.51, 40.18, 'Dağ Kalesi', 'Savunma +%15', { savunma: 15 }],
  ['Iran', 66000, 'Tahran', 51.39, 35.69, 'Kadim Devlet', 'Asimilasyon +%15, doğalgaz +%10', { asimilasyon: 15, dogalgaz: 10 }],
  ['Iraq', 23000, 'Bağdat', 44.36, 33.31, 'Mezopotamya', 'Petrol +%15, gıda +%10', { petrol: 15, gida: 10 }],
  ['Syria', 16000, 'Şam', 36.29, 33.51, 'Kadim Şehirler', 'Mutluluk +%5, ticaret +%10', { mutluluk: 5, ticaret: 10 }],
  ['Cyprus', 900, 'Lefkoşa', 33.36, 35.17, 'Ada Limanları', 'Ticaret +%20', { ticaret: 20 }],
  ['Greece', 10900, 'Atina', 23.73, 37.98, 'Deniz Ticareti', 'Ticaret +%15', { ticaret: 15 }],
  ['Bulgaria', 8200, 'Sofya', 23.32, 42.70, 'Balkan Tarımı', 'Gıda +%15', { gida: 15 }],
  // Orta Doğu
  ['Saudi Arabia', 21000, 'Riyad', 46.72, 24.71, 'Petrol Krallığı', 'Petrol +%30', { petrol: 30 }],
  ['Egypt', 68000, 'Kahire', 31.24, 30.04, 'Nil Vadisi', 'Gıda +%20', { gida: 20 }],
  ['Jordan', 4800, 'Amman', 35.93, 31.95, 'Sakin Sınır', 'İsyan riski -%15', { isyan: -15 }],
  ['Lebanon', 3600, 'Beyrut', 35.50, 33.89, 'Tüccar Kenti', 'Ticaret +%20', { ticaret: 20 }],
  ['Kuwait', 2000, 'Kuveyt', 47.98, 29.38, 'Zengin Kuyular', 'Petrol +%25', { petrol: 25 }],
  ['United Arab Emirates', 3100, 'Abu Dabi', 54.37, 24.45, 'Körfez Limanı', 'Ticaret +%20, petrol +%10', { ticaret: 20, petrol: 10 }],
  ['Qatar', 600, 'Doha', 51.53, 25.29, 'Gaz Hazinesi', 'Doğalgaz +%30', { dogalgaz: 30 }],
  ['Oman', 2300, 'Maskat', 58.41, 23.59, 'Hürmüz Bekçisi', 'Savunma +%10, ticaret +%10', { savunma: 10, ticaret: 10 }],
  ['Yemen', 17700, 'Sana', 44.21, 15.35, 'Sarp Dağlar', 'Savunma +%20', { savunma: 20 }],
  // Orta Asya ve Güney Asya
  ['Kazakhstan', 14900, 'Astana', 71.45, 51.17, 'Bozkır Hazinesi', 'Uranyum +%30', { uranyum: 30 }],
  ['Uzbekistan', 24700, 'Taşkent', 69.28, 41.31, 'İpek Yolu', 'Ticaret +%15', { ticaret: 15 }],
  ['Turkmenistan', 4500, 'Aşkabat', 58.38, 37.95, 'Gaz Ovası', 'Doğalgaz +%30', { dogalgaz: 30 }],
  ['Kyrgyzstan', 4900, 'Bişkek', 74.59, 42.87, 'Dağ Halkı', 'Savunma +%15', { savunma: 15 }],
  ['Tajikistan', 6200, 'Duşanbe', 68.79, 38.56, 'Su Kuleleri', 'Enerji +%20', { enerji: 20 }],
  ['Afghanistan', 20000, 'Kabil', 69.17, 34.53, 'İmparatorluk Mezarlığı', 'Savunma +%25', { savunma: 25 }],
  ['Pakistan', 142000, 'İslamabad', 73.05, 33.68, 'Kalabalık Ordu', 'Ordu artışı +%15', { orduArtis: 15 }],
  ['India', 1053000, 'Yeni Delhi', 77.21, 28.61, 'Yazılım Gücü', 'Araştırma +%10, nüfus artışı +%5', { arastirma: 10, nufusArtisi: 5 }],
  ['Bangladesh', 129000, 'Dakka', 90.41, 23.81, 'Delta Pirinci', 'Gıda +%20', { gida: 20 }],
  ['Mongolia', 2400, 'Ulan Batur', 106.91, 47.92, 'Atlı Bozkır', 'Ordu bakımı -%20', { orduBakim: -20 }],
  // Doğu Asya
  ['China', 1263000, 'Pekin', 116.41, 39.90, 'Dünyanın Fabrikası', 'Bina maliyeti -%10, nadir element +%25', { binaMaliyeti: -10, nadirElement: 25 }],
  ['Japan', 127000, 'Tokyo', 139.69, 35.69, 'Teknoloji Devi', 'Araştırma +%20', { arastirma: 20 }],
  ['South Korea', 47000, 'Seul', 126.98, 37.57, 'Çip Ustası', 'Araştırma +%10, ticaret +%10', { arastirma: 10, ticaret: 10 }],
  ['Taiwan', 22200, 'Taipei', 121.56, 25.03, 'Çip Adası', 'Araştırma +%15', { arastirma: 15 }],
  ['North Korea', 22900, 'Pyongyang', 125.76, 39.04, 'Kapalı Devlet', 'Ordu artışı +%25, ticaret -%30', { orduArtis: 25, ticaret: -30 }],
  // Güneydoğu Asya ve Okyanusya
  ['Indonesia', 211000, 'Cakarta', 106.85, -6.21, 'Takımadalar', 'Ticaret +%10, petrol +%10', { ticaret: 10, petrol: 10 }],
  ['Malaysia', 23400, 'Kuala Lumpur', 101.69, 3.14, 'Boğaz Limanları', 'Ticaret +%20', { ticaret: 20 }],
  ['Thailand', 62900, 'Bangkok', 100.50, 13.76, 'Pirinç Ambarı', 'Gıda +%15', { gida: 15 }],
  ['Vietnam', 79900, 'Hanoi', 105.85, 21.03, 'Direniş Geleneği', 'Savunma +%20', { savunma: 20 }],
  ['Philippines', 77900, 'Manila', 120.98, 14.60, 'Ada Halkı', 'Nüfus artışı +%10', { nufusArtisi: 10 }],
  ['Myanmar', 46100, 'Rangun', 96.16, 16.87, 'Yakut Vadisi', 'Değerli maden +%15', { degerliMaden: 15 }],
  ['Australia', 19200, 'Kanberra', 149.13, -35.28, 'Maden Kıtası', 'Demir +%20, uranyum +%15', { demir: 20, uranyum: 15 }],
  ['New Zealand', 3900, 'Wellington', 174.78, -41.29, 'Uzak Ada', 'Mutluluk +%10', { mutluluk: 10 }],
  // Rusya ve Doğu Avrupa
  ['Russia', 146600, 'Moskova', 37.62, 55.76, 'Sonsuz Topraklar', 'Doğalgaz +%20, kendi topraklarında savunma +%10', { dogalgaz: 20, savunma: 10 }],
  ['Ukraine', 49200, 'Kiev', 30.52, 50.45, 'Avrupa Ambarı', 'Gıda +%20', { gida: 20 }],
  ['Belarus', 10000, 'Minsk', 27.56, 53.90, 'Sıkı Yönetim', 'İsyan riski -%15', { isyan: -15 }],
  ['Poland', 38300, 'Varşova', 21.01, 52.23, 'Ova Savunması', 'Savunma +%10, demir +%10', { savunma: 10, demir: 10 }],
  ['Romania', 22400, 'Bükreş', 26.10, 44.43, 'Karpat Kaynakları', 'Petrol +%10, inşaat malzemesi +%10', { petrol: 10, insaat: 10 }],
  ['Serbia', 7500, 'Belgrad', 20.46, 44.79, 'Balkan Yüreği', 'Ordu artışı +%10', { orduArtis: 10 }],
  ['Hungary', 10200, 'Budapeşte', 19.04, 47.50, 'Tuna Ovası', 'Gıda +%15', { gida: 15 }],
  ['Czechia', 10300, 'Prag', 14.42, 50.08, 'Sanayi Geleneği', 'Demir +%15', { demir: 15 }],
  ['Slovakia', 5400, 'Bratislava', 17.11, 48.15, 'Fabrika Hattı', 'Bina maliyeti -%10', { binaMaliyeti: -10 }],
  ['Croatia', 4400, 'Zagreb', 15.98, 45.81, 'Adriyatik Kıyısı', 'Ticaret +%15', { ticaret: 15 }],
  ['Bosnia and Herz.', 3800, 'Saraybosna', 18.41, 43.86, 'Dağ Vadileri', 'Savunma +%15', { savunma: 15 }],
  ['Albania', 3100, 'Tiran', 19.82, 41.33, 'Sığınaklar Ülkesi', 'Savunma +%20', { savunma: 20 }],
  ['Lithuania', 3500, 'Vilnius', 25.28, 54.69, 'Baltık Kapısı', 'Ticaret +%10', { ticaret: 10 }],
  ['Estonia', 1400, 'Tallinn', 24.75, 59.44, 'Dijital Devlet', 'Araştırma +%15', { arastirma: 15 }],
  // Batı ve Kuzey Avrupa
  ['Germany', 82200, 'Berlin', 13.40, 52.52, 'Mühendislik', 'Demir +%15, bina maliyeti -%10', { demir: 15, binaMaliyeti: -10 }],
  ['France', 60900, 'Paris', 2.35, 48.86, 'Nükleer Güç', 'Enerji +%20', { enerji: 20 }],
  ['United Kingdom', 58900, 'Londra', -0.13, 51.51, 'Eski İmparatorluk', 'Ticaret +%15, istihbarat +1', { ticaret: 15, istihbarat: 1 }],
  ['Italy', 56900, 'Roma', 12.50, 41.90, 'Zanaat Ustası', 'Değerli maden +%15', { degerliMaden: 15 }],
  ['Spain', 40500, 'Madrid', -3.70, 40.42, 'Güneş Ülkesi', 'Enerji +%10, gıda +%10', { enerji: 10, gida: 10 }],
  ['Portugal', 10300, 'Lizbon', -9.14, 38.72, 'Kâşifler', 'Ticaret +%15', { ticaret: 15 }],
  ['Netherlands', 15900, 'Amsterdam', 4.90, 52.37, 'Tüccar Cumhuriyeti', 'Ticaret +%25', { ticaret: 25 }],
  ['Belgium', 10300, 'Brüksel', 4.35, 50.85, 'Avrupa Merkezi', 'Ticaret +%10, mutluluk +%5', { ticaret: 10, mutluluk: 5 }],
  ['Switzerland', 7200, 'Bern', 7.45, 46.95, 'Tarafsız Kale', 'Savunma +%25', { savunma: 25 }],
  ['Austria', 8000, 'Viyana', 16.37, 48.21, 'Alp Barajları', 'Enerji +%15', { enerji: 15 }],
  ['Ireland', 3800, 'Dublin', -6.26, 53.35, 'Yeşil Ada', 'Vergi geliri +%15', { vergi: 15 }],
  ['Sweden', 8900, 'Stockholm', 18.07, 59.33, 'Refah Devleti', 'Mutluluk +%10, demir +%10', { mutluluk: 10, demir: 10 }],
  ['Norway', 4500, 'Oslo', 10.75, 59.91, 'Kuzey Denizi', 'Petrol +%20, enerji +%10', { petrol: 20, enerji: 10 }],
  ['Finland', 5200, 'Helsinki', 24.94, 60.17, 'Kış Savaşı', 'Savunma +%20', { savunma: 20 }],
  ['Denmark', 5300, 'Kopenhag', 12.57, 55.68, 'Rüzgar Ülkesi', 'Enerji +%15', { enerji: 15 }],
  // Kuzey ve Orta Amerika
  ['United States of America', 282000, 'Washington', -77.04, 38.91, 'Süper Güç', 'Saldırı +%10, araştırma +%10', { saldiri: 10, arastirma: 10 }],
  ['Canada', 30700, 'Ottawa', -75.70, 45.42, 'Kuzey Zenginliği', 'Uranyum +%20, petrol +%10', { uranyum: 20, petrol: 10 }],
  ['Mexico', 98900, 'Meksiko', -99.13, 19.43, 'Aztek Mirası', 'Petrol +%10, nüfus artışı +%5', { petrol: 10, nufusArtisi: 5 }],
  ['Cuba', 11100, 'Havana', -82.37, 23.11, 'Devrim Adası', 'İsyan riski -%20', { isyan: -20 }],
  // Güney Amerika
  ['Brazil', 175000, 'Brasilia', -47.88, -15.79, 'Amazon Zenginliği', 'Gıda +%15, demir +%10', { gida: 15, demir: 10 }],
  ['Argentina', 36900, 'Buenos Aires', -58.38, -34.60, 'Pampa', 'Gıda +%20', { gida: 20 }],
  ['Colombia', 40400, 'Bogota', -74.07, 4.71, 'Zümrüt Diyarı', 'Zümrüt ve değerli maden +%25', { degerliMaden: 25 }],
  ['Venezuela', 24400, 'Karakas', -66.90, 10.48, 'Petrol Denizi', 'Petrol +%30', { petrol: 30 }],
  ['Peru', 26000, 'Lima', -77.04, -12.05, 'And Madenleri', 'Değerli maden +%15', { degerliMaden: 15 }],
  ['Chile', 15400, 'Santiago', -70.67, -33.45, 'Bakır Kuşağı', 'İnşaat malzemesi +%15, demir +%10', { insaat: 15, demir: 10 }],
  ['Bolivia', 8400, 'La Paz', -68.15, -16.50, 'Yüksek Yayla', 'Nadir element +%20', { nadirElement: 20 }],
  ['Ecuador', 12600, 'Kito', -78.47, -0.18, 'Ekvator Kuşağı', 'Gıda +%10, petrol +%10', { gida: 10, petrol: 10 }],
  ['Paraguay', 5300, 'Asunción', -57.58, -25.26, 'Dev Barajlar', 'Enerji +%25', { enerji: 25 }],
  ['Uruguay', 3300, 'Montevideo', -56.16, -34.90, 'Sığır Ülkesi', 'Gıda +%15', { gida: 15 }],
  // Kuzey Afrika
  ['Algeria', 31000, 'Cezayir', 3.06, 36.75, 'Sahra Gazı', 'Doğalgaz +%25', { dogalgaz: 25 }],
  ['Morocco', 28800, 'Rabat', -6.84, 34.02, 'Boğaz Bekçisi', 'Ticaret +%10, inşaat malzemesi +%10', { ticaret: 10, insaat: 10 }],
  ['Tunisia', 9600, 'Tunus', 10.18, 36.81, 'Kartaca', 'Ticaret +%15', { ticaret: 15 }],
  ['Libya', 5300, 'Trablus', 13.19, 32.89, 'Çöl Petrolü', 'Petrol +%25', { petrol: 25 }],
  ['Sudan', 34000, 'Hartum', 32.56, 15.50, 'İki Nil', 'Gıda +%10, petrol +%10', { gida: 10, petrol: 10 }],
  // Sahra altı Afrika
  ['Ethiopia', 66000, 'Addis Ababa', 38.75, 9.03, 'Fethedilmemiş', 'Savunma +%25', { savunma: 25 }],
  ['Kenya', 31000, 'Nairobi', 36.82, -1.29, 'Doğu Afrika Kapısı', 'Ticaret +%15', { ticaret: 15 }],
  ['Tanzania', 34000, 'Dodoma', 35.74, -6.16, 'Büyük Göller', 'Gıda +%10, değerli maden +%10', { gida: 10, degerliMaden: 10 }],
  ['Nigeria', 122000, 'Abuja', 7.40, 9.08, 'Afrika Devi', 'Petrol +%20, nüfus artışı +%5', { petrol: 20, nufusArtisi: 5 }],
  ['Ghana', 19000, 'Akra', -0.19, 5.60, 'Altın Sahili', 'Vergi geliri +%15', { vergi: 15 }],
  ["Côte d'Ivoire", 16500, 'Yamusukro', -5.28, 6.82, 'Kakao Tarlaları', 'Gıda +%15', { gida: 15 }],
  ['Cameroon', 15500, 'Yaunde', 11.50, 3.87, 'Küçük Afrika', 'Ticaret +%10, gıda +%10', { ticaret: 10, gida: 10 }],
  ['Dem. Rep. Congo', 47000, 'Kinşasa', 15.27, -4.44, 'Maden Kalbi', 'Nadir element +%25, elmas +%15', { nadirElement: 25, degerliMaden: 15 }],
  ['Angola', 16400, 'Luanda', 13.23, -8.84, 'Kıyı Petrolü', 'Petrol +%20', { petrol: 20 }],
  ['South Africa', 44000, 'Pretorya', 28.19, -25.75, 'Platin ve Elmas', 'Değerli maden +%25', { degerliMaden: 25 }],
];

export const OYNANABILIR_ULKELER: OynanabilirUlke[] = S.map(([anahtar, nufusBin, ad, lon, lat, ozAd, aciklama, etkiler]) => ({
  anahtar, nufusBin, baskent: { ad, lon, lat }, ozellik: { ad: ozAd, aciklama, etkiler },
}));

export const OYNANABILIR = Object.fromEntries(OYNANABILIR_ULKELER.map(u => [u.anahtar, u])) as Record<string, OynanabilirUlke>;
