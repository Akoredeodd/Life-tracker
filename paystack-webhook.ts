// Supabase Edge Function: paystack-webhook
// Paystack calls this after every successful payment. It checks the signature,
// then gives that account paid access. Keep "Verify JWT" OFF for this function.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const enc = new TextEncoder()
async function hmac(secret, body) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-512' }, false, ['sign'])
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(body))
  return [...new Uint8Array(sig)].map(b => b.toString(16).padStart(2, '0')).join('')
}

async function handle(req, sb, env) {
  const body = await req.text()
  const sig = req.headers.get('x-paystack-signature') || ''
  if (!env.PAYSTACK_SECRET_KEY || sig !== await hmac(env.PAYSTACK_SECRET_KEY, body)) return new Response('bad signature', { status: 401 })
  const ev = JSON.parse(body)
  if (ev.event !== 'charge.success') return new Response('ignored', { status: 200 })
  const d = ev.data || {}
  const uid = d.metadata && d.metadata.uid
  if (d.status !== 'success' || !/^[0-9a-f-]{36}$/i.test(uid || '')) return new Response('no user', { status: 200 })
  if (d.currency !== env.PAY_CURRENCY || Number(d.amount) < Number(env.MIN_AMOUNT)) return new Response('amount mismatch', { status: 200 })
  const ins = await sb.from('motion_payments').insert({ ref: d.reference, user_id: uid, amount: d.amount, currency: d.currency })
  if (ins.error) return new Response(ins.error.code === '23505' ? 'duplicate' : 'db error', { status: ins.error.code === '23505' ? 200 : 500 })
  const cur = await sb.from('motion_access').select('paid_until').eq('user_id', uid).maybeSingle()
  let base = new Date()
  if (cur.data && new Date(cur.data.paid_until) > base) base = new Date(cur.data.paid_until)
  base.setDate(base.getDate() + Number(env.PAID_DAYS || 31))
  const up = await sb.from('motion_access').upsert({ user_id: uid, paid_until: base.toISOString(), last_ref: d.reference })
  if (up.error) {
    await sb.from('motion_payments').delete().eq('ref', d.reference)
    return new Response('db error', { status: 500 })
  }
  return new Response('ok', { status: 200 })
}

Deno.serve((req) => handle(req, createClient(Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')), Deno.env.toObject()))
