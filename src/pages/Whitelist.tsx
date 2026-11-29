// beta.hagitrade.xyz/whitelist: apply for the mainnet beta. One thing is asked for, a wallet address.
// An X handle is optional. Same look as the coming soon page.
import { useEffect, useState } from 'react'
import { Mark } from '../ui'
import './betagate.css'

export default function Whitelist() {
  const [address, setAddress] = useState('')
  const [handle, setHandle] = useState('')
  const [trap, setTrap] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [done, setDone] = useState<'' | 'new' | 'already'>('')
  const [open, setOpen] = useState(true)
  useEffect(() => {
    document.title = 'Hagi mainnet beta · Whitelist'; document.documentElement.style.zoom = '1'; document.body.style.background = '#f6f7fc'
    fetch('/api/apply').then(r => r.json()).then(j => setOpen(!!j.open)).catch(() => { /* let them try */ })
    return () => { document.documentElement.style.zoom = ''; document.body.style.background = '' }
  }, [])

  const apply = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('')
    const a = address.trim()
    if (!/^0x[0-9a-fA-F]{40}$/.test(a)) return setErr('Paste a full wallet address. It starts with 0x and has 42 characters.')
    setBusy(true)
    try {
      const r = await fetch('/api/apply', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ address: a, handle: handle.trim(), website: trap }) })
      const j = await r.json().catch(() => ({}))
      if (!r.ok || !j.ok) throw new Error(j.error || 'Something went wrong. Try again in a minute.')
      setDone(j.already ? 'already' : 'new')
    } catch (x: any) { setErr(String(x?.message || x)) } finally { setBusy(false) }
  }

  return (
    <div className="bg8 wl8">
      <div className="bg8-glow" />
      <div className="bg8-in">
        <a className="bg8-lg" href="/"><Mark leaf="#566eba" block="#a9b6e4" size={34} />hagi</a>
        {done ? <>
          <h1>{done === 'new' ? "You're in line." : 'Already in line.'}</h1>
          <p className="bg8-wl">{done === 'new' ? "We're letting wallets in a few at a time. If yours gets picked, it opens from the front page." : 'This wallet has applied before. One application is all you need.'}</p>
        </> : !open ? <>
          <h1>Enter BETA.</h1>
          <p className="bg8-wl">Applications aren't open right now.</p>
        </> : <>
          <h1>Enter BETA.</h1>
          <form onSubmit={apply} noValidate>
            <input className="wl8-in" value={address} onChange={e => setAddress(e.target.value)} placeholder="Paste your wallet address" aria-label="Wallet address" autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} maxLength={42} inputMode="text" />
            <input className="wl8-in sm" value={handle} onChange={e => setHandle(e.target.value)} placeholder="X handle, if you like" aria-label="X handle (optional)" autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} maxLength={16} />
            <input className="wl8-trap" value={trap} onChange={e => setTrap(e.target.value)} name="website" tabIndex={-1} autoComplete="off" aria-hidden />
            <button className="wl8-go" disabled={busy}>{busy ? 'Sending…' : 'Apply'}</button>
          </form>
          {err && <p className="bg8-err">{err}</p>}
        </>}
      </div>
    </div>
  )
}
