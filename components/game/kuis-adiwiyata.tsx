'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, Coins, Info, ListChecks, LogOut, Pause, Play, Timer, Volume2, VolumeX, X } from 'lucide-react'
import { SOAL_INSPEKSI } from '@/lib/apa-itu-adiwiyata/content/pertanyaan'
import { useCampaign } from '@/lib/apa-itu-adiwiyata/context'
import { BATAS_KOIN_ARKADE_HARIAN, koinArkadeDiberikan, koinKuis, tanggalHariIni } from '@/lib/apa-itu-adiwiyata/arkade'
import { setSuaraMuted } from './apa-itu-adiwiyata/suara'

const WAKTU_PER_SOAL = 20

type Prepared = { id: string; q: string; options: { key: string; text: string }[]; correctIndex: number; explanation: string }

function acakSoal(): Prepared[] {
  const salin = [...SOAL_INSPEKSI]
  for (let i = salin.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[salin[i], salin[j]] = [salin[j], salin[i]]
  }
  return salin.map((soal, i) => {
    // Urutan pilihan ikut diacak supaya posisi jawaban tidak hafalan.
    const urutan = soal.pilihan.map((_, j) => j)
    for (let k = urutan.length - 1; k > 0; k -= 1) {
      const j = Math.floor(Math.random() * (k + 1))
      ;[urutan[k], urutan[j]] = [urutan[j], urutan[k]]
    }
    return {
      id: `soal-${i}`,
      q: soal.pertanyaan,
      options: urutan.map((asal, j) => ({ key: String.fromCharCode(65 + j), text: soal.pilihan[asal] })),
      correctIndex: urutan.indexOf(soal.jawabanIndex),
      explanation: soal.penjelasan,
    }
  })
}

/**
 * Daftar cara main — dipakai APA ADANYA di layar judul dan di overlay
 * bantuan panel kiri, supaya isinya selalu sama (satu sumber, bukan
 * dua salinan teks).
 */
function CaraMainKuis() {
  return (
    <>
      <div className="game-fakta kz-fakta">
        <div className="game-fakta-chip"><ListChecks aria-hidden="true" />12<span>soal</span></div>
        <div className="game-fakta-chip"><Timer aria-hidden="true" />20 dtk<span>per soal</span></div>
        <div className="game-fakta-chip"><Coins aria-hidden="true" />×3<span>koin per benar</span></div>
      </div>
      <ul className="game-aturan">
        <li><Info aria-hidden="true" /><span>Jawab sebelum waktu habis. Penjelasan muncul setelah tiap jawaban, jadi bisa sambil belajar.</span></li>
      </ul>
    </>
  )
}

/**
 * Kuis Adiwiyata — game arkade di dunia kampanye, dibuka lewat NPC Kak Dara.
 * Soal sepenuhnya lokal dari SOAL_INSPEKSI (tanpa server): 12 soal, 20 detik
 * per soal. Jumlah jawaban benar diubah jadi Koin Hijau oleh runner lewat
 * onFinished, dan rekor terbaik tersimpan di save kampanye.
 */
