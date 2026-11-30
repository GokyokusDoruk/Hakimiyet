// Dünya haritasını eyaletlere bölüp JSON veri dosyasına yazar (TASARIM v0.6).
// Kullanım: node araclar/harita-olustur.mjs src/veri/harita.json
import fs from 'node:fs';
import * as topojson from 'topojson-client';
import { geoMercator, geoPath, geoArea } from 'd3-geo';
import { Delaunay } from 'd3-delaunay';
import pc from 'polygon-clipping';

const OUT = process.argv[2];
const topo = JSON.parse(fs.readFileSync(new URL('../node_modules/world-atlas/countries-50m.json', import.meta.url)));
const fc = topojson.feature(topo, topo.objects.countries);

// ---- Projeksiyon (Mercator, 83K–56G arası) ----
const W = 2000;
const proj = geoMercator().scale(W / (2 * Math.PI)).translate([W / 2, 0]);
const yTop = proj([0, 83])[1], yBot = proj([0, -56])[1];
proj.translate([W / 2, -yTop]);
const H = Math.round(yBot - yTop);

// ---- Türkçe isimler ve kültür grupları ----
const TR = {"Turkey":"Türkiye","Greece":"Yunanistan","Bulgaria":"Bulgaristan","Georgia":"Gürcistan","Armenia":"Ermenistan","Azerbaijan":"Azerbaycan","Iran":"İran","Iraq":"Irak","Syria":"Suriye","Lebanon":"Lübnan","Israel":"İsrail","Palestine":"Filistin","Jordan":"Ürdün","Saudi Arabia":"Suudi Arabistan","Yemen":"Yemen","Oman":"Umman","United Arab Emirates":"BAE","Qatar":"Katar","Kuwait":"Kuveyt","Egypt":"Mısır","Libya":"Libya","Tunisia":"Tunus","Algeria":"Cezayir","Morocco":"Fas","W. Sahara":"Batı Sahra","Sudan":"Sudan","S. Sudan":"Güney Sudan","Ethiopia":"Etiyopya","Eritrea":"Eritre","Somalia":"Somali","Somaliland":"Somaliland","Kenya":"Kenya","Tanzania":"Tanzanya","Uganda":"Uganda","Rwanda":"Ruanda","Burundi":"Burundi","Dem. Rep. Congo":"Kongo DC","Congo":"Kongo","Gabon":"Gabon","Cameroon":"Kamerun","Nigeria":"Nijerya","Niger":"Nijer","Chad":"Çad","Mali":"Mali","Mauritania":"Moritanya","Senegal":"Senegal","Guinea":"Gine","Côte d'Ivoire":"Fildişi Sahili","Ghana":"Gana","Burkina Faso":"Burkina Faso","Benin":"Benin","Togo":"Togo","Liberia":"Liberya","Sierra Leone":"Sierra Leone","Central African Rep.":"Orta Afrika","Angola":"Angola","Zambia":"Zambiya","Zimbabwe":"Zimbabve","Mozambique":"Mozambik","Malawi":"Malavi","Madagascar":"Madagaskar","Namibia":"Namibya","Botswana":"Botsvana","South Africa":"Güney Afrika","Russia":"Rusya","Ukraine":"Ukrayna","Belarus":"Belarus","Poland":"Polonya","Germany":"Almanya","France":"Fransa","Spain":"İspanya","Portugal":"Portekiz","Italy":"İtalya","United Kingdom":"Birleşik Krallık","Ireland":"İrlanda","Netherlands":"Hollanda","Belgium":"Belçika","Switzerland":"İsviçre","Austria":"Avusturya","Czechia":"Çekya","Slovakia":"Slovakya","Hungary":"Macaristan","Romania":"Romanya","Moldova":"Moldova","Serbia":"Sırbistan","Croatia":"Hırvatistan","Bosnia and Herz.":"Bosna-Hersek","Slovenia":"Slovenya","Montenegro":"Karadağ","Albania":"Arnavutluk","Macedonia":"K. Makedonya","North Macedonia":"K. Makedonya","Kosovo":"Kosova","Denmark":"Danimarka","Norway":"Norveç","Sweden":"İsveç","Finland":"Finlandiya","Estonia":"Estonya","Latvia":"Letonya","Lithuania":"Litvanya","Iceland":"İzlanda","Kazakhstan":"Kazakistan","Uzbekistan":"Özbekistan","Turkmenistan":"Türkmenistan","Kyrgyzstan":"Kırgızistan","Tajikistan":"Tacikistan","Afghanistan":"Afganistan","Pakistan":"Pakistan","India":"Hindistan","Nepal":"Nepal","Bangladesh":"Bangladeş","Sri Lanka":"Sri Lanka","Myanmar":"Myanmar","Thailand":"Tayland","Laos":"Laos","Vietnam":"Vietnam","Cambodia":"Kamboçya","Malaysia":"Malezya","Indonesia":"Endonezya","Philippines":"Filipinler","China":"Çin","Mongolia":"Moğolistan","North Korea":"Kuzey Kore","South Korea":"Güney Kore","Japan":"Japonya","Taiwan":"Tayvan","Australia":"Avustralya","New Zealand":"Yeni Zelanda","Papua New Guinea":"Papua Yeni Gine","United States of America":"ABD","Canada":"Kanada","Mexico":"Meksika","Guatemala":"Guatemala","Honduras":"Honduras","Nicaragua":"Nikaragua","Cuba":"Küba","Colombia":"Kolombiya","Venezuela":"Venezuela","Ecuador":"Ekvador","Peru":"Peru","Bolivia":"Bolivya","Chile":"Şili","Argentina":"Arjantin","Uruguay":"Uruguay","Paraguay":"Paraguay","Brazil":"Brezilya","Greenland":"Grönland","Cyprus":"Kıbrıs","N. Cyprus":"K. Kıbrıs"};
const CULT = {
  'Türk':['Turkey','Azerbaijan','Kazakhstan','Uzbekistan','Turkmenistan','Kyrgyzstan','N. Cyprus'],
  'Arap':['Iraq','Syria','Lebanon','Jordan','Saudi Arabia','Yemen','Oman','United Arab Emirates','Qatar','Kuwait','Egypt','Libya','Tunisia','Algeria','Morocco','W. Sahara','Sudan','Mauritania','Palestine','Israel'],
  'Fars':['Iran','Afghanistan','Tajikistan','Pakistan'],
  'Slav':['Russia','Ukraine','Belarus','Poland','Czechia','Slovakia','Serbia','Croatia','Bosnia and Herz.','Slovenia','Montenegro','Bulgaria','Macedonia','North Macedonia'],
  'Balkan':['Greece','Albania','Kosovo','Romania','Moldova','Cyprus'],
  'Kafkas':['Georgia','Armenia'],
  'Germen':['Germany','Austria','Switzerland','Netherlands','Belgium','Denmark','Norway','Sweden','Iceland','Finland','Estonia','Latvia','Lithuania','Hungary','Greenland'],
  'Latin':['France','Spain','Portugal','Italy'],
  'Anglo':['United Kingdom','Ireland','Australia','New Zealand'],
  'Kuzey Amerika':['United States of America','Canada'],
  'Hispanik':['Mexico','Guatemala','Honduras','Nicaragua','Cuba','Colombia','Venezuela','Ecuador','Peru','Bolivia','Chile','Argentina','Uruguay','Paraguay','El Salvador','Costa Rica','Panama','Dominican Rep.'],
  'Brezilya':['Brazil'],
  'Çin':['China','Mongolia','Taiwan'],
  'Hint':['India','Nepal','Bangladesh','Sri Lanka','Bhutan'],
  'Japon-Kore':['Japan','South Korea','North Korea'],
  'Güneydoğu Asya':['Myanmar','Thailand','Laos','Vietnam','Cambodia','Malaysia','Indonesia','Philippines','Papua New Guinea','Timor-Leste'],
  'Doğu-Güney Afrika':['Ethiopia','Eritrea','Somalia','Somaliland','Kenya','Tanzania','Uganda','Rwanda','Burundi','S. Sudan','Zambia','Zimbabwe','Mozambique','Malawi','Madagascar','Namibia','Botswana','South Africa','Angola','Lesotho','eSwatini','Djibouti'],
};
const cultureOf = n => { for (const k in CULT) if (CULT[k].includes(n)) return k; return 'Batı-Orta Afrika'; };

