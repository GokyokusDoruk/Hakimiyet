/**
 * 3D ordu katmanı (G24): yürüyen orduların üstünde, eyaletten eyalete yürüyen küçük asker modeli.
 * Model: "Character Soldier", Quaternius, CC0 (public/modeller/asker.glb). Three.js ayrı yüklenir;
 * WebGL yoksa ya da yükleme başarısız olursa harita 2D işaretlerle çalışmaya devam eder.
 * Kamera ortografiktir ve SVG haritanın görünümüyle birebir örtüşür (harita x → x, harita y → −y).
 */
import type * as T from 'three';
import { HARITA } from '../veri/harita';
import type { OyunDurumu, Ordu } from '../oyun/durum';

/** Askerin ekrandaki boyu (piksel) */
const ASKER_BOYU = 48;
/** Tur sonunda eski yerden yeni yere yürüme süresi (sn) */
const YURUME_SURESI = 1.4;
/** Aynı anda çizilecek en fazla asker (telefonda performans) */
const EN_FAZLA = 24;
const MODEL = `${import.meta.env.BASE_URL}modeller/asker.glb`;

export interface Gorunum { v: { x: number; y: number; w: number; h: number }; ekran: { w: number; h: number }; uzak: boolean }

interface Asker {
  kok: T.Object3D;
  karistirici: T.AnimationMixer;
  /** Şu an gösterilen konum (harita birimi) */
  x: number; y: number;
  /** Yürüme: başlangıç, hedef ve geçen süre */
  bas?: [number, number]; hedef: [number, number]; gecen: number;
  /** Ordu vardı: yürüyüş bitince asker kaldırılır */
  bitince?: boolean;
}

/** Yürüyen ordunun haritadaki konumu: bulunduğu eyaletle bir sonraki eyalet arasında, ilerlemeye göre */
export function orduKonumu(o: Ordu): [number, number] {
  const a = HARITA.eyaletler[o.eyalet];
  if (!o.rota?.length) return [a.x, a.y];
  const b = HARITA.eyaletler[o.rota[0]], t = Math.min(1, (o.ilerleme ?? 0) / 3);
  return [a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t];
}

export class OrduKatmani {
  private three!: typeof import('three');
  private renderer!: T.WebGLRenderer;
  private sahne!: T.Scene;
  private kamera!: T.OrthographicCamera;
  private model: T.Object3D | null = null;
  private klip: T.AnimationClip | null = null;
  private klonla!: (o: T.Object3D) => T.Object3D;
  private askerler = new Map<number, Asker>();
  private saat!: T.Clock;
  private calisiyor = false;
  private hazir = false;
  private gorunum: Gorunum | null = null;
  private d: OyunDurumu | null = null;
  readonly tuval: HTMLCanvasElement;

  constructor(kap: HTMLElement) {
    this.tuval = document.createElement('canvas');
    this.tuval.className = 'ordu-3d';
    kap.append(this.tuval);
    // Sayfa arka plandan dönünce yarım kalan yürüyüşler sürsün
    document.addEventListener('visibilitychange', () => { if (!document.hidden && this.hazir) this.baslat(); });
    void this.yukle();
  }

  private async yukle(): Promise<void> {
    try {
      const [three, { GLTFLoader }, { clone }] = await Promise.all([
        import('three'), import('three/examples/jsm/loaders/GLTFLoader.js'), import('three/examples/jsm/utils/SkeletonUtils.js'),
      ]);
      this.three = three;
      this.klonla = clone;
      this.renderer = new three.WebGLRenderer({ canvas: this.tuval, alpha: true, antialias: true });
      this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      this.sahne = new three.Scene();
      this.sahne.add(new three.HemisphereLight(0xffffff, 0x8090b0, 3.2));
      const isik = new three.DirectionalLight(0xffffff, 2.6);
      isik.position.set(-1, 2, 3);
      this.sahne.add(isik);
      this.kamera = new three.OrthographicCamera(0, 1, 0, -1, -1000, 1000);
      this.saat = new three.Clock();
      const gltf = await new GLTFLoader().loadAsync(MODEL);
      // Modeli 1 birim boya, ayakları orijine getir
      const kutu = new three.Box3().setFromObject(gltf.scene);
      const boy = kutu.max.y - kutu.min.y || 1;
      gltf.scene.scale.setScalar(1 / boy);
      gltf.scene.position.y = -kutu.min.y / boy;
      const sarici = new three.Group();
      sarici.add(gltf.scene);
      this.model = sarici;
      this.klip = gltf.animations.find(a => a.name.endsWith('Run_Gun')) ?? gltf.animations.find(a => a.name.endsWith('Run')) ?? null;
      this.hazir = true;
      if (this.d) this.durumGuncelle(this.d, false);
    } catch (hata) {
      console.warn('3D ordu katmanı açılamadı, 2D işaretler kullanılacak:', hata);
      this.tuval.remove();
    }
  }

