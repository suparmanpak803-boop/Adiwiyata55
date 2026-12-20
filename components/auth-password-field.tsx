'use client'

import { useEffect, useRef, useState, type RefObject } from 'react'
import { Check, Dices, Eye, EyeOff, LoaderCircle, X } from 'lucide-react'
import { bunyiBerhasil, bunyiDitolak, bunyiKlik } from '@/components/auth-sound'
import { aturanKataSandi, cekKataSandiBocor, indeksAcakAman } from '@/lib/password-policy'

// Cek kebocoran sungguhan (audit 20 Des 2026 temuan 3): k-anonymity
// Have I Been Pwned lewat lib/password-policy.ts — hanya 5 karakter
// pertama hash SHA-1 yang dikirim, kata sandi utuh tidak pernah
// meninggalkan perangkat. Aturan yang sama ditegakkan server di
// proxy auth, jadi meter ini bukan satu-satunya gerbang. Bila cek
// tidak terjangkau, keadaan 'gagal' ditampilkan apa adanya — UI
// tidak mengklaim kata sandi bersih.

const KATA_USULAN = [
  'komet', 'lentera', 'pelabuhan', 'sungai', 'bintang', 'hutan',
  'ombak', 'senja', 'embun', 'karang', 'pinus', 'awan', 'danau',
  'bukit', 'angin', 'bulan', 'taman', 'lembah', 'telaga', 'cemara',
  'melati', 'kenanga', 'randu', 'teratai',
]

type AuthPasswordFieldProps = {
  value: string
  onChange: (value: string) => void
  label?: string
  placeholder?: string
  autoComplete: string
  name?: string
  /** Tampilkan meter kekuatan, aturan, dan tombol Usulkan. */
  denganKekuatan?: boolean
  /** Berhasil (akun dibuat): ring hijau dan kata sandi disembunyikan. */
  sukses?: boolean
  /** Naikkan nilainya untuk mengguncang kolom dan memfokuskannya. */
  sinyalGuncang?: number
  onKuatChange?: (kuat: boolean) => void
  inputRef?: RefObject<HTMLInputElement | null>
}

type KeadaanBocor = 'belum' | 'memeriksa' | 'bersih' | 'bocor' | 'gagal'

const WARNA_TINGKAT = ['#e5484d', '#fb923c', '#f5a524', '#4ade80']
const KATA_TINGKAT = ['Lemah', 'Cukup', 'Hampir', 'Kuat']

