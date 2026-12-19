'use client'

import { useState, useTransition, type FormEvent, type KeyboardEvent } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Check, Search, ShieldCheck, UserPlus, Users } from 'lucide-react'
import { addBulkPetugas, searchAdminUsers, setJenisPengguna, updateAdminUserRole, type BulkPetugasResult } from '@/app/actions/admin-users'
import { parseBulkPetugasRows, resolveBulkDurasi } from '@/lib/bulk-petugas'
import type { ManagedAccount, ManagedPortalRole } from '@/lib/admin-user-management'
import type { JenisPengguna } from '@/lib/auth/access'
import { DatePicker } from '@/components/date-picker'

type AccountDraft = { role: ManagedPortalRole; jenisPengguna: JenisPengguna; className: string; expiresOn: string }

const roleLabels: Record<ManagedPortalRole, string> = {
  admin: 'Admin',
  petugas: 'Petugas',
  pengunjung: 'Pengunjung',
}

const jenisLabels: Record<JenisPengguna, string> = {
  siswa: 'Siswa',
  guru: 'Guru',
  staff_tu: 'Staff TU',
}

export function AdminUserManagement({ initialAccounts, classes, currentUserId }: {
  initialAccounts: ManagedAccount[]
  classes: string[]
  currentUserId: string
}) {
  const router = useRouter()
  const [accounts, setAccounts] = useState(initialAccounts)
  const [drafts, setDrafts] = useState<Record<string, AccountDraft>>({})
  const [search, setSearch] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [savingId, setSavingId] = useState<string | null>(null)
  const [savingJenisId, setSavingJenisId] = useState<string | null>(null)
  const [searchPending, startSearch] = useTransition()
  const [savePending, startSave] = useTransition()
  const [saveJenisPending, startSaveJenis] = useTransition()
  const [bulkEmails, setBulkEmails] = useState('')
  const [bulkClass, setBulkClass] = useState('')
  const [bulkExpires, setBulkExpires] = useState('')
  const [bulkResult, setBulkResult] = useState<Extract<BulkPetugasResult, { success: true }> | null>(null)
  const [bulkPending, startBulk] = useTransition()
  const bulkParsed = parseBulkPetugasRows(bulkEmails)
  const bulkToday = new Date().toISOString().slice(0, 10)

  function getDraft(account: ManagedAccount): AccountDraft {
    return drafts[account.id] ?? { role: account.role, jenisPengguna: account.jenisPengguna, className: account.className ?? '', expiresOn: account.expiresOn ?? '' }
  }

  function updateDraft(account: ManagedAccount, change: Partial<AccountDraft>) {
    setDrafts((current) => ({
      ...current,
      [account.id]: { ...(current[account.id] ?? getDraft(account)), ...change },
    }))
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage('')
    setError('')
    startSearch(async () => {
      try {
        const result = await searchAdminUsers(search)
        if (!result.success) throw new Error(result.error)
        setAccounts(result.accounts)
        setDrafts({})
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'Pencarian akun belum berhasil. Periksa koneksi, lalu coba lagi.')
      }
    })
  }

  function handleSearchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' && (event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault()
  }

  function submitBulk(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage('')
    setError('')
    setBulkResult(null)
    startBulk(async () => {
      try {
        const result = await addBulkPetugas({ emailText: bulkEmails, className: bulkClass, expiresOn: bulkExpires || null })
        if (!result.success) throw new Error(result.error)
        setBulkResult(result)
        // Perbarui daftar di bawah supaya peran baru langsung terlihat
        // tanpa harus mencari ulang; akun yang tidak tampil di daftar
        // tetap tersimpan di server. Peran tiap baris mengikuti yang
        // diminta (admin atau petugas); masa berlaku mengikuti durasi
        // per baris, atau tanggal global bila barisnya tidak punya durasi.
        const changed = new Set([...result.ditambahkan, ...result.diperbarui])
        if (changed.size > 0) {
          const todayJakarta = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date())
          const rowByEmail = new Map(bulkParsed.baris.map((row) => [row.email, row]))
          setAccounts((current) => current.map((item) => {
            const row = rowByEmail.get(item.email.toLowerCase())
            if (!row || !changed.has(item.email.toLowerCase())) return item
            const expiresRow = resolveBulkDurasi(row.durasi, todayJakarta)
            if (row.peran === 'admin') {
              return { ...item, role: 'admin' as const, className: null, expiresOn: (expiresRow ?? bulkExpires) || null }
            }
            return { ...item, role: 'petugas' as const, className: bulkClass, expiresOn: (expiresRow ?? bulkExpires) || null }
          }))
        }
        setBulkEmails('')
        router.refresh()
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'Penambahan petugas massal belum berhasil. Periksa koneksi, lalu coba lagi.')
      }
    })
  }

  function saveAccount(event: FormEvent<HTMLFormElement>, account: ManagedAccount) {
    event.preventDefault()
    const draft = getDraft(account)
    setSavingId(account.id)
    setMessage('')
    setError('')
    startSave(async () => {
      try {
        const result = await updateAdminUserRole({ userId: account.id, role: draft.role, className: draft.className, expiresOn: draft.expiresOn || null })
        if (!result.success) throw new Error(result.error)
        setAccounts((current) => current.map((item) => item.id === account.id ? {
          ...item,
          role: draft.role,
          className: draft.role === 'petugas' ? draft.className : null,
          expiresOn: draft.role === 'petugas' ? draft.expiresOn || null : null,
        } : item))
        setDrafts((current) => {
          const next = { ...current }
          delete next[account.id]
          return next
        })
        setMessage(`Akses ${account.name} berhasil diperbarui.`)
        router.refresh()
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'Perubahan akses belum berhasil disimpan. Periksa koneksi, lalu coba lagi.')
      } finally {
        setSavingId(null)
      }
    })
  }

  // Simpan jenis terpisah dari simpan peran: alur simpan peran di atas
  // tidak berubah, dan kegagalan salah satunya tidak menimpa yang lain.
  function saveJenis(event: FormEvent<HTMLFormElement>, account: ManagedAccount) {
    event.preventDefault()
    const draft = getDraft(account)
    setSavingJenisId(account.id)
    setMessage('')
    setError('')
    startSaveJenis(async () => {
      try {
        const result = await setJenisPengguna(account.id, draft.jenisPengguna)
        if (!result.success) throw new Error(result.error)
        setAccounts((current) => current.map((item) => item.id === account.id ? { ...item, jenisPengguna: draft.jenisPengguna } : item))
        setMessage(`Jenis pengguna ${account.name} berhasil disimpan sebagai ${jenisLabels[draft.jenisPengguna]}.`)
        router.refresh()
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'Jenis pengguna belum berhasil disimpan. Periksa koneksi, lalu coba lagi.')
      } finally {
        setSavingJenisId(null)
      }
    })
  }

  return (
    <main className="user-admin-page">
      <header className="user-admin-header">
        <a className="slider-admin-back" href="/"><ArrowLeft aria-hidden="true" /> Kembali ke portal</a>
        <div className="slider-admin-title-row">
          <span className="slider-admin-mark"><ShieldCheck aria-hidden="true" /></span>
          <div><span className="eyebrow">PENGATURAN ADMIN</span><h1>Akses Pengguna</h1></div>
        </div>
        <p>Atur peran, jenis pengguna, dan kelas yang menjadi tanggung jawab setiap petugas.</p>
      </header>

      <section className="user-admin-overview" aria-label="Tentang pengelolaan akses">
        <span className="user-admin-overview-mark"><Users aria-hidden="true" /></span>
        <div><strong>{accounts.length} akun ditampilkan</strong><p>Perubahan akses berlaku pada permintaan berikutnya. Akun Petugas harus memiliki kelas aktif.</p></div>
      </section>

      {(message || error) && <p className={`user-admin-feedback${error ? ' is-error' : ''}`} role={error ? 'alert' : 'status'}>{message || error}</p>}

      <form className="user-admin-search" onSubmit={submitSearch} role="search">
        <label htmlFor="user-admin-search-input" className="sr-only">Cari nama atau email akun</label>
        <Search aria-hidden="true" />
        <input id="user-admin-search-input" type="search" value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={handleSearchKeyDown} placeholder="Cari nama atau email akun" />
        <button className="secondary-button" type="submit" disabled={searchPending}>{searchPending ? 'Mencari…' : 'Cari akun'}</button>
      </form>
      <p className="user-admin-search-hint">Maksimal 250 hasil per pencarian. Gunakan nama atau email untuk menemukan akun.</p>

      <section className="user-admin-bulk" aria-label="Tambah petugas massal">
        <div className="user-admin-bulk-heading">
          <span className="user-admin-overview-mark"><UserPlus aria-hidden="true" /></span>
          <div><h2>Tambah petugas massal</h2><p>Tempel daftar email, satu per baris. Tulis email saja untuk Petugas, atau email|peran|durasi untuk mengatur peran dan masa berlaku tiap baris. Baris Admin tidak memakai kelas tugas. Jenis pengguna tiap akun tidak diubah.</p></div>
        </div>
        <form className="user-admin-bulk-form" onSubmit={submitBulk}>
          <label className="user-admin-field user-admin-bulk-emails"><span>Daftar email</span>
            <textarea value={bulkEmails} disabled={bulkPending} rows={6} placeholder={'contoh@sekolah.id|petugas|30hari'} onChange={(event) => setBulkEmails(event.target.value)} aria-describedby="user-admin-bulk-hint" />
            <small id="user-admin-bulk-hint">Format tiap baris: email, atau email|peran|durasi. Peran: admin atau petugas (kosong = petugas). Durasi: 20hari, angka saja (20 = 20 hari), tanggal 2026-12-27, atau kosong = memakai tanggal global di samping (kosong = tidak dibatasi). Maksimal 100 email. Hanya akun yang sudah pernah masuk yang bisa diproses — akun yang belum pernah login akan dilaporkan supaya diminta login dulu sekali. Akun admin tidak pernah diturunkan lewat kiriman massal, dan masa berlaku Admin hanya tercatat — Admin tidak otomatis kedaluwarsa.</small>
          </label>
          <div className="user-admin-bulk-row">
            <label className="user-admin-field"><span>Kelas tugas</span><select value={bulkClass} required disabled={bulkPending} onChange={(event) => setBulkClass(event.target.value)}>
              <option value="" disabled>Pilih kelas</option>{classes.map((className) => <option value={className} key={className}>{className}</option>)}
            </select></label>
            <label className="user-admin-field"><span>Peran berlaku sampai</span><DatePicker clearable disabled={bulkPending} label="Peran berlaku sampai" min={bulkToday} onChange={setBulkExpires} value={bulkExpires} /><small>Kosongkan jika masa tugas tidak dibatasi.</small></label>
            <div className="user-admin-save-wrap">
              <button className="primary-button" type="submit" disabled={bulkPending || bulkParsed.baris.length === 0 || !bulkClass}>
                {bulkPending ? 'Memproses…' : <><UserPlus aria-hidden="true" /> Proses {bulkParsed.baris.length > 0 ? `${bulkParsed.baris.length} email` : 'daftar email'}</>}
              </button>
              {bulkParsed.tidakValid.length > 0 && <small>{bulkParsed.tidakValid.length} baris berformat tidak valid dan akan dilewati.</small>}
            </div>
          </div>
        </form>
        {bulkResult && <div className="user-admin-bulk-result" role="status">
          <p><strong>Hasil pemrosesan:</strong> {bulkResult.ringkasan.ditambahkan} ditambahkan, {bulkResult.ringkasan.diperbarui} diperbarui, {bulkResult.ringkasan.dilewati} dilewati, {bulkResult.ringkasan.tidakDitemukan} tidak ditemukan, {bulkResult.ringkasan.gagal} gagal.</p>
          {bulkResult.tidakDitemukan.length > 0 && <div className="user-admin-bulk-group"><strong>Tidak ditemukan — minta pemiliknya masuk sekali, lalu kirim lagi:</strong><ul>{bulkResult.tidakDitemukan.map((email) => <li key={email}>{email}</li>)}</ul></div>}
          {bulkResult.gagal.length > 0 && <div className="user-admin-bulk-group is-error"><strong>Gagal:</strong><ul>{bulkResult.gagal.map((item) => <li key={item.email}>{item.email} — {item.alasan}</li>)}</ul></div>}
          {bulkResult.dilewati.length > 0 && <div className="user-admin-bulk-group"><strong>Dilewati:</strong><ul>{bulkResult.dilewati.map((item) => <li key={item.email}>{item.email} — {item.alasan}</li>)}</ul></div>}
        </div>}
      </section>

      {accounts.length > 0 ? <section className="user-admin-list" aria-label="Daftar akun">
        {accounts.map((account) => {
          const draft = getDraft(account)
          const isSaving = savePending && savingId === account.id
          const isSavingJenis = saveJenisPending && savingJenisId === account.id
          return <article className="user-admin-card" key={account.id}>
            <div className="user-admin-card-heading">
              <span className="user-admin-avatar" aria-hidden="true">{account.name.trim().slice(0, 1).toUpperCase() || '?'}</span>
              <div className="user-admin-identity"><h2>{account.name}</h2><p>{account.email}</p></div>
              <span className="user-admin-role-badge">{jenisLabels[account.jenisPengguna]}</span>
              <span className={`user-admin-role-badge role-${account.role}`}>{roleLabels[account.role]}</span>
            </div>
            <form className="user-admin-controls" onSubmit={(event) => saveAccount(event, account)}>
              <label className="user-admin-field"><span>Peran akun</span><select value={draft.role} disabled={account.id === currentUserId || isSaving} onChange={(event) => updateDraft(account, { role: event.target.value as ManagedPortalRole })}>
                <option value="admin">Admin</option><option value="petugas">Petugas</option><option value="pengunjung">Pengunjung</option>
              </select></label>
              {draft.role === 'petugas' && <>
                <label className="user-admin-field"><span>Kelas tugas</span><select value={draft.className} required disabled={isSaving} onChange={(event) => updateDraft(account, { className: event.target.value })}>
                  <option value="" disabled>Pilih kelas</option>{classes.map((className) => <option value={className} key={className}>{className}</option>)}
                </select></label>
                <label className="user-admin-field"><span>Peran berlaku sampai</span><DatePicker clearable disabled={isSaving} label="Peran berlaku sampai" min={new Date().toISOString().slice(0, 10)} onChange={(value) => updateDraft(account, { expiresOn: value })} value={draft.expiresOn} /><small>Kosongkan jika masa tugas tidak dibatasi.</small></label>
              </>}
              <div className="user-admin-save-wrap">
                <button className="primary-button" type="submit" disabled={isSaving || savePending || isSavingJenis || (draft.role === 'petugas' && !draft.className)}>
                  {isSaving ? 'Menyimpan…' : <><Check aria-hidden="true" /> Simpan akses</>}
                </button>
                {account.id === currentUserId && <small>Peran Admin akun aktif tidak dapat diturunkan dari panel ini.</small>}
              </div>
            </form>
            <form className="user-admin-controls user-admin-jenis-controls" onSubmit={(event) => saveJenis(event, account)}>
              <label className="user-admin-field"><span>Jenis pengguna</span>
                {/* Jenis boleh diubah untuk akun sendiri, tidak seperti Peran di atas. */}
                <select value={draft.jenisPengguna} disabled={isSaving || isSavingJenis} onChange={(event) => updateDraft(account, { jenisPengguna: event.target.value as JenisPengguna })}>
                  <option value="siswa">Siswa</option><option value="guru">Guru</option><option value="staff_tu">Staff TU</option>
                </select>
              </label>
              <div className="user-admin-save-wrap">
                <button className="primary-button" type="submit" disabled={isSaving || isSavingJenis}>
                  {isSavingJenis ? 'Menyimpan…' : <><Check aria-hidden="true" /> Simpan jenis</>}
                </button>
              </div>
            </form>
          </article>
        })}
      </section> : <div className="user-admin-empty"><span><Search aria-hidden="true" /></span><strong>Akun tidak ditemukan</strong><p>Coba nama atau email lain, atau kosongkan pencarian untuk melihat daftar akun.</p><button className="text-button" type="button" onClick={() => setSearch('')}>Tampilkan semua akun</button></div>}
    </main>
  )
}