// ---- Eyalet sayıları (TASARIM v0.6) ----
const FIXED_K = {'Russia':10,'United States of America':8,'China':8,'Canada':6,'Brazil':6,'Australia':6,'India':6,
  'Turkey':3,'Iran':3,'France':3,'Germany':3,'Egypt':3,'Mexico':4,
  'Poland':2,'Italy':3,'Spain':2,'United Kingdom':3,'Finland':2,'Saudi Arabia':2,'Romania':2,'Portugal':2,'Greenland':2,'Greece':2};
// Ülke bölündükten sonra ikiye bölünecek eyaletler: [ülke, (boylam, enlem) => bölünsün mü]
const SUBSPLIT = [
  ['China', (lon, lat) => lat < 27],                           // Güney Çin 2
];
// Bu ülkeler k-ortalamayla değil, BOLGE listesindeki isimli merkez noktalarına göre bölünür (her nokta bir eyalet).
// Merkatör'de kuzey adaları çok büyük göründüğü için k-ortalama bu ülkelerde eyaletleri Kuzey Kutbu adalarına harcıyordu.
const TOHUMLU = new Set(['Russia', 'Canada']);
const MERGE = {'Luxembourg':'Belgium','Andorra':'Spain','Monaco':'France','San Marino':'Italy','Vatican':'Italy','Liechtenstein':'Switzerland',
  'Palestine':'Israel','Kosovo':'Serbia','Somaliland':'Somalia','N. Cyprus':'Cyprus','W. Sahara':'Morocco','Bahrain':'Saudi Arabia','Singapore':'Malaysia','Brunei':'Malaysia'};

