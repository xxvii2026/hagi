// beta.hagitrade.xyz/whitelist: apply for the mainnet beta. One thing is asked for, a wallet address.
// The address is the design: forty empty slots under the headline that fill as the wallet is pasted or typed.
// An X handle is optional. Same look as the coming soon page.
import { useEffect, useRef, useState } from 'react'
import { Mark } from '../ui'
import './betagate.css'

/** Whatever was pasted or typed, down to the forty characters after "0x". */
const clean = (s: string) => s.replace(/\s+/g, '').replace(/^0x/i, '').replace(/[^0-9a-fA-F]/g, '').slice(0, 40)

export default function Whitelist() {
  const [hex, setHex] = useState('')
  const [handle, setHandle] = useState('')
  const [trap, setTrap] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [shake, setShake] = useState(false)
  const [focus, setFocus] = useState(false)
  const [done, setDone] = useState<'' | 'new' | 'already'>('')
  const [open, setOpen] = useState(true)
  const box = useRef<HTMLInputElement>(null)
  const full = hex.length === 40
  useEffect(() => {
    document.title = 'Hagi mainnet beta · Enter BETA'; document.documentElement.style.zoom = '1'; document.body.style.background = '#f6f7fc'
    fetch('/api/apply').then(r => r.json()).then(j => setOpen(!!j.open)).catch(() => { /* let them try */ })
    return () => { document.documentElement.style.zoom = ''; document.body.style.background = '' }
  }, [])

  const nope = (m: string) => { setErr(m); setShake(true); setTimeout(() => setShake(false), 450) }
  const take = (s: string) => { setErr(''); setHex(clean(s)) }
  const paste = async () => {
    try {
      const t = await navigator.clipboard.readText()
      if (clean(t).length === 40) return take(t)
      nope("That isn't a wallet address. Copy your address in your wallet, then tap paste again.")
    } catch { box.current?.focus() /* no clipboard permission: they paste into the slots themselves */ }
  }
  const apply = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('')
    if (!full) return void paste()
    setBusy(true)
    try {
      const r = await fetch('/api/apply', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ address: '0x' + hex, handle: handle.trim(), website: trap }) })
      const j = await r.json().catch(() => ({}))
      if (!r.ok || !j.ok) throw new Error(j.error || 'Something went wrong. Try again in a minute.')
      setDone(j.already ? 'already' : 'new')
    } catch (x: any) { nope(String(x?.message || x)) } finally { setBusy(false) }
  }

  const head = <a className="bg8-lg" href="/"><Mark leaf="#566eba" block="#a9b6e4" size={34} />hagi</a>
  if (done || !open) return (
    <div className="bg8 wl8"><div className="bg8-glow" /><div className="bg8-in">{head}
      <h1>{done === 'new' ? "You're in line." : done ? 'Already in line.' : 'Enter BETA.'}</h1>
      <p className="bg8-wl">{done === 'new' ? "We're letting wallets in a few at a time. If yours gets picked, it opens from the front page." : done ? 'This wallet has applied before. One application is all you need.' : "Applications aren't open right now."}</p>
    </div></div>
  )

  return (
    <div className="bg8 wl8">
      <div className="bg8-glow" />
      <div className="bg8-in">
        {head}
        <h1>Enter BETA.</h1>
        <form onSubmit={apply} noValidate>
          <label className={'wl8-slots' + (shake ? ' no' : '') + (full ? ' full' : '') + (focus ? ' on' : '')} aria-label="Your wallet address">
            <span className="wl8-0x">0x</span>
            <span className="wl8-grid" aria-hidden>
              {Array.from({ length: 40 }, (_, i) => <i key={i + ':' + (hex[i] || '')} className={(hex[i] ? 'f' : '') + (i === hex.length ? ' c' : '') + (i % 4 === 3 ? ' g' : '')} style={hex[i] ? { animationDelay: Math.min(i * 14, 560) + 'ms' } : undefined}>{hex[i] || ''}</i>)}
            </span>
            <input ref={box} className="wl8-box" value={hex} onChange={e => take(e.target.value)} onPaste={e => { e.preventDefault(); take(e.clipboardData.getData('text')) }}
              onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} inputMode="text" aria-label="Wallet address" />
          </label>
          <input className="wl8-trap" value={trap} onChange={e => setTrap(e.target.value)} name="website" tabIndex={-1} autoComplete="off" aria-hidden />
          <div className={'wl8-more' + (full ? ' show' : '')}>
            <span>@</span><input value={handle} onChange={e => setHandle(e.target.value.replace(/^@/, ''))} placeholder="your X handle, if you like" aria-label="X handle (optional)" autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} maxLength={15} tabIndex={full ? 0 : -1} />
          </div>
          <button className="wl8-go" disabled={busy}>{busy ? 'Sending…' : full ? 'Apply' : 'Paste your wallet'}</button>
          {hex && !busy && <button type="button" className="wl8-clear" onClick={() => { setHex(''); setErr(''); box.current?.focus() }}>Clear</button>}
        </form>
        {err && <p className="bg8-err">{err}</p>}
      </div>
    </div>
  )
}
