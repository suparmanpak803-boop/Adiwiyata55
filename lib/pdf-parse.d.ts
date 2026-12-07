// Deklarasi tipe untuk impor subpath pdf-parse, karena paket
// pdf-parse tidak membawa tipe sendiri. Dipakai lewat
// 'pdf-parse/lib/pdf-parse.js' (bukan 'pdf-parse') supaya bundler
// Next.js tidak ikut memproses berkas uji bawaan paket itu.
declare module 'pdf-parse/lib/pdf-parse.js' {
  type PdfParseHasil = {
    text: string
    numpages: number
    numrender: number
    info: unknown
    metadata: unknown
    version: string
  }
  const pdfParse: (data: Buffer | Uint8Array, options?: Record<string, unknown>) => Promise<PdfParseHasil>
  export default pdfParse
}
