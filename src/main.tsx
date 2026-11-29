import React, { Suspense, lazy, useEffect, useState } from 'react'
import ReactDOM from 'react-dom/client'
import '@fontsource-variable/inter/opsz.css'
import './styles.css'
import App from './App'
import { IS_MAINNET } from './chain'
import { useBetaGate } from './pages/BetaGate'
import { Store } from './store'
import { listenForInstall } from './install'

listenForInstall()
// Offline shell and cached proving files. Only in a real build, so local development always gets fresh code.
if (import.meta.env.PROD && 'serviceWorker' in navigator) addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => { /* optional */ }) })

// The admin dashboard is unlisted (#/admin), loads separately, and only opens after an admin wallet signs in.
const Admin = lazy(() => import('./pages/AdminGate'))
const isAdmin = () => location.hash.split('?')[0] === '#/admin'

// The Oculus (the HELL burn window) lives on its own subdomain, oculus.hagitrade.xyz. #/oculus opens it anywhere.
const Hell = lazy(() => import('./pages/Oculus'))
const isHell = () => /^(oculus|hellwindow)\./.test(location.hostname) || ['#/oculus', '#/hell'].includes(location.hash.split('?')[0])

// beta.hagitrade.xyz/whitelist: the application page for the mainnet beta. It needs no wallet and no app state.
const Whitelist = lazy(() => import('./pages/Whitelist'))
const isWhitelist = () => location.pathname.replace(/\/+$/, '') === '/whitelist'

// The mainnet beta is invite-only for now: everyone sees "coming soon", whitelisted wallets sign in past it.
const BetaGate = lazy(() => import('./pages/BetaGate'))
// On the beta the coming soon page is the landing page: it shows at the front door for everyone, and the
// testnet landing page never renders there. Whitelisted wallets go from it into the app.
const atDoor = () => { const h = location.hash.split('?')[0]; return h === '' || h === '#' || h === '#/' || h === '#/home' }
function Gated() {
  const { passed, pass } = useBetaGate()
  const [door, setDoor] = useState(atDoor)
  useEffect(() => { const f = () => setDoor(atDoor()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  return passed && !door ? <App /> : <Suspense fallback={null}><BetaGate onPass={pass} /></Suspense>
}

function Root() {
  const [admin, setAdmin] = useState(isAdmin)
  const [hell, setHell] = useState(isHell)
  useEffect(() => { const f = () => { setAdmin(isAdmin()); setHell(isHell()) }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  if (isWhitelist()) return <Suspense fallback={null}><Whitelist /></Suspense>
  if (hell) return <Suspense fallback={null}><Hell /></Suspense>
  return admin ? <Suspense fallback={null}><Admin /></Suspense> : <Store>{IS_MAINNET ? <Gated /> : <App />}</Store>
}

ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><Root /></React.StrictMode>)
