// Server ruang main bareng Adiwiyata Simulator.
// Satu ruang = satu Durable Object (pola PartyServer di Cloudflare).
// Tanpa dependensi: satu berkas ini yang di-deploy sebagai Worker.
//
// Keamanan:
// - Hanya token bertanda tangan HMAC dari situs (akun login terverifikasi)
//   yang diterima. Token berisi id samaran + nama depan saja, tanpa
//   email, kelas, nomor absen, foto, atau lokasi.
// - Tidak ada chat bebas: hanya emote/frasa preset dari daftar tetap.
// - Server yang menentukan posisi sah (batas kecepatan), skor misi,
//   dan hasil. Klien tidak dipercaya menentukan skor.
// - Ruang privat berkode 6 karakter, maks 8 pemain, kedaluwarsa 2 jam,
//   percobaan gabung dibatasi, pembuat ruang bisa mengeluarkan pemain,
//   3 laporan dari pemain berbeda mengeluarkan terlapor dari ruang ini.

const MAKS_PEMAIN = 8;
const UMUR_RUANG_MS = 2 * 60 * 60 * 1000;
const LEBAR = 960;
const TINGGI = 540;
const KECEPATAN_MAKS = 300; // px per detik
const EMOTE = ["halo", "senang", "semangat", "ayo", "hebat", "maaf", "terima-kasih", "istirahat"];
const KATEGORI = ["organik", "anorganik", "kertas", "residu", "b3"];
const BENDA = {
  organik: ["kulit pisang", "daun kering", "sisa apel"],
  anorganik: ["botol plastik", "kaleng", "bungkus plastik"],
  kertas: ["kertas bekas", "kardus", "koran lama"],
  residu: ["sachet", "tisu kotor", "puntung"],
  b3: ["baterai bekas", "lampu rusak", "kaleng cat"],
};
const DURASI_MISI_MS = 180000;

// Verifikasi lewat callback ke situs: situs yang memegang kunci tanda
// tangan token, Worker ini tidak menyimpan rahasia apa pun. Alamat
// situs dikunci di kode supaya tidak bisa diarahkan ke peniru.
const URL_VERIFIKASI = "https://www.adiwiyata55jkt.my.id/api/game/multiplayer/verify";

export async function verifikasiToken(token) {
  if (!token || token.length > 512) return null;
  try {
    const res = await fetch(URL_VERIFIKASI, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token }),
    });
    if (!res.ok) return null;
    const payload = await res.json();
    if (!payload.sub || !payload.nama) return null;
    return { sub: String(payload.sub).slice(0, 24), nama: String(payload.nama).slice(0, 12) };
  } catch { return null; }
}

export class Ruang {
  constructor(kirimSemua) {
    this.kirimSemua = kirimSemua; // (pesanObj, kecualiId?) => void
    this.pemain = new Map(); // id -> data pemain
    this.soket = new Map(); // id -> ws
    this.dibuatPada = Date.now();
    this.hostId = null;
    this.gabungTerakhir = []; // cap waktu percobaan gabung
    this.laporan = new Map(); // targetId -> Set pelapor
    this.terlarang = new Set();
    this.misi = { fase: "siap", skor: 0, target: 0, selesaiPada: 0, benda: [], kontribusi: {} };
    this.bendaBerikut = 1;
  }

  get kedaluwarsa() { return Date.now() - this.dibuatPada > UMUR_RUANG_MS; }

  bolehGabung() {
    const kini = Date.now();
    this.gabungTerakhir = this.gabungTerakhir.filter((t) => kini - t < 60000);
    if (this.gabungTerakhir.length >= 20) return false;
    this.gabungTerakhir.push(kini);
    return true;
  }

  gabung(ws, payload, penampilan) {
    const id = payload.sub;
    if (this.terlarang.has(id)) return "dilarang";
    if (!this.pemain.has(id) && this.pemain.size >= MAKS_PEMAIN) return "penuh";
    const lama = this.soket.get(id);
    if (lama && lama !== ws) { try { lama.close(4002, "masuk dari perangkat lain"); } catch {} }
    const warna = Number.isInteger(penampilan?.warna) ? Math.min(7, Math.max(0, penampilan.warna)) : 0;
    const hijab = penampilan?.hijab === true;
    const sudahAda = this.pemain.get(id);
    this.pemain.set(id, {
      id,
      nama: String(payload.nama).slice(0, 12),
      warna, hijab,
      x: sudahAda?.x ?? 140 + (this.pemain.size % 4) * 90,
      y: sudahAda?.y ?? 300 + Math.floor(this.pemain.size / 4) * 80,
      arah: "bawah", jalan: false,
      emote: null, emotePada: 0, gerakPada: Date.now(),
    });
    this.soket.set(id, ws);
    if (!this.hostId) this.hostId = id;
    this.kirimKe(id, { t: "selamat", id, host: this.hostId === id });
    this.siarkan();
    return "ok";
  }

