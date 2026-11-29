// beta.hagitrade.xyz/whitelist: apply for the mainnet beta. One thing is asked for, a wallet address.
// The address is the design: forty empty slots under the headline that fill as the wallet is pasted or typed.
// An X handle is optional. Same look as the coming soon page.
import { useEffect, useRef, useState } from 'react'
import { Mark } from '../ui'
import './betagate.css'

// ---------- languages ----------
// The page speaks English, Chinese, Spanish and French. It follows the language picked elsewhere on Hagi
// (the same saved choice), then the visitor's browser, and can be switched at the bottom of the page.
type Lang = 'en' | 'zh' | 'es' | 'fr'
const LANGS: { k: Lang; label: string }[] = [{ k: 'en', label: 'EN' }, { k: 'zh', label: '中文' }, { k: 'es', label: 'ES' }, { k: 'fr', label: 'FR' }]
const T: Record<string, Record<Exclude<Lang, 'en'>, string>> = {
  'Enter BETA.': { zh: '进入 BETA。', es: 'Entra a la BETA.', fr: 'Rejoignez la BETA.' },
  'Paste your wallet': { zh: '粘贴你的钱包地址', es: 'Pega tu dirección', fr: 'Collez votre adresse' },
  'Apply': { zh: '申请', es: 'Solicitar', fr: 'Postuler' },
  'Sending…': { zh: '发送中…', es: 'Enviando…', fr: 'Envoi…' },
  'Clear': { zh: '清除', es: 'Borrar', fr: 'Effacer' },
  'your X handle, if you like': { zh: '你的 X 账号（选填）', es: 'tu usuario de X, si quieres', fr: 'votre pseudo X, si vous voulez' },
  "You're in line.": { zh: '你已在队列中。', es: 'Ya estás en la fila.', fr: 'Vous êtes dans la file.' },
  'Already in line.': { zh: '已在队列中。', es: 'Ya estabas en la fila.', fr: 'Déjà dans la file.' },
  "We're letting wallets in a few at a time. If yours gets picked, it opens from the front page.": { zh: '我们每次只放行少量钱包。如果你的钱包被选中，就可以从首页进入。', es: 'Dejamos entrar pocas billeteras a la vez. Si eligen la tuya, se abre desde la página principal.', fr: 'Nous laissons entrer quelques portefeuilles à la fois. Si le vôtre est choisi, il s’ouvre depuis la page d’accueil.' },
  'This wallet has applied before. One application is all you need.': { zh: '这个钱包已经申请过了，申请一次就够。', es: 'Esta billetera ya envió su solicitud. Con una basta.', fr: 'Ce portefeuille a déjà postulé. Une seule demande suffit.' },
  "Applications aren't open right now.": { zh: '申请暂未开放。', es: 'Las solicitudes no están abiertas ahora.', fr: 'Les candidatures ne sont pas ouvertes pour le moment.' },
  'Applications are not open right now.': { zh: '申请暂未开放。', es: 'Las solicitudes no están abiertas ahora.', fr: 'Les candidatures ne sont pas ouvertes pour le moment.' },
  "That isn't a wallet address. Copy your address in your wallet, then tap paste again.": { zh: '这不是钱包地址。请在钱包里复制地址，然后再点一次粘贴。', es: 'Eso no es una dirección de billetera. Copia tu dirección en tu billetera y vuelve a pegar.', fr: 'Ce n’est pas une adresse de portefeuille. Copiez votre adresse dans votre portefeuille, puis collez à nouveau.' },
  "That doesn't look like a wallet address. Check it and paste again.": { zh: '这看起来不像钱包地址。请检查后重新粘贴。', es: 'Eso no parece una dirección de billetera. Revísala y pégala de nuevo.', fr: 'Cela ne ressemble pas à une adresse de portefeuille. Vérifiez-la et collez-la à nouveau.' },
  "That X handle doesn't look right.": { zh: '这个 X 账号看起来不对。', es: 'Ese usuario de X no parece correcto.', fr: 'Ce pseudo X ne semble pas correct.' },
  'Too many tries from here. Come back in an hour.': { zh: '尝试次数过多，请一小时后再来。', es: 'Demasiados intentos desde aquí. Vuelve en una hora.', fr: 'Trop d’essais depuis ici. Revenez dans une heure.' },
  'Applications are full for this round.': { zh: '本轮申请名额已满。', es: 'Las solicitudes de esta ronda están completas.', fr: 'Les candidatures sont complètes pour ce tour.' },
  'Something went wrong on our side. Try again in a minute.': { zh: '我们这边出了点问题，请稍后再试。', es: 'Algo falló de nuestro lado. Inténtalo de nuevo en un minuto.', fr: 'Un problème est survenu de notre côté. Réessayez dans une minute.' },
  'Something went wrong. Try again in a minute.': { zh: '出了点问题，请稍后再试。', es: 'Algo salió mal. Inténtalo de nuevo en un minuto.', fr: 'Un problème est survenu. Réessayez dans une minute.' },
  'Hagi mainnet beta · Enter BETA': { zh: 'Hagi 主网测试 · 进入 BETA', es: 'Beta de Hagi en mainnet · Entra a la BETA', fr: 'Bêta mainnet de Hagi · Rejoignez la BETA' },
}
const isLang = (v: unknown): v is Lang => v === 'en' || v === 'zh' || v === 'es' || v === 'fr'
function firstLang(): Lang {
  try { const v = localStorage.getItem('hagi-lang'); if (isLang(v)) return v } catch { /* private mode */ }
  for (const l of navigator.languages || [navigator.language]) { const k = (l || '').slice(0, 2).toLowerCase(); if (isLang(k)) return k }
  return 'en'
}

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
  const [lang, setLang] = useState<Lang>(firstLang)
  const t = (s: string) => lang === 'en' ? s : T[s]?.[lang] ?? s
  const pickLang = (l: Lang) => { setLang(l); try { localStorage.setItem('hagi-lang', l) } catch { /* private mode */ } }
  const box = useRef<HTMLInputElement>(null)
  const full = hex.length === 40
  useEffect(() => {
    document.documentElement.style.zoom = '1'; document.body.style.background = '#f6f7fc'
    fetch('/api/apply').then(r => r.json()).then(j => setOpen(!!j.open)).catch(() => { /* let them try */ })
    return () => { document.documentElement.style.zoom = ''; document.body.style.background = '' }
  }, [])

  useEffect(() => { document.title = t('Hagi mainnet beta · Enter BETA'); document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang; return () => { document.documentElement.lang = 'en' } }, [lang]) // eslint-disable-line react-hooks/exhaustive-deps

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

  const langs = <div className="wl8-langs">{LANGS.map(x => <button key={x.k} type="button" className={x.k === lang ? 'on' : ''} onClick={() => pickLang(x.k)} lang={x.k === 'zh' ? 'zh-CN' : x.k}>{x.label}</button>)}</div>
  // Chinese characters are about twice as wide as Latin letters, so they count double.
  const wide = (s: string) => [...s].reduce((n, ch) => n + (ch.charCodeAt(0) > 0x2e7f ? 2.2 : 1), 0)
  const title = (s: string) => <h1 className={wide(t(s)) > 15 ? 'long' : ''}>{t(s)}</h1>
  const head = <a className="bg8-lg" href="/"><Mark leaf="#566eba" block="#a9b6e4" size={34} />hagi</a>
  if (done || !open) return (
    <div className="bg8 wl8"><div className="bg8-glow" /><div className="bg8-in">{head}
      {title(done === 'new' ? "You're in line." : done ? 'Already in line.' : 'Enter BETA.')}
      <p className="bg8-wl">{t(done === 'new' ? "We're letting wallets in a few at a time. If yours gets picked, it opens from the front page." : done ? 'This wallet has applied before. One application is all you need.' : "Applications aren't open right now.")}</p>
    </div>{langs}</div>
  )

  return (
    <div className="bg8 wl8">
      <div className="bg8-glow" />
      <div className="bg8-in">
        {head}
        {title('Enter BETA.')}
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
            <span>@</span><input value={handle} onChange={e => setHandle(e.target.value.replace(/^@/, ''))} placeholder={t('your X handle, if you like')} aria-label="X handle (optional)" autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} maxLength={15} tabIndex={full ? 0 : -1} />
          </div>
          <button className="wl8-go" disabled={busy}>{t(busy ? 'Sending…' : full ? 'Apply' : 'Paste your wallet')}</button>
          {hex && !busy && <button type="button" className="wl8-clear" onClick={() => { setHex(''); setErr(''); box.current?.focus() }}>{t('Clear')}</button>}
        </form>
        {err && <p className="bg8-err">{t(err)}</p>}
      </div>
      {langs}
    </div>
  )
}