export function AuthPasswordField({
  value,
  onChange,
  label = 'Kata sandi',
  placeholder = 'Pilih kata sandi',
  autoComplete,
  name = 'password',
  denganKekuatan = false,
  sukses = false,
  sinyalGuncang = 0,
  onKuatChange,
  inputRef,
}: AuthPasswordFieldProps) {
  const [show, setShow] = useState(false)
  const [bocor, setBocor] = useState<KeadaanBocor>('belum')
  const [shaking, setShaking] = useState(false)
  const [liveText, setLiveText] = useState('')
  const localRef = useRef<HTMLInputElement>(null)
  const ref = inputRef ?? localRef
  const ketikTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const programatikRef = useRef(false)
  const kataTingkatRef = useRef('')

  const aturanDasar = aturanKataSandi(value)
  const aturan = [
    { teks: '12 karakter atau lebih', terpenuhi: aturanDasar.panjangCukup },
    { teks: 'Ada angka', terpenuhi: aturanDasar.adaAngka },
    { teks: 'Ada simbol', terpenuhi: aturanDasar.adaSimbol },
  ]
  const aturanTerpenuhi = aturan.filter((item) => item.terpenuhi).length
  const tigaAturan = aturanDasar.dasarTerpenuhi
  // Kuat: tiga aturan dasar + tidak terbukti bocor. Keadaan 'gagal'
  // (cek kebocoran tidak terjangkau) tidak mengunci pengguna — server
  // memeriksa lagi dengan kebijakan yang sama — tetapi teks aturan
  // di bawah menyatakan ceknya tidak tersedia, bukan bersih.
  const kuat = denganKekuatan && tigaAturan && (bocor === 'bersih' || bocor === 'gagal')
  const segmen = !value ? 0 : bocor === 'bocor' ? 1 : kuat ? 4 : Math.max(1, aturanTerpenuhi)
  const kataTingkat = !value ? '' : bocor === 'bocor' ? 'Bocor' : KATA_TINGKAT[segmen - 1]
  const warnaTingkat = bocor === 'bocor' ? '#ff8a8e' : segmen <= 1 ? '#ff8a8e' : WARNA_TINGKAT[Math.max(0, segmen - 1)]

  // Cek kebocoran 800ms sesudah ketikan terakhir, hanya bila tiga
  // aturan terpenuhi. Hasil untuk kata sandi lama tidak pernah
  // menimpa yang baru: timer dibersihkan tiap nilai berubah dan
  // hasilnya hanya dipakai bila nilai masih sama.
  useEffect(() => {
    if (!denganKekuatan) return
    if (!tigaAturan) {
      setBocor('belum')
      return
    }
    setBocor('memeriksa')
    const nilaiSaatIni = value
    let dibatalkan = false
    const timer = setTimeout(() => {
      void cekKataSandiBocor(nilaiSaatIni).then(({ bocor: hasilBocor }) => {
        if (dibatalkan) return
        const hasil: KeadaanBocor = hasilBocor === true ? 'bocor' : hasilBocor === false ? 'bersih' : 'gagal'
        setBocor((current) => {
          // Hanya terapkan bila masih memeriksa nilai yang sama.
          return current === 'memeriksa' ? hasil : current
        })
        setLiveText(
          hasil === 'bocor'
            ? 'Kata sandi ditemukan di kebocoran data.'
            : hasil === 'gagal'
              ? 'Cek kebocoran tidak tersedia saat ini. Kata sandi memenuhi aturan dasar.'
              : 'Kata sandi kuat.',
        )
      })
    }, 800)
    return () => {
      dibatalkan = true
      clearTimeout(timer)
    }
  }, [value, tigaAturan, denganKekuatan])

  useEffect(() => {
    onKuatChange?.(kuat)
  }, [kuat, onKuatChange])

  // Umumkan perubahan tingkat (bukan tiap ketikan).
  useEffect(() => {
    if (!denganKekuatan || !kataTingkat || bocor === 'memeriksa') return
    if (kataTingkatRef.current !== kataTingkat) {
      kataTingkatRef.current = kataTingkat
      if (bocor !== 'bocor' && !kuat) setLiveText(`Kekuatan kata sandi: ${kataTingkat}.`)
    }
  }, [kataTingkat, denganKekuatan, bocor, kuat])

  useEffect(() => {
    if (sukses) setShow(false)
  }, [sukses])

  useEffect(() => {
    if (!sinyalGuncang) return
    setShaking(true)
    bunyiDitolak()
    ref.current?.focus()
    const timer = setTimeout(() => setShaking(false), 360)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sinyalGuncang])

  useEffect(() => () => {
    if (ketikTimerRef.current) clearInterval(ketikTimerRef.current)
  }, [])

  function handleChange(next: string) {
    if (!programatikRef.current && ketikTimerRef.current) {
      clearInterval(ketikTimerRef.current)
      ketikTimerRef.current = null
    }
    onChange(next)
  }

  function handleUsulkan() {
    bunyiKlik(0.5)
    // Generator usulan memakai acak kriptografis (crypto), bukan
    // Math.random (audit temuan 3).
    const pilihan = [...KATA_USULAN]
    const kata: string[] = []
    while (kata.length < 3) {
      const index = indeksAcakAman(pilihan.length)
      kata.push(pilihan.splice(index, 1)[0])
    }
    const usulan = `${kata.join('-')}-${10 + indeksAcakAman(90)}`
    setShow(true)
    if (ketikTimerRef.current) clearInterval(ketikTimerRef.current)
    const gerakBerkurang = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (gerakBerkurang) {
      programatikRef.current = true
      onChange(usulan)
      programatikRef.current = false
      bunyiBerhasil()
      ref.current?.focus()
      return
    }
    let posisi = 0
    programatikRef.current = true
    onChange('')
    ketikTimerRef.current = setInterval(() => {
      posisi = Math.min(usulan.length, posisi + 3)
      onChange(usulan.slice(0, posisi))
      if (posisi >= usulan.length) {
        if (ketikTimerRef.current) clearInterval(ketikTimerRef.current)
        ketikTimerRef.current = null
        programatikRef.current = false
        bunyiBerhasil()
        ref.current?.focus()
      }
    }, 22)
  }

  const tandaAturan = (terpenuhi: boolean) => (
    <span aria-hidden="true" className={`auth-pw-mark${terpenuhi ? ' is-done' : ''}`}>
      {terpenuhi && <Check />}
    </span>
  )

  return (
    <div className="auth-field auth-pw">
      <span className="auth-pw-head">
        <label htmlFor="auth-password-input">{label}</label>
        {denganKekuatan && (
          <button className="auth-suggest" onClick={handleUsulkan} type="button">
            <Dices aria-hidden="true" /> Usulkan
          </button>
        )}
      </span>
      <span
        className={[
          'auth-password-control',
          shaking ? 'is-shaking' : '',
          bocor === 'bocor' ? 'is-leaked' : '',
          sukses ? 'is-success' : '',
        ].filter(Boolean).join(' ')}
      >
        <input
          aria-describedby={denganKekuatan ? 'auth-pw-meter auth-pw-rules' : undefined}
          aria-invalid={bocor === 'bocor' || undefined}
          autoComplete={autoComplete}
          className="auth-pw-input"
          id="auth-password-input"
          name={name}
          onChange={(event) => handleChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && show) setShow(false)
          }}
          placeholder={placeholder}
          ref={ref}
          required
          type={show ? 'text' : 'password'}
          value={value}
        />
        <button
          aria-label={show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
          aria-pressed={show}
          className="auth-password-toggle"
          onClick={() => {
            bunyiKlik(show ? 0.2 : 0.7)
            setShow((visible) => !visible)
          }}
          type="button"
        >
          {show ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
        </button>
      </span>

      {denganKekuatan && (
        <>
          <span className="auth-pw-meter-row" id="auth-pw-meter">
            <span aria-hidden="true" className="auth-pw-meter">
              {[0, 1, 2, 3].map((index) => (
                <span className="auth-pw-segment" key={index}>
                  <span
                    className="auth-pw-segment-fill"
                    style={{
                      backgroundColor: warnaTingkat,
                      transform: `scaleX(${index < segmen ? 1 : 0})`,
                      transitionDelay: `${index * 40}ms, 0ms`,
                    }}
                  />
                </span>
              ))}
            </span>
            {bocor === 'memeriksa' ? (
              <LoaderCircle aria-hidden="true" className="auth-spinner auth-pw-checking" />
            ) : (
              <span className="auth-pw-level" style={{ color: kataTingkat ? warnaTingkat : undefined }}>
                {kataTingkat}
              </span>
            )}
          </span>
          <ul className="auth-pw-rules" id="auth-pw-rules">
            {aturan.map((item) => (
              <li className={item.terpenuhi ? 'is-done' : undefined} key={item.teks}>
                {tandaAturan(item.terpenuhi)}
                <span>
                  {item.teks}
                  <span className="auth-sr-only">{item.terpenuhi ? ', selesai' : ', belum'}</span>
                </span>
              </li>
            ))}
            <li className={bocor === 'bersih' ? 'is-done' : bocor === 'bocor' ? 'is-leaked' : undefined}>
              {bocor === 'memeriksa' ? (
                <span aria-hidden="true" className="auth-pw-mark is-checking">
                  <LoaderCircle className="auth-spinner" />
                </span>
              ) : bocor === 'bocor' ? (
                <span aria-hidden="true" className="auth-pw-mark is-leaked">
                  <X />
                </span>
              ) : (
                tandaAturan(bocor === 'bersih')
              )}
              <span>
                {bocor === 'bocor'
                  ? 'Ditemukan di kebocoran data'
                  : bocor === 'gagal'
                    ? 'Cek kebocoran tidak tersedia saat ini'
                    : 'Tidak ditemukan di data kebocoran yang diperiksa'}
                <span className="auth-sr-only">{bocor === 'bersih' ? ', selesai' : ', belum'}</span>
              </span>
            </li>
          </ul>
        </>
      )}
      <span aria-live="polite" className="auth-sr-only">{liveText}</span>
    </div>
  )
}