  keluar(id) {
    this.pemain.delete(id);
    this.soket.delete(id);
    if (this.hostId === id) this.hostId = this.pemain.keys().next().value ?? null;
    this.siarkan();
  }

  kirimKe(id, pesan) {
    const ws = this.soket.get(id);
    if (ws) { try { ws.send(JSON.stringify(pesan)); } catch {} }
  }

  siarkan() {
    this.cekMisiSelesai();
    const pesan = {
      t: "keadaan",
      hostId: this.hostId,
      pemain: [...this.pemain.values()].map((p) => ({
        id: p.id, nama: p.nama, warna: p.warna, hijab: p.hijab,
        x: Math.round(p.x), y: Math.round(p.y), arah: p.arah, jalan: p.jalan,
        emote: Date.now() - p.emotePada < 2600 ? p.emote : null,
        host: p.id === this.hostId,
      })),
      misi: {
        fase: this.misi.fase, skor: this.misi.skor, target: this.misi.target,
        sisaMs: this.misi.fase === "jalan" ? Math.max(0, this.misi.selesaiPada - Date.now()) : 0,
        benda: this.misi.benda,
        kontribusi: this.misi.kontribusi,
      },
    };
    const teks = JSON.stringify(pesan);
    for (const ws of this.soket.values()) { try { ws.send(teks); } catch {} }
  }

  pesan(id, data) {
    const p = this.pemain.get(id);
    if (!p || !data || typeof data.t !== "string") return;
    if (data.t === "gerak") {
      const kini = Date.now();
      const dt = Math.min(0.5, Math.max(0, (kini - p.gerakPada) / 1000));
      p.gerakPada = kini;
      const nx = Number(data.x), ny = Number(data.y);
      if (!Number.isFinite(nx) || !Number.isFinite(ny)) return;
      const dx = nx - p.x, dy = ny - p.y;
      const jarak = Math.hypot(dx, dy);
      const maks = KECEPATAN_MAKS * dt + 1;
      if (jarak > maks) {
        p.x += (dx / jarak) * maks;
        p.y += (dy / jarak) * maks;
      } else { p.x = nx; p.y = ny; }
      p.x = Math.min(LEBAR - 24, Math.max(24, p.x));
      p.y = Math.min(TINGGI - 24, Math.max(70, p.y));
      if (["atas", "bawah", "kiri", "kanan"].includes(data.arah)) p.arah = data.arah;
      p.jalan = data.jalan === true;
    } else if (data.t === "emote") {
      if (!EMOTE.includes(data.emote)) return;
      if (Date.now() - p.emotePada < 800) return;
      p.emote = data.emote;
      p.emotePada = Date.now();
      this.siarkan();
    } else if (data.t === "mulai") {
      if (id !== this.hostId || this.misi.fase === "jalan") return;
      const n = this.pemain.size;
      this.misi = {
        fase: "jalan", skor: 0, target: 8 + 6 * Math.max(0, n - 1),
        selesaiPada: Date.now() + DURASI_MISI_MS, benda: [], kontribusi: {},
      };
      for (let i = 0; i < 6; i++) this.tambahBenda();
      this.siarkan();
    } else if (data.t === "pilah") {
      if (this.misi.fase !== "jalan") return;
      const benda = this.misi.benda.find((b) => b.id === data.benda);
      if (!benda || !KATEGORI.includes(data.bak)) return;
      if (Math.hypot(p.x - benda.x, p.y - benda.y) > 84) return;
      if (Date.now() - (p.pilahSalahPada ?? 0) < 500) return;
      if (data.bak !== benda.kategori) {
        p.pilahSalahPada = Date.now();
        p.emote = "maaf"; p.emotePada = Date.now();
        this.kirimKe(id, { t: "salah", benda: benda.nama });
        this.siarkan();
        return;
      }
      this.misi.benda = this.misi.benda.filter((b) => b.id !== benda.id);
      this.misi.skor += 1;
      this.misi.kontribusi[id] = (this.misi.kontribusi[id] ?? 0) + 1;
      p.emote = "hebat"; p.emotePada = Date.now();
      if (this.misi.skor >= this.misi.target) this.selesaikanMisi(true);
      else this.tambahBenda();
      this.siarkan();
    } else if (data.t === "keluarkan") {
      if (id !== this.hostId || data.target === id || !this.pemain.has(data.target)) return;
      this.usir(data.target, "dikeluarkan pembuat ruang");
    } else if (data.t === "lapor") {
      if (!this.pemain.has(data.target) || data.target === id) return;
      const set = this.laporan.get(data.target) ?? new Set();
      set.add(id);
      this.laporan.set(data.target, set);
      this.kirimKe(id, { t: "terima-laporan" });
      if (set.size >= 3) this.usir(data.target, "dilaporkan 3 pemain");
    }
  }

