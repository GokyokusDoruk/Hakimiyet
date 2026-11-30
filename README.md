# Hâkimiyet

Gerçek dünya haritasında oynanan, tur bazlı büyük strateji oyunu. 2000 yılında başlar, bir tur bir aydır. Fethettiğin toprakları asimile etmeden tutamazsın.

- Tasarım: [docs/TASARIM.md](docs/TASARIM.md)
- Görevler: [docs/GOREVLER.md](docs/GOREVLER.md)
- Tıklanabilir ekran taslağı: `taslak/ekran-taslagi.html` (bir yerel sunucuyla açılmalı, aşağıya bakın)

## Geliştirme

Gerekenler: Node.js 20 veya üstü.

```powershell
npm install
npm run dev
```

Tarayıcıda `http://localhost:5173` açılır. Telefon görünümü için tarayıcının geliştirici araçlarında mobil cihaz modunu seçin.

| Komut | Ne yapar |
|---|---|
| `npm run dev` | Geliştirme sunucusu |
| `npm test` | Testleri bir kez çalıştırır |
| `npm run test:izle` | Testleri her değişiklikte çalıştırır |
| `npm run tip` | TypeScript tip denetimi |
| `npm run build` | Yayın derlemesi (`dist/`) |
| `npm run harita` | Dünya haritasını eyaletlere bölüp veri dosyasını üretir |

Taslağı açmak için: `npm run dev` çalışırken `http://localhost:5173/taslak/ekran-taslagi.html`.

## Klasörler

| Klasör | İçerik |
|---|---|
| `src/oyun` | Oyun kuralları (arayüzden bağımsız, testli) |
| `src/arayuz` | Ekranlar, harita görünümü, stiller |
| `src/veri` | Sabit tablolar ve harita verisi |
| `araclar` | Harita üretme gibi geliştirme araçları |
| `docs` | Tasarım ve görev belgeleri |
| `taslak` | Tasarım aşamasındaki tıklanabilir ekran taslağı |

## Harita verisi

Sınırlar [Natural Earth](https://www.naturalearthdata.com/) verisinden (kamu malı) `world-atlas` paketiyle alınır.

## Yayın (Cloudflare Pages)

`main` dalı Cloudflare Pages ile `hakimiyet.dorukplays.com` adresine yayınlanır.

- Derleme komutu: `npm run build`
- Çıktı klasörü: `dist`
- Node sürümü: `.nvmrc` (20)

## Krediler

- Asker 3D modeli: "Character Soldier", Quaternius, CC0 (kamu malı). `public/modeller/asker.glb`.