// Bölge isimleri: her parçaya en yakın isim verilir (boylam, enlem). Listede olmayan ülkelerde yöne göre isim.
const BOLGE = {
  'Greece':[['Atina ve Mora',22.5,37.8],['Selanik ve Makedonya',23,40.5]],
  'Greenland':[['Kuzey Grönland',-40,80],['Güney Grönland',-42,70]],
  'Turkey':[['Marmara ve Ege',28,39.6],['İç Anadolu',33.5,39],['Doğu Anadolu',41,39]],
  'Russia':[['Moskova',38,56],['Smolensk',32.5,54.5],['St. Petersburg',31,59.5],['Arhangelsk',42,64.5],['Volga',45.5,52],['Kuzey Kafkasya',43,44.5],['Rostov',40.5,48.5],
    ['Kazan',50,56],['Komi',56,64],['Ural',60,57],['Batı Sibirya',73,61],['Novosibirsk',82,55],['Krasnoyarsk',93,56],['Evenkiya',100,64.5],['Taymır',95,72],
    ['İrkutsk',106,55],['Yakutistan',125,64],['Uzak Doğu',134,48],['Magadan',150,63],['Kamçatka',160,57],['Çukotka',172,67]],
  'United States of America':[['Kuzeydoğu ABD',-74,41],['Güneydoğu ABD',-84,33],['Ortabatı',-89,42],['Teksas',-99,31],['Dağlık Batı',-108,42],['Kaliforniya',-120,37],['Pasifik Kuzeybatı',-121,46],['Alaska',-150,63]],
  'China':[['Pekin',116,40],['Şanghay',120,31],['Guangdong',113,23],['Yunnan',101,25],['Guangxi',108,23.5],['Siçuan',104,30],['Tibet',88,31],['Sincan',85,42],['İç Moğolistan',111,42],['Mançurya',126,45],['Gansu',100,37]],
  'Canada':[['Ontario',-82,47],['Quebec',-71,51],['Atlantik Kanada',-63,46],['Labrador',-62,55],['Manitoba',-97,55],['Saskatchewan',-106,54],['Alberta',-114.5,54],
    ['Britanya Kolumbiyası',-124,53],['Yukon',-136,64],['Mackenzie',-127,67],['Kuzeybatı Toprakları',-114,63],['Nunavut',-93,66],['Kutup Adaları',-95,76]],
  'Brazil':[['São Paulo',-47,-22],['Minas Gerais',-44,-18],['Bahia',-40,-10],['Amazonas',-63,-4],['Mato Grosso',-55,-13],['Rio Grande do Sul',-53,-29],['Pará',-52,-4]],
  'Australia':[['Yeni Güney Galler',147,-32],['Victoria',144,-37],['Queensland',145,-21],['Batı Avustralya',120,-26],['Kuzey Bölgesi',133,-19],['Güney Avustralya',136,-30],['Tazmanya',146,-42]],
  'India':[['Delhi',77,28.6],['Maharaştra',75,19],['Batı Bengal',88,23],['Tamil Nadu',79,11],['Gucarat',71,22.5],['Assam',93,26],['Karnataka',76,14],['Uttar Pradeş',81,27],['Madya Pradeş',78,23],['Racastan',73,27]],
  'Iran':[['Tebriz',46.3,38],['Tahran',51.4,35.7],['Horasan',59,34],['Fars',52,29.5],['Huzistan',49,31]],
  'France':[['Paris',2.3,48.9],['Lyon',4.8,45.7],['Bordeaux',-0.6,44.8],['Bretanya',-2.8,48.2],['Marsilya',5.4,43.3]],
  'Germany':[['Berlin',13.4,52.5],['Bavyera',11.6,48.1],['Ren',7,50.9],['Hamburg',10,53.5]],
  'Egypt':[['Kahire',31.2,30],['İskenderiye',29.9,31.2],['Yukarı Mısır',32.9,24],['Batı Çölü',27,26]],
  'Mexico':[['Meksiko',-99.1,19.4],['Monterrey',-100.3,25.7],['Chihuahua',-106,28.6],['Yucatán',-89,20.5],['Guadalajara',-103.3,20.7],['Baja Kaliforniya',-115,30]],
  'Poland':[['Varşova',21,52.2],['Krakov',19.9,50],['Poznan',16.9,52.4],['Gdansk',18.6,54.3]],
  'Italy':[['Milano',9.2,45.5],['Roma',12.5,41.9],['Napoli',14.3,40.8],['Sicilya',14,37.5],['Sardinya',9,40]],
  'Spain':[['Madrid',-3.7,40.4],['Barselona',2.2,41.4],['Endülüs',-4.5,37.5],['Galiçya',-8,42.8]],
  'United Kingdom':[['Londra',-0.1,51.5],['İskoçya',-4,56.5],['Kuzey İngiltere',-2,54],['Kuzey İrlanda',-6.5,54.6]],
  'Finland':[['Helsinki',25,60.2],['Laponya',26,67.5]],
  'Saudi Arabia':[['Riyad',46.7,24.7],['Hicaz',39.8,21.4],['Doğu Arabistan',49.5,26.4]],
  'Romania':[['Bükreş',26.1,44.4],['Transilvanya',24,46.5],['Moldova Bölgesi',27,47]],
  'Portugal':[['Lizbon',-9.1,38.7],['Porto',-8.6,41.1]],
  'Kazakhstan':[['Astana',71.4,51.2],['Almatı',76.9,43.2],['Aktöbe',57,50],['Atırav',51.9,47.1],['Karaganda',73,48]],
  'Argentina':[['Buenos Aires',-58.4,-34.6],['Patagonya',-68,-45],['Córdoba',-64.2,-31.4],['Kuzey Arjantin',-65,-25]],
  'Algeria':[['Cezayir',3,36.7],['Vahran',-0.6,35.7],['Konstantin',6.6,36.4],['Sahra',3,28],['Tamanrasset',5.5,22.8]],
  'Dem. Rep. Congo':[['Kinşasa',15.3,-4.3],['Katanga',27,-10],['Kivu',28.5,-2],['Kisangani',25,0.5]],
};