  usir(target, alasan) {
    const ws = this.soket.get(target);
    this.terlarang.add(target);
    if (ws) { try { ws.close(4003, alasan); } catch {} }
    this.keluar(target);
  }

  tambahBenda() {
    const kategori = KATEGORI[Math.floor(Math.random() * KATEGORI.length)];
    const nama = BENDA[kategori][Math.floor(Math.random() * BENDA[kategori].length)];
    this.misi.benda.push({
      id: this.bendaBerikut++, kategori, nama,
      x: 80 + Math.random() * (LEBAR - 160),
      y: 130 + Math.random() * (TINGGI - 240),
    });
  }

  selesaikanMisi(menang) {
    this.misi.fase = "selesai";
    this.misi.menang = menang;
    this.misi.benda = [];
  }

  cekMisiSelesai() {
    if (this.misi.fase === "jalan" && Date.now() >= this.misi.selesaiPada) {
      this.selesaikanMisi(this.misi.skor >= this.misi.target);
    }
  }
}

export class RuangBareng {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.ruang = new Ruang();
    this.timer = null;
  }

  async fetch(request) {
    const url = new URL(request.url);
    // Cek murah dulu sebelum callback verifikasi ke situs, supaya
    // banjir token sampah tidak menghabiskan kuota verifikasi
    // pemain sah (audit 21 Des).
    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("butuh websocket", { status: 426 });
    }
    if (this.ruang.pemain.size === 0 && this.ruang.kedaluwarsa) this.ruang = new Ruang();
    if (this.ruang.kedaluwarsa) return new Response("ruang kedaluwarsa", { status: 410 });
    if (!this.ruang.bolehGabung()) return new Response("terlalu banyak percobaan", { status: 429 });
    const payload = await verifikasiToken(url.searchParams.get("token"));
    if (!payload) return new Response("token tidak sah", { status: 401 });
    let penampilan = {};
    try { penampilan = JSON.parse(url.searchParams.get("tampil") ?? "{}"); } catch {}
    const pasangan = new WebSocketPair();
    const [klien, server] = Object.values(pasangan);
    server.accept();
    const hasil = this.ruang.gabung(server, payload, penampilan);
    if (hasil !== "ok") {
      server.close(4001, hasil === "penuh" ? "ruang penuh (8 pemain)" : "tidak bisa masuk ruang ini");
      return new Response(null, { status: 101, webSocket: klien });
    }
    let pesanTerakhir = [];
    server.addEventListener("message", (ev) => {
      if (typeof ev.data !== "string" || ev.data.length > 1024) return;
      const kini = Date.now();
      pesanTerakhir = pesanTerakhir.filter((x) => kini - x < 1000);
      if (pesanTerakhir.length >= 30) return;
      pesanTerakhir.push(kini);
      try { this.ruang.pesan(payload.sub, JSON.parse(ev.data)); } catch {}
    });
    const pergi = () => {
      if (this.ruang.soket.get(payload.sub) === server) this.ruang.keluar(payload.sub);
      if (this.ruang.pemain.size === 0 && this.timer) {
        clearInterval(this.timer); this.timer = null;
      }
    };
    server.addEventListener("close", pergi);
    server.addEventListener("error", pergi);
    if (!this.timer) {
      this.timer = setInterval(() => {
        if (this.ruang.kedaluwarsa && this.ruang.pemain.size > 0) {
          for (const ws of this.ruang.soket.values()) { try { ws.close(4004, "ruang kedaluwarsa (2 jam)"); } catch {} }
          this.ruang = new Ruang();
          clearInterval(this.timer); this.timer = null;
          return;
        }
        if (this.ruang.pemain.size > 0) this.ruang.siarkan();
      }, 200);
    }
    return new Response(null, { status: 101, webSocket: klien });
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/sehat") return Response.json({ ok: true, layanan: "ruang-bareng" });
    const cocok = url.pathname.match(/^\/ruang\/([A-Z0-9]{6})$/);
    if (!cocok) return new Response("tidak ditemukan", { status: 404 });
    const id = env.RUANG.idFromName(cocok[1]);
    return env.RUANG.get(id).fetch(request);
  },
};
