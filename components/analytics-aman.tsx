'use client'
import { Analytics } from '@vercel/analytics/next'
import Script from 'next/script'
import { usePathname } from 'next/navigation'
const AUTH=['/sign-in','/sign-up','/forgot-password','/reset-password']
export function AnalyticsAman(){
 const p=usePathname()||''
 if(AUTH.some(a=>p===a||p.startsWith(a+'/')))return null
 return <><Script src="https://www.googletagmanager.com/gtag/js?id=G-5NRM2FJHWQ" strategy="afterInteractive"/><Script id="ga4-init" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-5NRM2FJHWQ',{page_location:location.origin+location.pathname});`}</Script>{process.env.NODE_ENV==='production'&&<Analytics beforeSend={(e)=>{try{const u=new URL(e.url);u.search='';return{...e,url:u.toString()}}catch{return e}}}/>}</>
}