  /** Harita görünümü değişince (kaydırma, yakınlaştırma) */
  gorunumGuncelle(g: Gorunum): void {
    this.gorunum = g;
    if (!this.hazir) return;
    this.renderer.setSize(g.ekran.w, g.ekran.h, false);
    this.konumla();
    this.ciz();
  }

  /**
   * Durum değişince yürüyen ordular yeniden seçilir. yuru=true ise (tur bitti) askerler eski yerlerinden
   * yeni yerlerine yürüyerek gider.
   */
  durumGuncelle(d: OyunDurumu, yuru = true): void {
    this.d = d;
    if (!this.hazir || !this.model) return;
    const gorulen = d.ordular.filter(o => o.rota?.length && (o.sahip === d.oyuncu || !this.gorunum?.uzak)).slice(0, EN_FAZLA);
    const kalan = new Set(gorulen.map(o => o.id));
    for (const [id, a] of this.askerler) {
      if (kalan.has(id)) continue;
      const o = d.ordular.find(x => x.id === id);
      // Varan ordunun askeri son eyalete kadar yürür, sonra kaybolur; yok olan ordununki hemen gider
      if (o && yuru) {
        const e = HARITA.eyaletler[o.eyalet];
        a.bas = [a.x, a.y]; a.hedef = [e.x, e.y]; a.gecen = 0; a.bitince = true;
      } else { this.sahne.remove(a.kok); this.askerler.delete(id); }
    }
    for (const o of gorulen) {
      const [x, y] = orduKonumu(o);
      let a = this.askerler.get(o.id);
      if (!a) {
        const kok = this.klonla(this.model);
        const karistirici = new this.three.AnimationMixer(kok);
        if (this.klip) { const eylem = karistirici.clipAction(this.klip); eylem.timeScale = 0.75; eylem.play(); }
        // Ordunun önceki konumundan (bulunduğu eyalet) başla
        const bas = HARITA.eyaletler[o.eyalet];
        a = { kok, karistirici, x: bas.x, y: bas.y, hedef: [x, y], gecen: 0 };
        this.sahne.add(kok);
        this.askerler.set(o.id, a);
      }
      a.bas = yuru ? [a.x, a.y] : undefined;
      if (!yuru) { a.x = x; a.y = y; }
      a.hedef = [x, y];
      a.gecen = 0;
      // Gideceği eyalete dön: sağa ya da sola bakar, kameraya biraz döner
      const sonraki = HARITA.eyaletler[o.rota![0]];
      const dx = sonraki.x - HARITA.eyaletler[o.eyalet].x;
      a.kok.rotation.set(0.35, dx >= 0 ? Math.PI / 2 - 0.5 : -Math.PI / 2 + 0.5, 0);
    }
    this.konumla();
    this.baslat();
  }

  private konumla(): void {
    const g = this.gorunum;
    if (!g) return;
    const { x, y, w, h } = g.v;
    this.kamera.left = x; this.kamera.right = x + w; this.kamera.top = -y; this.kamera.bottom = -(y + h);
    this.kamera.updateProjectionMatrix();
    const olcek = (w / g.ekran.w) * ASKER_BOYU;
    for (const a of this.askerler.values()) {
      a.kok.scale.setScalar(olcek);
      a.kok.position.set(a.x, -a.y, 0);
    }
  }

  private baslat(): void {
    if (this.calisiyor || !this.askerler.size) { this.ciz(); return; }
    this.calisiyor = true;
    this.saat.getDelta();
    const dongu = () => {
      if (!this.askerler.size || document.hidden) { this.calisiyor = false; this.ciz(); return; }
      const dt = Math.min(0.1, this.saat.getDelta());
      for (const a of this.askerler.values()) {
        a.karistirici.update(dt);
        if (a.bas) {
          a.gecen += dt;
          const t = Math.min(1, a.gecen / YURUME_SURESI), e = t * (2 - t);
          a.x = a.bas[0] + (a.hedef[0] - a.bas[0]) * e;
          a.y = a.bas[1] + (a.hedef[1] - a.bas[1]) * e;
          if (t >= 1) a.bas = undefined;
        }
      }
      for (const [id, a] of this.askerler) if (a.bitince && !a.bas) { this.sahne.remove(a.kok); this.askerler.delete(id); }
      this.konumla();
      this.ciz();
      requestAnimationFrame(dongu);
    };
    requestAnimationFrame(dongu);
  }

  private ciz(): void {
    if (this.hazir && this.gorunum) this.renderer.render(this.sahne, this.kamera);
  }
}
