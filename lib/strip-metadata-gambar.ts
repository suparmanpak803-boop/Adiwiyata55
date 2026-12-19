// Buang metadata gambar di server sebelum disimpan (temuan audit 16,
// 20 Des 2026): EXIF (termasuk GPS), XMP, komentar, dan teks tertanam
// tidak ikut tersimpan di bucket. Murni manipulasi kontainer — piksel
// tidak di-decode/di-encode ulang, jadi kualitas foto bukti utuh dan
// tidak butuh dependensi baru (sharp hanya dependensi transitif Next,
// tidak dinyatakan di package.json proyek ini).
//
//   JPEG: buang segmen APP1 (EXIF/XMP), APP2..APP15, dan COM.
//         APP0 (JFIF) dipertahankan. Data scan sesudah SOS disalin apa
//         adanya sampai akhir berkas.
//   PNG : buang chunk eXIf, tEXt, iTXt, zTXt, tIME. Chunk lain utuh.
//   WebP: buang chunk EXIF dan XMP, bersihkan flag-nya di VP8X, dan
//         perbaiki ukuran RIFF.
//
// Bila struktur tidak dikenali/rusak, kembalikan null — pemanggil
// menolak unggahan (gagal ke arah aman) alih-alih menyimpan byte asli
// yang mungkin masih membawa EXIF.

function stripJpeg(buf: Buffer): Buffer | null {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null
  const parts: Buffer[] = [buf.subarray(0, 2)]
  let offset = 2
  while (offset < buf.length) {
    // Penanda segmen: 0xFF diikuti byte bukan 0x00/0xFF (padding).
    if (buf[offset] !== 0xff) return null
    let markerAt = offset + 1
    while (markerAt < buf.length && buf[markerAt] === 0xff) markerAt += 1
    if (markerAt >= buf.length) return null
    const marker = buf[markerAt]
    if (marker === 0xda) {
      // SOS: sisa berkas adalah data scan terkompresi + EOI.
      parts.push(buf.subarray(offset))
      return Buffer.concat(parts)
    }
    if (marker === 0xd9) {
      parts.push(buf.subarray(offset, markerAt + 1))
      return Buffer.concat(parts)
    }
    // Penanda tanpa payload: RSTn (D0-D7) dan TEM (01).
    if ((marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
      parts.push(buf.subarray(offset, markerAt + 1))
      offset = markerAt + 1
      continue
    }
    if (markerAt + 3 > buf.length) return null
    const length = buf.readUInt16BE(markerAt + 1)
    if (length < 2 || markerAt + 1 + length > buf.length) return null
    const segmentEnd = markerAt + 1 + length
    const isAppN = marker >= 0xe0 && marker <= 0xef
    const isComment = marker === 0xfe
    // Pertahankan hanya APP0 (JFIF); APP1+ bisa berisi EXIF/XMP/ICC
    // dengan data lokasi/perangkat, COM berisi teks bebas.
    if (!isComment && !(isAppN && marker !== 0xe0)) {
      parts.push(buf.subarray(offset, segmentEnd))
    }
    offset = segmentEnd
  }
  return null // tidak ada SOS/EOI: berkas terpotong
}

const PNG_BUANG = new Set(['eXIf', 'tEXt', 'iTXt', 'zTXt', 'tIME'])

function stripPng(buf: Buffer): Buffer | null {
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
  if (buf.length < 8 || !signature.every((byte, index) => buf[index] === byte)) return null
  const parts: Buffer[] = [buf.subarray(0, 8)]
  let offset = 8
  let sawIend = false
  while (offset + 12 <= buf.length) {
    const length = buf.readUInt32BE(offset)
    const type = buf.toString('ascii', offset + 4, offset + 8)
    const chunkEnd = offset + 12 + length
    if (chunkEnd > buf.length) return null
    if (!PNG_BUANG.has(type)) parts.push(buf.subarray(offset, chunkEnd))
    offset = chunkEnd
    if (type === 'IEND') {
      sawIend = true
      break
    }
  }
  return sawIend ? Buffer.concat(parts) : null
}

function stripWebp(buf: Buffer): Buffer | null {
  if (buf.length < 20) return null
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') return null
  const parts: Buffer[] = []
  let offset = 12
  let sawImage = false
  while (offset + 8 <= buf.length) {
    const type = buf.toString('ascii', offset, offset + 4)
    const size = buf.readUInt32LE(offset + 4)
    const chunkEnd = offset + 8 + size + (size % 2)
    if (chunkEnd > buf.length) return null
    if (type === 'VP8 ' || type === 'VP8L' || type === 'ANMF') sawImage = true
    if (type !== 'EXIF' && type !== 'XMP ') {
      const chunk = Buffer.from(buf.subarray(offset, chunkEnd))
      if (type === 'VP8X' && size >= 1) {
        // Byte flag VP8X: bit EXIF (0x08) dan XMP (0x04) dibersihkan
        // karena chunk-nya sudah dibuang.
        chunk[8] &= ~(0x08 | 0x04)
      }
      parts.push(chunk)
    }
    offset = chunkEnd
  }
  if (!sawImage || offset !== buf.length) return null
  const body = Buffer.concat(parts)
  const header = Buffer.alloc(12)
  header.write('RIFF', 0, 'ascii')
  header.writeUInt32LE(body.length + 4, 4)
  header.write('WEBP', 8, 'ascii')
  return Buffer.concat([header, body])
}

// Kembalikan byte bersih, atau null bila format/struktur tidak aman
// diproses. Pemanggil wajib menolak unggahan bila null.
export function stripMetadataGambar(bytes: Buffer, contentType: string): Buffer | null {
  try {
    if (contentType === 'image/jpeg') return stripJpeg(bytes)
    if (contentType === 'image/png') return stripPng(bytes)
    if (contentType === 'image/webp') return stripWebp(bytes)
    return null
  } catch {
    return null
  }
}
