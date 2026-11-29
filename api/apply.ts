// Whitelist applications for the mainnet beta. A visitor pastes a wallet address (and, if they like, an X
// handle) and it is saved with the time it arrived. Admin wallets can read the list. Nothing here lets a
// wallet into the beta: that is still the BETA_WHITELIST setting, which only the owner changes.
//
// Storage is a Redis database reached over REST (Upstash, added from Vercel's Storage tab). No shared local
// imports on purpose: these functions run as separate ES modules on Vercel.
import { verifyMessage, isAddress, type Hex } from 'viem'
import { createHash } from 'node:crypto'

const APPS = 'hagi:wl:apps', ORDER = 'hagi:wl:order'
const MAX_APPLICATIONS = 5000, PER_HOUR = 5

const storeUrl = () => (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '').replace(/\/+$/, '')
const storeToken = () => process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || ''
const ready = () => !!storeUrl() && !!storeToken()
const closed = () => process.env.WHITELIST_CLOSED === '1'

/** Runs a list of Redis commands in one round trip and returns their results in order. */
async function redis(commands: (string | number)[][]): Promise<any[]> {
  const r = await fetch(storeUrl() + '/pipeline', { method: 'POST', headers: { authorization: 'Bearer ' + storeToken(), 'content-type': 'application/json' }, body: JSON.stringify(commands) })
  if (!r.ok) throw new Error('store ' + r.status)
  const out = await r.json() as { result?: unknown; error?: string }[]
  return out.map(x => { if (x.error) throw new Error(x.error); return x.result })
}

async function readBody(req: any) {
  if (req.body) return typeof req.body === 'string' ? JSON.parse(req.body) : req.body
  const chunks: Buffer[] = []
  for await (const c of req) chunks.push(c as Buffer)
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')
}

const list = (v?: string) => (v || '').split(',').map(s => s.trim().toLowerCase()).filter(x => /^0x[0-9a-f]{40}$/.test(x))

/** Same proof the admin dashboard uses: a fresh signed message from a wallet in ADMIN_WALLETS. */
async function isAdmin(b: any): Promise<boolean> {
  const { address, message, signature } = b || {}
  if (!isAddress(address) || typeof message !== 'string' || typeof signature !== 'string') return false
  const m = /^Hagi admin sign-in\nAddress: (0x[0-9a-fA-F]{40})\nTime: (\d+)$/.exec(message)
  if (!m || m[1].toLowerCase() !== address.toLowerCase()) return false
  if (Math.abs(Date.now() - Number(m[2])) > 5 * 60_000) return false
  if (!list(process.env.ADMIN_WALLETS).includes(address.toLowerCase())) return false
  return verifyMessage({ address: address as Hex, message, signature: signature as Hex }).catch(() => false)
}

export default async function handler(req: any, res: any) {
  const reply = (status: number, data: unknown) => {
    res.statusCode = status
    res.setHeader('content-type', 'application/json')
    res.setHeader('cache-control', 'no-store')
    res.end(JSON.stringify(data))
  }
  if (req.method === 'GET') return reply(200, { open: ready() && !closed() })
  if (req.method !== 'POST') return reply(405, { error: 'POST only' })
  let b: any
  try { b = await readBody(req) } catch { return reply(400, { error: 'bad request' }) }

  try {
    // ---------- admin: read the list ----------
    if (b?.action === 'list') {
      if (!(await isAdmin(b))) return reply(403, { error: 'This wallet is not an admin' })
      if (!ready()) return reply(503, { error: 'The applications store is not connected yet' })
      const [flat] = await redis([['HGETALL', APPS]])
      const rows: { address: string; handle: string; time: number }[] = []
      for (let i = 0; i + 1 < (flat?.length ?? 0); i += 2) {
        try { const v = JSON.parse(flat[i + 1]); rows.push({ address: flat[i], handle: String(v.h || ''), time: Number(v.t) || 0 }) } catch { /* skip a broken row */ }
      }
      rows.sort((x, y) => x.time - y.time)
      return reply(200, { rows, whitelist: list(process.env.BETA_WHITELIST) })
    }

    // ---------- a visitor applies ----------
    if (!ready() || closed()) return reply(503, { error: 'Applications are not open right now.' })
    // A filled hidden field means a script, not a person. Say yes and save nothing.
    if (b?.website) return reply(200, { ok: true })
    const address = typeof b?.address === 'string' ? b.address.trim() : ''
    if (!isAddress(address)) return reply(400, { error: "That doesn't look like a wallet address. Check it and paste again." })
    const handle = typeof b?.handle === 'string' ? b.handle.trim().replace(/^@/, '') : ''
    if (handle && !/^[A-Za-z0-9_]{1,15}$/.test(handle)) return reply(400, { error: "That X handle doesn't look right." })

    // A few tries an hour per visitor. Only a salted hash of the address is kept, and only for the hour.
    const ip = String(req.headers?.['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown'
    const who = 'hagi:wl:rl:' + createHash('sha256').update('hagi-wl|' + ip + '|' + storeToken().slice(0, 12)).digest('hex').slice(0, 20)
    const [, tries, total] = await redis([['SET', who, 0, 'EX', 3600, 'NX'], ['INCR', who], ['ZCARD', ORDER]])
    if (Number(tries) > PER_HOUR) return reply(429, { error: 'Too many tries from here. Come back in an hour.' })
    if (Number(total) >= MAX_APPLICATIONS) return reply(503, { error: 'Applications are full for this round.' })

    const key = address.toLowerCase(), now = Date.now()
    const [fresh] = await redis([['HSETNX', APPS, key, JSON.stringify({ t: now, h: handle })], ['ZADD', ORDER, 'NX', now, key]])
    return reply(200, { ok: true, already: Number(fresh) !== 1 })
  } catch {
    return reply(502, { error: 'Something went wrong on our side. Try again in a minute.' })
  }
}