// ---- Kaynaklar (TASARIM v0.6: eyalet başına 1–3, gıda doğal kaynak değil, kömür yok, uranyum var) ----
const KAYNAK = ['İnşaat Malzemeleri','Demir','Petrol','Doğalgaz','Uranyum','Platin','Zümrüt','Elmas','Nadir Element'];
const TABAN = {'İnşaat Malzemeleri':30,'Demir':16,'Petrol':8,'Doğalgaz':8,'Uranyum':3,'Platin':3,'Zümrüt':2,'Elmas':2,'Nadir Element':3};
const ULKE_KAYNAK = { // gerçek dünyaya kabaca uygun ağırlık artışları
  'Petrol':['Saudi Arabia','Iraq','Iran','Russia','United States of America','Venezuela','Kuwait','United Arab Emirates','Nigeria','Libya','Kazakhstan','Canada','Norway','Angola','Algeria','Qatar','Oman','Azerbaijan','Mexico','Brazil'],
  'Doğalgaz':['Russia','Iran','Qatar','Turkmenistan','Algeria','United States of America','Norway','Netherlands','Egypt','Uzbekistan','Azerbaijan','Australia','Malaysia','Indonesia','Saudi Arabia'],
  'Uranyum':['Kazakhstan','Canada','Australia','Namibia','Niger','Russia','Uzbekistan','United States of America','Ukraine','South Africa','China','Mongolia'],
  'Elmas':['Botswana','Russia','Dem. Rep. Congo','Australia','Canada','South Africa','Angola','Namibia','Sierra Leone','Zimbabwe'],
  'Zümrüt':['Colombia','Zambia','Brazil','Afghanistan','Zimbabwe','Madagascar','Ethiopia','Pakistan','India'],
  'Platin':['South Africa','Russia','Zimbabwe','Canada','United States of America','Finland'],
  'Nadir Element':['China','United States of America','Australia','Myanmar','Brazil','India','Russia','Vietnam','Madagascar','Greenland'],
  'Demir':['Australia','Brazil','China','India','Russia','Ukraine','Canada','Sweden','Kazakhstan','Iran','South Africa','Turkey','Mauritania','Chile'],
};
function rngFor(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
function kaynakSec(p) {
  const r = rngFor(p.id + 7);
  const w = { ...TABAN };
  for (const [k, list] of Object.entries(ULKE_KAYNAK)) if (list.includes(p.c)) w[k] += 22;
  const n = (x => x < .2 ? 1 : x < .65 ? 2 : 3)(r());
  const out = [];
  while (out.length < n) {
    const tot = KAYNAK.filter(k => !out.includes(k)).reduce((s, k) => s + w[k], 0);
    let x = r() * tot;
    for (const k of KAYNAK) { if (out.includes(k)) continue; x -= w[k]; if (x <= 0) { out.push(k); break; } }
  }
  return out;
}

// ---- Geometri yardımcıları ----
function rings(feature) {
  const out = []; let cur = null;
  const ctx = { beginPath(){}, moveTo(x,y){ cur=[[x,y]]; out.push(cur); }, lineTo(x,y){ cur.push([x,y]); }, closePath(){ if(cur&&cur.length) cur.push(cur[0].slice()); }, arc(){} };
  geoPath(proj, ctx)(feature);
  return out.filter(r => r.length >= 4).map(r => { if (r[0][0]!==r[r.length-1][0]||r[0][1]!==r[r.length-1][1]) r.push(r[0].slice()); return r; });
}
const ringArea = r => { let a=0; for(let i=0;i<r.length-1;i++) a+=r[i][0]*r[i+1][1]-r[i+1][0]*r[i][1]; return a/2; };
const mpArea = mp => mp.reduce((s,poly)=>s+Math.abs(ringArea(poly[0]))-poly.slice(1).reduce((t,h)=>t+Math.abs(ringArea(h)),0),0);
function pip(pt, mp){ let inside=false; for(const poly of mp) for(const r of poly){ for(let i=0,j=r.length-1;i<r.length;j=i++){ const [xi,yi]=r[i],[xj,yj]=r[j]; if(((yi>pt[1])!==(yj>pt[1])) && pt[0]<(xj-xi)*(pt[1]-yi)/(yj-yi)+xi) inside=!inside; } } return inside; }
function bbox(mp){ let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9; for(const p of mp) for(const r of p) for(const [x,y] of r){ if(x<x0)x0=x; if(y<y0)y0=y; if(x>x1)x1=x; if(y>y1)y1=y; } return [x0,y0,x1,y1]; }
function centroid(mp){ // en büyük parçanın ağırlık merkezi
  let best=null,ba=-1; for(const p of mp){ const a=Math.abs(ringArea(p[0])); if(a>ba){ba=a;best=p[0];} }
  let cx=0,cy=0,A=0; for(let i=0;i<best.length-1;i++){ const f=best[i][0]*best[i+1][1]-best[i+1][0]*best[i][1]; cx+=(best[i][0]+best[i+1][0])*f; cy+=(best[i][1]+best[i+1][1])*f; A+=f; }
  A/=2; return [cx/(6*A), cy/(6*A)];
}
function toPath(mp, esik = 0.5){
  let d=''; for(const poly of mp) for(const r of poly){ let last=null, seg='';
    for(const [x,y] of r){ if(last && Math.hypot(x-last[0],y-last[1])<esik) continue; seg+=(seg?'L':'M')+x.toFixed(1)+','+y.toFixed(1); last=[x,y]; }
    d+=seg+'Z'; } return d;
}
/** Çokgeni k parçaya böler (içinden alınan örnek noktalarda k-ortalamalar + Voronoi). */
function bol(mp, k) {
  if (k <= 1) return [mp];
  const [x0,y0,x1,y1] = bbox(mp); const step = Math.sqrt(mpArea(mp) / 600); const pts = [];
  for (let x = x0; x <= x1; x += step) for (let y = y0; y <= y1; y += step) if (pip([x,y], mp)) pts.push([x,y]);
  if (pts.length < k) return [mp];
  let seeds = [pts[0]];
  while (seeds.length < k) { let best=null,bd=-1; for(const p of pts){ const d=Math.min(...seeds.map(s=>(s[0]-p[0])**2+(s[1]-p[1])**2)); if(d>bd){bd=d;best=p;} } seeds.push(best); }
  for (let it = 0; it < 25; it++) {
    const sum = seeds.map(() => [0,0,0]);
    for (const p of pts) { let bi=0,bd=1e18; seeds.forEach((s,i)=>{const d=(s[0]-p[0])**2+(s[1]-p[1])**2; if(d<bd){bd=d;bi=i;}}); sum[bi][0]+=p[0]; sum[bi][1]+=p[1]; sum[bi][2]++; }
    seeds = sum.map((s,i) => s[2] ? [s[0]/s[2], s[1]/s[2]] : seeds[i]);
  }
  const vor = Delaunay.from(seeds).voronoi([x0-5, y0-5, x1+5, y1+5]);
  const parts = [];
  seeds.forEach((_, i) => { const cell = vor.cellPolygon(i); if (!cell) return; const p = pc.intersection(mp, [cell]); if (p.length) parts.push(p); });
  return parts;
}
const lonlat = mp => proj.invert(centroid(mp));

/** Ülkeyi isimli noktaların Voronoi hücrelerine böler. Tarih değiştirme çizgisi için noktalar ±W kaydırılarak da eklenir. */
function tohumlaBol(mp, etiketler) {
  const n = etiketler.length;
  const noktalar = etiketler.map(([, lon, lat]) => proj([lon, lat]));
  const hepsi = [...noktalar, ...noktalar.map(([x, y]) => [x - W, y]), ...noktalar.map(([x, y]) => [x + W, y])];
  const [x0, y0, x1, y1] = bbox(mp);
  const vor = Delaunay.from(hepsi).voronoi([Math.min(x0, -W) - 5, y0 - 5, Math.max(x1, 2 * W) + 5, y1 + 5]);
  const parcalar = etiketler.map(() => []);
  hepsi.forEach((_, i) => { const cell = vor.cellPolygon(i); if (!cell) return; const p = pc.intersection(mp, [cell]); if (p.length) parcalar[i % n].push(p); });
  return parcalar.map((ps, i) => ({ name: etiketler[i][0], mp: ps.length ? pc.union(...ps) : [] })).filter(p => p.mp.length);
}

// ---- Ülkeleri topla, küçükleri birleştir ----
const countries = {};
for (const f of fc.features) {
  const n = f.properties.name; if (n === 'Antarctica' || n === 'Fr. S. Antarctic Lands') continue;
  const key = MERGE[n] || n;
  const rs = rings(f); if (!rs.length) continue;
  const mp = pc.xor(...rs.map(r => [r]));
  const km2 = geoArea(f) * 6371 * 6371;
  if (!countries[key]) countries[key] = { mp: [], km2: 0 };
  countries[key].mp = countries[key].mp.length ? pc.union(countries[key].mp, mp) : mp;
  countries[key].km2 += km2;
}

// ---- Eyaletlere böl, isimlendir ----
const provinces = [];
const DIRS = ['Doğu','Kuzeydoğu','Kuzey','Kuzeybatı','Batı','Güneybatı','Güney','Güneydoğu'];
for (const [n, c] of Object.entries(countries)) {
  const k = FIXED_K[n] ?? (c.km2 > 2e6 ? 4 : c.km2 > 9e5 ? 3 : c.km2 > 3.5e5 ? 2 : 1);
  const trName = TR[n] || n;
  if (TOHUMLU.has(n)) { for (const p of tohumlaBol(c.mp, BOLGE[n])) provinces.push({ c: n, name: p.name, mp: p.mp }); continue; }
  let parts = bol(c.mp, k);
  for (const [ulke, kosul] of SUBSPLIT) if (ulke === n) parts = parts.flatMap(p => { const [lo, la] = lonlat(p); return kosul(lo, la) ? bol(p, 2) : [p]; });
  if (parts.length === 1) { provinces.push({ c: n, name: trName, mp: parts[0] }); continue; }
  // isim: önce bölge listesinden en yakın eşleşme (açgözlü), kalanlara yön
  const names = new Array(parts.length).fill(null);
  const labels = BOLGE[n] || [];
  const ll = parts.map(lonlat);
  const pairs = [];
  ll.forEach((p, i) => labels.forEach((l, j) => pairs.push([Math.hypot((p[0]-l[1]) * Math.cos(p[1]*Math.PI/180), p[1]-l[2]), i, j])));
  pairs.sort((a, b) => a[0] - b[0]);
  const usedL = new Set();
  for (const [, i, j] of pairs) if (!names[i] && !usedL.has(j)) { names[i] = labels[j][0]; usedL.add(j); }
  const cc = centroid(c.mp); const step = Math.sqrt(mpArea(c.mp) / 600); const used = {};
  parts.forEach((p, i) => {
    if (!names[i]) {
      const [sx, sy] = centroid(p); const dx = sx-cc[0], dy = sy-cc[1];
      const dir = Math.hypot(dx,dy) < step * 2.2 ? 'Orta' : DIRS[(Math.round(Math.atan2(-dy, dx) / (Math.PI/4)) + 8) % 8];
      used[dir] = (used[dir]||0) + 1; names[i] = dir + ' ' + trName + (used[dir] > 1 ? ' ' + used[dir] : '');
    }
    provinces.push({ c: n, name: names[i], mp: p });
  });
}

// ---- Kaynakları dağıt; ülkeye özgü kaynak en az bir eyalette bulunsun ----
provinces.forEach((p, i) => { p.id = i; p.res = kaynakSec(p); });
for (const [k, list] of Object.entries(ULKE_KAYNAK)) for (const u of list) {
  const ps = provinces.filter(p => p.c === u); if (!ps.length || ps.some(p => p.res.includes(k))) continue;
  const hedef = ps.reduce((a, b) => (b.res.length < a.res.length ? b : a));
  if (hedef.res.length < 3) hedef.res.push(k); else hedef.res[2] = k;
}

// ---- Komşuluk (ortak köşe noktaları) ----
const grid = new Map(); const G = 1.5;
provinces.forEach((p, i) => { p.id = i; for (const poly of p.mp) for (const r of poly) for (const [x,y] of r) { const key = Math.floor(x/G)+','+Math.floor(y/G); if(!grid.has(key)) grid.set(key,new Set()); grid.get(key).add(i); } });
const adj = provinces.map(() => new Set());
for (const set of grid.values()) if (set.size > 1) for (const a of set) for (const b of set) if (a !== b) adj[a].add(b);

// ---- Deniz geçişleri ----
const SEA = [['United Kingdom','France'],['United Kingdom','Ireland'],['Spain','Morocco'],['Italy','Tunisia'],['Japan','South Korea'],['Japan','Russia'],['Taiwan','China'],['Philippines','Taiwan'],
  ['Philippines','Malaysia'],['Indonesia','Malaysia'],['Indonesia','Australia'],['Papua New Guinea','Australia'],['New Zealand','Australia'],['Sri Lanka','India'],['Madagascar','Mozambique'],
  ['United States of America','Russia'],['United States of America','Cuba'],['Denmark','Sweden'],['Denmark','Norway'],['Finland','Estonia'],['Cyprus','Turkey'],['Iceland','United Kingdom'],
  ['Greenland','Canada'],['Iceland','Greenland'],['Saudi Arabia','Egypt'],['Yemen','Djibouti'],['Iran','United Arab Emirates'],['Greece','Italy'],['Sweden','Finland'],['Japan','China']];
const sea = [];
for (const [a, b] of SEA) {
  const A = provinces.filter(p => p.c === a), B = provinces.filter(p => p.c === b); if (!A.length || !B.length) { console.warn('deniz bağlantısı atlandı:', a, b); continue; }
  let best = null, bd = 1e18;
  for (const p of A) for (const q of B) { const pc1 = centroid(p.mp), qc = centroid(q.mp); const d = (pc1[0]-qc[0])**2 + (pc1[1]-qc[1])**2; if (d < bd) { bd = d; best = [p.id, q.id]; } }
  if (!adj[best[0]].has(best[1])) { sea.push(best); adj[best[0]].add(best[1]); adj[best[1]].add(best[0]); }
}

// ---- Yaz ----
const out = {
  kaynak: 'Natural Earth (kamu malı), world-atlas paketiyle; araclar/harita-olustur.mjs ile üretildi',
  genislik: W, yukseklik: H,
  ulkeler: Object.fromEntries(Object.entries(countries).map(([n, c]) => [n, { ad: TR[n] || n, kultur: cultureOf(n), km2: Math.round(c.km2), sinir: toPath(c.mp, 2) }])),
  eyaletler: provinces.map(p => { const [x, y] = centroid(p.mp); const [lon, lat] = proj.invert([x, y]);
    return { id: p.id, ulke: p.c, ad: p.name, yol: toPath(p.mp), x: +x.toFixed(1), y: +y.toFixed(1), lon: +lon.toFixed(2), lat: +lat.toFixed(2), alan: Math.round(mpArea(p.mp)), kaynaklar: p.res }; }),
  komsu: adj.map(s => [...s].sort((a, b) => a - b)),
  deniz: sea,
};
fs.writeFileSync(OUT, JSON.stringify(out));
console.log('ülke:', Object.keys(countries).length, 'eyalet:', provinces.length, 'deniz:', sea.length, 'boyut KB:', Math.round(fs.statSync(OUT).size / 1024));
