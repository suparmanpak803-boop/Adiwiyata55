import { NextResponse } from 'next/server'
import { tokenCronValid } from '@/lib/cron-auth'
import { jalankanRetensi } from '@/lib/retensi-privasi'
export const dynamic='force-dynamic'
export async function GET(req:Request){if(!tokenCronValid(req.headers.get('authorization')))return NextResponse.json({error:'Tidak berwenang'},{status:401});const hasil=await jalankanRetensi('cron-retensi',false);return NextResponse.json({ok:true,hasil})}
