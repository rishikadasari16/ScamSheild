import { useEffect, useState } from 'react'
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'
import { AppShell, navItems } from './components/layout/AppShell'
import { Button } from './components/ui'
import { api } from './services/api'
import type { HealthResponse, ToastMessage } from './types'
import { Overview } from './pages/Overview'
import { ScorePayment } from './pages/ScorePayment'
import { TransactionMonitor } from './pages/TransactionMonitor'
import { ModelPerformance } from './pages/ModelPerformance'
import { HowItWorks } from './pages/HowItWorks'

function getPath() { const path = window.location.pathname; return navItems.some((item) => item.path === path) ? path : '/' }

export function App() {
  const [path, setPath] = useState(getPath)
  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [darkMode, setDarkMode] = useState(true)
  const [toast, setToast] = useState<ToastMessage | null>(null)
  useEffect(() => { const check = () => api.health().then(setHealth).catch(() => setHealth(null)); check(); const interval = window.setInterval(check, 30000); return () => window.clearInterval(interval) }, [])
  useEffect(() => { document.documentElement.dataset.theme = darkMode ? 'dark' : 'light' }, [darkMode])
  useEffect(() => { if (!toast) return; const timer = window.setTimeout(() => setToast(null), 4200); return () => window.clearTimeout(timer) }, [toast])
  const navigate = (nextPath: string) => { if (nextPath === path) return; window.history.pushState({}, '', nextPath); setPath(nextPath) }
  useEffect(() => { const onPopState = () => setPath(getPath()); window.addEventListener('popstate', onPopState); return () => window.removeEventListener('popstate', onPopState) }, [])
  const page = path === '/score' ? <ScorePayment onToast={setToast} /> : path === '/monitor' ? <TransactionMonitor /> : path === '/performance' ? <ModelPerformance /> : path === '/how-it-works' ? <HowItWorks /> : <Overview health={health} onNavigate={navigate} onToast={setToast} />
  return <><AppShell path={path} health={health} darkMode={darkMode} onToggleTheme={() => setDarkMode((value) => !value)} onNavigate={navigate} onToast={setToast}>{page}</AppShell>{toast && <div className={`toast toast-${toast.tone}`} role="status"><span className="toast-icon">{toast.tone === 'success' ? <CheckCircle2 size={17} /> : toast.tone === 'danger' ? <AlertTriangle size={17} /> : <Info size={17} />}</span><div><strong>{toast.title}</strong><span>{toast.message}</span></div><Button variant="ghost" size="sm" onClick={() => setToast(null)} aria-label="Dismiss notification"><X size={15} /></Button></div>}</>
}