export function KuisAdiwiyata({ onExit, onFinished }: { onExit: () => void; onFinished: (score: number) => void }) {
  const { save, dispatch } = useCampaign()
  const [stage, setStage] = useState<'judul' | 'main' | 'selesai'>('judul')
  const [questions, setQuestions] = useState<Prepared[]>([])
  const [index, setIndex] = useState(0)
  const [chosen, setChosen] = useState<number | null>(null)
  const [revealed, setRevealed] = useState(false)
  const [left, setLeft] = useState(WAKTU_PER_SOAL)
  const [correct, setCorrect] = useState(0)
  const [jeda, setJeda] = useState(false)
  // Overlay bantuan panel kiri: hitung mundur dibekukan selama overlay
  // terbuka (penjaga `bantuan` di kedua effect timer di bawah); tombol
  // Lanjutkan hanya menutup overlay, game tidak pernah dijeda di sini.
  const [bantuan, setBantuan] = useState(false)
  const [skorAkhir, setSkorAkhir] = useState(0)
  const [terbaikLama, setTerbaikLama] = useState(0)
  // F13: koin yang benar-benar diberikan (dijepit batas harian) + yang
  // diminta — dijepret saat selesai dari save SEBELUM hadiah runner,
  // supaya angka di layar hasil sama dengan yang masuk ke saldo.
  const [koinHasil, setKoinHasil] = useState<{ diminta: number; diberikan: number } | null>(null)
  const selesaiRef = useRef(false)
  const onFinishedRef = useRef(onFinished)
  onFinishedRef.current = onFinished
  const saveRef = useRef(save)
  saveRef.current = save

  // Selesai lokal: dipanggil tepat satu kali per ronde — simpan jumlah benar,
  // tampilkan layar hasil, dan beri tahu runner (koin + rekor terbaik).
  const finishLocal = useCallback((benar: number) => {
    if (selesaiRef.current) return
    selesaiRef.current = true
    setTerbaikLama(saveRef.current.arkade?.kuis ?? 0)
    const koinDiminta = koinKuis(benar)
    setKoinHasil({
      diminta: koinDiminta,
      diberikan: koinArkadeDiberikan(
        koinDiminta,
        saveRef.current.arkadeTanggal ?? null,
        saveRef.current.arkadeKoinHariIni ?? 0,
        tanggalHariIni(),
      ),
    })
    setSkorAkhir(benar)
    setStage('selesai')
    onFinishedRef.current(benar)
  }, [])

  const mulai = () => {
    selesaiRef.current = false
    setQuestions(acakSoal())
    setIndex(0); setChosen(null); setRevealed(false)
    setCorrect(0); setLeft(WAKTU_PER_SOAL); setJeda(false)
    setStage('main')
  }

  // Enter/Spasi di layar judul: mulai kuis. Guard sama seperti keyboard
  // mini-game (abaikan bila target INPUT/TEXTAREA/SELECT/contentEditable,
  // abaikan Ctrl/Cmd/Alt, abaikan e.repeat); bila fokus sudah di sebuah
  // tombol, biarkan perilaku bawaan tombol itu — jangan preventDefault,
  // jangan mulai ganda (Enter di tombol "Mulai" tetap memicu klik
  // bawaannya). Listener capture phase, aktif hanya saat stage === 'judul'.
  const onKeyDownJudul = (e: KeyboardEvent) => {
    if (e.key !== 'Enter' && e.key !== ' ') return
    const target = e.target as HTMLElement | null
    const tag = target?.tagName
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return
    if (tag === 'BUTTON') return
    if (e.metaKey || e.ctrlKey || e.altKey) return
    if (e.repeat) return
    e.preventDefault()
    mulai()
  }
  const onKeyDownJudulRef = useRef(onKeyDownJudul)
  onKeyDownJudulRef.current = onKeyDownJudul
  useEffect(() => {
    if (stage !== 'judul') return
    const h = (e: KeyboardEvent) => onKeyDownJudulRef.current(e)
    window.addEventListener('keydown', h, true)
    return () => window.removeEventListener('keydown', h, true)
  }, [stage])

  const answer = useCallback((option: number | null) => {
    if (revealed) return
    setChosen(option)
    setRevealed(true)
    const current = questions[index]
    if (current && option === current.correctIndex) setCorrect((count) => count + 1)
  }, [revealed, questions, index])

  // Hitung mundur 1 detik sekali; berhenti saat jawaban terbuka, dijeda,
  // atau overlay bantuan terbuka.
  useEffect(() => {
    if (stage !== 'main' || revealed || jeda || bantuan || !questions.length) return
    const timer = window.setInterval(() => {
      setLeft((sisa) => Math.max(0, sisa - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [stage, revealed, jeda, bantuan, index, questions.length])

  // Waktu habis -> jawab kosong (dianggap salah) begitu hitungan mencapai 0.
  useEffect(() => {
    if (stage === 'main' && !revealed && !jeda && !bantuan && questions.length && left <= 0) answer(null)
  }, [stage, revealed, jeda, bantuan, questions.length, left, answer])

  function next() {
    if (index >= questions.length - 1) { finishLocal(correct); return }
    setIndex(index + 1); setChosen(null); setRevealed(false); setLeft(WAKTU_PER_SOAL)
  }

  if (stage === 'judul') {
    return (
      <section className="game-stage kz-stage" aria-labelledby="kuis-judul">
        <span className="kz-kicker">ARKADE · SEKOLAH HIJAU NUSANTARA</span>
        <h2 id="kuis-judul" className="kz-judul">KUIS<br /><em>ADIWIYATA</em></h2>
        <p className="game-hint">Jawab soal tentang sekolah hijau. Makin banyak benar, makin banyak Koin Hijau.</p>
        <CaraMainKuis />
        <div className="game-actions game-actions--tumpuk">
          <button type="button" className="game-play" onClick={mulai}><Play aria-hidden="true" /> Mulai</button>
          <button type="button" className="game-ghost" onClick={onExit}><LogOut aria-hidden="true" /> Keluar</button>
        </div>
      </section>
    )
  }

  if (stage === 'selesai') {
    const rekorBaru = skorAkhir > terbaikLama
    return (
      <section className="game-stage kz-stage" aria-labelledby="kuis-selesai">
        <span className="kz-kicker">HASIL KUIS</span>
        <h2 id="kuis-selesai" className="kz-judul-kecil">Kuis selesai</h2>
        <p className="game-big">Benar {skorAkhir} dari {questions.length || SOAL_INSPEKSI.length}</p>
        <p className="game-hint">Kamu mendapat <b>+{koinHasil?.diberikan ?? 0} Koin Hijau</b>.</p>
        {koinHasil && koinHasil.diberikan < koinHasil.diminta && (
          <p className="game-hint">Batas harian arkade tercapai ({BATAS_KOIN_ARKADE_HARIAN} Koin Hijau/hari). Coba lagi besok.</p>
        )}
        <p className="game-hint">
          Rekor terbaik: <b>{Math.max(terbaikLama, skorAkhir)} benar</b>
          {rekorBaru && ' — Rekor baru!'}
        </p>
        <div className="game-actions game-actions--tumpuk">
          <button type="button" className="game-play" onClick={mulai}><Play aria-hidden="true" /> Main lagi</button>
          <button type="button" className="game-ghost" onClick={onExit}><LogOut aria-hidden="true" /> Kembali ke dunia</button>
        </div>
      </section>
    )
  }

  const current = questions[index]
  if (!current) {
    return (
      <section className="game-stage kz-stage" role="alert">
        <p>Soal kuis belum dapat dimuat. Coba lagi.</p>
        <button className="game-ghost" type="button" onClick={onExit}>Kembali ke dunia</button>
      </section>
    )
  }

  if (jeda) {
    return (
      <section className="game-stage kz-stage" role="dialog" aria-modal="true" aria-label="Jeda">
        <h2 className="kz-judul-kecil">Jeda</h2>
        <p className="game-hint">Hitungan waktu berhenti. Progres kampanye (Koin Hijau) tetap tersimpan.</p>
        <div className="game-actions">
          <button type="button" className="game-play" onClick={() => setJeda(false)}><Play aria-hidden="true" /> Lanjutkan</button>
          <button type="button" className="game-ghost" onClick={onExit}><LogOut aria-hidden="true" /> Keluar</button>
        </div>
      </section>
    )
  }

  return (
    <div className="ark-bingkai">
      {/* Layar main dua kotak: panel kiri berisi ubin gambar + judul +
          4 tombol (Jeda, Tanya, Suara, Keluar) — handler/state sama persis
          seperti di .game-controls; tombol .game-controls disembunyikan
          di semua lebar (CSS .ark-tombol-kontrol, termasuk tombol bisu) dan
          panel yang tampil. Panel dirender SEBELUM stage supaya urutan tab
          keyboard sama dengan urutan visual; di HP panel jadi strip
          horizontal di atas stage. Saat jeda, komponen ini diganti dialog
          Jeda (return terpisah) yang punya tombol Lanjutkan/Keluar sendiri. */}
      <aside className="ark-panel" aria-label="Panel permainan">
        <div className="ark-panel-gambar" aria-hidden="true">
          <ListChecks />
        </div>
        <h2 className="ark-panel-judul">Kuis Adiwiyata</h2>
        <div className="ark-panel-tombol">
          <button type="button" className="game-play ark-panel-btn" onClick={() => setJeda(true)}><Pause aria-hidden="true" /> Jeda</button>
          <button type="button" className="game-ghost ark-panel-btn" onClick={() => setBantuan(true)} aria-label="Cara bermain">
            <span aria-hidden="true" className="ark-panel-tanya">?</span> Tanya
          </button>
          <button
            type="button"
            className="game-ghost ark-panel-btn"
            aria-label={save.muted ? 'Nyalakan suara' : 'Bisukan suara'}
            aria-pressed={save.muted}
            onClick={() => {
              const next = !save.muted
              dispatch({ type: 'SET_MUTED', muted: next })
              setSuaraMuted(next)
            }}
          >
            {save.muted ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />} Suara
          </button>
          <button type="button" className="game-ghost ark-panel-btn" onClick={onExit} aria-label="Keluar dari permainan"><LogOut aria-hidden="true" /> Keluar</button>
        </div>
      </aside>
      {bantuan && (
        <div className="ark-bantuan" role="dialog" aria-modal="true" aria-label="Cara bermain">
          <section className="game-stage ark-bantuan-kartu" aria-labelledby="kuis-bantuan-judul">
            <h2 id="kuis-bantuan-judul" className="game-judul">Cara bermain</h2>
            <CaraMainKuis />
            <div className="game-actions">
              <button type="button" className="game-play" onClick={() => setBantuan(false)}>Lanjutkan</button>
            </div>
          </section>
        </div>
      )}
    <section className="game-stage">
      <div className="game-hud kz-hud"><span>Soal <b>{index + 1}/{questions.length}</b></span><span className="skor">Benar <b>{correct}</b></span><span className={left <= 5 && !revealed ? 'kz-waktu-rendah' : undefined}>Waktu <b>{revealed ? '-' : `${left}s`}</b></span></div>
      <div className="game-controls">
        <button type="button" className="game-play ark-tombol-kontrol" style={{ minHeight: 44 }} onClick={() => setJeda(true)}><Pause aria-hidden="true" /> Jeda</button>
        <button type="button" className="game-ghost ark-tombol-kontrol" style={{ minHeight: 44 }} onClick={onExit}><LogOut aria-hidden="true" /> Keluar</button>
<button
          type="button"
          className="aia-icon-btn ark-tombol-kontrol"
          aria-label={save.muted ? 'Nyalakan suara' : 'Bisukan suara'}
          aria-pressed={save.muted}
          onClick={() => {
            const next = !save.muted
            dispatch({ type: 'SET_MUTED', muted: next })
            setSuaraMuted(next)
          }}
        >
          {save.muted ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
        </button>
      </div>
      <div className="kz-soal-card">
        <div className="kz-progres" role="progressbar" aria-valuenow={index + 1} aria-valuemin={1} aria-valuemax={questions.length} aria-label={`Soal ${index + 1} dari ${questions.length}`}>
          <span style={{ width: `${((index + 1) / questions.length) * 100}%` }} />
        </div>
        <h2 className="game-question kz-pertanyaan">{current.q}</h2>
      </div>
      <div className="game-options kz-pilihan" role="group" aria-label="Pilihan jawaban">
        {current.options.map((option, i) => {
          const state = revealed ? (i === current.correctIndex ? 'right' : i === chosen ? 'wrong' : '') : ''
          return (
            <button key={option.key} type="button" className={`game-option kz-pilihan-item ${state}`} disabled={revealed} onClick={() => answer(i)}>
              <span className="kz-huruf" aria-hidden="true">{option.key}</span>
              <span className="kz-teks">{option.text}</span>
              {revealed && (i === current.correctIndex || i === chosen) && (
                <span className="kz-tanda" aria-hidden="true">{i === current.correctIndex ? <Check /> : <X />}</span>
              )}
            </button>
          )
        })}
      </div>
      {revealed && (
        <div className="game-explain kz-penjelasan" aria-live="polite">
          <p><b className={`kz-penjelasan-judul ${chosen === current.correctIndex ? 'benar' : 'salah'}`}>{chosen === current.correctIndex ? (<><Check aria-hidden="true" /> Benar!</>) : chosen === null ? (<><Timer aria-hidden="true" /> Waktu habis.</>) : (<><X aria-hidden="true" /> Kurang tepat.</>)} </b>{current.explanation}</p>
          <p><a href="/edukasi" target="_blank" rel="noreferrer">Pelajari lebih lanjut di Edukasi</a></p>
          <button className="game-play" type="button" style={{ minHeight: 44 }} onClick={next}>{index >= questions.length - 1 ? 'Lihat hasil' : 'Soal berikutnya'}</button>
        </div>
      )}
    </section>
    </div>
  )
}
