import { NextResponse } from 'next/server'
export const maxDuration = 60
export const dynamic = 'force-dynamic'
const M = ['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter','https://maps.mail.ru/osm/tools/overpass/api/interpreter','https://overpass.private.coffee/api/interpreter','https://overpass.osm.jp/api/interpreter','https://overpass.openstreetmap.ru/api/interpreter']
const q = '[out:json][timeout:10];node["amenity"="cafe"](around:400,35.690,139.692)->.a;.a out body 80;node["amenity"="cafe"](around:1333,35.690,139.692)->.b;.b out body 80;node["amenity"="cafe"](around:2667,35.690,139.692)->.c;.c out body 80;node["amenity"="cafe"](around:4000,35.690,139.692)->.d;.d out body 80;'
const UA = 'tekuteku-log/1.0 (+https://app-du0000dus-projects.vercel.app)'
const V: Record<string, Record<string,string>> = { json: { 'User-Agent': UA, Accept: 'application/json' }, any: { 'User-Agent': UA, Accept: '*/*' } }
async function t(url: string, v: string) {
  const s = Date.now()
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', ...V[v] }, body: 'data=' + encodeURIComponent(q), cache: 'no-store', signal: AbortSignal.timeout(12000) })
    const b = await r.text(); let n = -1; try { n = JSON.parse(b).elements.length } catch {}
    return { url, v, status: r.status, ms: Date.now() - s, n, bytes: b.length, head: n < 0 ? b.replace(/\s+/g, ' ').slice(0, 160) : undefined }
  } catch (e: any) { return { url, v, ms: Date.now() - s, err: e?.name + ' ' + (e?.cause?.code ?? '') } }
}
export async function GET() {
  const out: any[] = []
  for (const v of ['any', 'json']) out.push(...await Promise.all(M.map(u => t(u, v))))
  const s = Date.now()
  let gsi: any
  try { const r = await fetch('https://mreversegeocoder.gsi.go.jp/reverse-geocoder/LonLatToAddress?lat=35.690&lon=139.692', { signal: AbortSignal.timeout(4000) }); gsi = { status: r.status, body: await r.text(), ms: Date.now() - s } } catch (e: any) { gsi = { err: e?.name, ms: Date.now() - s } }
  return NextResponse.json({ region: process.env.VERCEL_REGION, out, gsi })
}
