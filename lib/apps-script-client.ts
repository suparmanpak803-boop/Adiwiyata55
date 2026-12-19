// Klien Apps Script untuk aksi BACA (L-02 + audit 20 Des 2026
// temuan 18): token HANYA dikirim lewat body POST, tidak pernah
// lewat query string URL (yang tercatat di log Apps Script dan
// perantara). Fallback GET lama sudah dihapus — bila Code.gs yang
// ter-deploy belum mendukung POST untuk aksi baca, permintaan
// gagal dengan pesan jelas, bukan diam-diam membocorkan token ke
// URL. Code.gs di repo (apps-script/Code.gs) sudah melayani aksi
// baca lewat doPost; pastikan versi itu yang ter-deploy.
//
// URL dari database divalidasi ulang pada SETIAP pembacaan sebelum
// token dikirim: hanya https://script.google.com/macros/s/<id>/exec
// (atau varian /u/<n>/) tanpa query/fragment/kredensial yang
// diterima, supaya baris konfigurasi yang rusak/diganti tidak bisa
// mengalihkan token ke host lain.
import { readJsonResponse } from '@/lib/api-client'
import { getAppsScriptConfig, validateAppsScriptUrl } from '@/lib/sheets-config'

export async function callAppsScriptRead<T>(action: 'classes' | 'videos' | 'summary', fields: Record<string, string | undefined> = {}): Promise<T> {
  const { url, token } = await getAppsScriptConfig()
  const urlBersih = url.trim()
  let parsedUrl: URL
  try {
    parsedUrl = new URL(urlBersih)
  } catch {
    throw new Error('URL Apps Script tersimpan tidak valid. Periksa Pengaturan Sheets.')
  }
  if (
    !validateAppsScriptUrl(urlBersih) ||
    parsedUrl.protocol !== 'https:' ||
    parsedUrl.hostname !== 'script.google.com' ||
    parsedUrl.username !== '' ||
    parsedUrl.password !== '' ||
    parsedUrl.search !== '' ||
    parsedUrl.hash !== ''
  ) {
    throw new Error('URL Apps Script tersimpan tidak valid. Periksa Pengaturan Sheets.')
  }
  const body: Record<string, unknown> = { action, token }
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined && value !== '') body[key] = value
  }
  const response = await fetch(urlBersih, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    cache: 'no-store',
    signal: AbortSignal.timeout(15_000),
    // Redirect Apps Script ke script.googleusercontent.com adalah
    // perilaku normal Web App; fetch mengikutinya dan body POST
    // tidak diteruskan ke URL redirect oleh runtime, jadi token
    // tidak masuk URL. Jangan ubah ke redirect manual tanpa
    // memeriksa ulang perilaku itu.
    redirect: 'follow',
  })
  return readJsonResponse<T>(response)
}
