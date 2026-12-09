import { useState, type ReactNode } from 'react'
import { Activity, Bell, ChevronRight, CircleHelp, Gauge, LayoutDashboard, Menu, Moon, PanelLeftClose, PanelLeftOpen, Radar, Settings, ShieldCheck, SlidersHorizontal, Sun, X } from 'lucide-react'
import type { HealthResponse, ToastMessage } from '../../types'
import { Button, ConnectionPill, StatusBadge } from '../ui'

export const navItems = [
  { path: '/', label: 'Overview', icon: LayoutDashboard },
  { path: '/score', label: 'Score a Payment', icon: Gauge },
  { path: '/monitor', label: 'Transaction Monitor', icon: Activity },
  { path: '/performance', label: 'Model Performance', icon: Radar },
  { path: '/how-it-works', label: 'How It Works', icon: CircleHelp },
]

export function AppShell({ children, path, health, darkMode, onToggleTheme, onNavigate, onToast }: { children: ReactNode; path: string; health: HealthResponse | null; darkMode: boolean; onToggleTheme: () => void; onNavigate: (path: string) => void; onToast: (toast: ToastMessage) => void }) {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const active = navItems.find((item) => item.path === path) || navItems[0]
  const apiConnected = health?.status === 'ok'

  const navigate = (nextPath: string) => {
    onNavigate(nextPath)
    setMobileOpen(false)
  }

  return (
    <div className={`app-shell ${collapsed ? 'sidebar-collapsed' : ''}`}>
      <div className={`mobile-overlay ${mobileOpen ? 'show' : ''}`} onClick={() => setMobileOpen(false)} />
      <aside className={`sidebar ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="brand-row">
          <button className="brand-mark" onClick={() => navigate('/')} aria-label="Go to Overview"><ShieldCheck size={19} strokeWidth={2.4} /></button>
          <button className="brand-wordmark" onClick={() => navigate('/')}><span>SCAM</span> SHIELD</button>
          <button className="icon-button mobile-close" onClick={() => setMobileOpen(false)} aria-label="Close menu"><X size={18} /></button>
        </div>
        <div className="system-status"><span className={`status-dot ${apiConnected ? '' : 'dot-muted'}`} /><span>{apiConnected ? 'API operational' : 'API unavailable'}</span><span className="mono status-latency">v1.0</span></div>
        <div className="nav-label">Workspace</div>
        <nav className="main-nav" aria-label="Main navigation">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = active.path === item.path
            return <button key={item.path} className={`nav-item ${isActive ? 'active' : ''}`} onClick={() => navigate(item.path)} title={collapsed ? item.label : undefined}><span className="nav-signal" /><Icon size={17} /><span className="nav-copy">{item.label}</span>{isActive && <ChevronRight className="nav-chevron" size={14} />}</button>
          })}
        </nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-footer">
          <div className="footer-connection"><ConnectionPill connected={apiConnected} label={apiConnected ? 'FastAPI connected' : 'FastAPI unavailable'} /></div>
          <button className="nav-item footer-nav" onClick={() => onToast({ title: 'Settings', message: 'Workspace settings are ready for configuration.', tone: 'info' })}><Settings size={17} /><span className="nav-copy">Settings</span></button>
          <div className="profile-row"><div className="avatar">AJ</div><div className="profile-copy"><strong>A. J. Abhishek</strong><span>Risk analyst</span></div><SlidersHorizontal size={15} /></div>
        </div>
        <button className="collapse-button" onClick={() => setCollapsed((value) => !value)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>{collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}<span className="nav-copy">Collapse sidebar</span></button>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <div className="topbar-left"><button className="icon-button menu-button" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu size={19} /></button><div><div className="breadcrumb"><span>Workspace</span><ChevronRight size={13} /><span className="breadcrumb-current">{active.label}</span></div><h1>{active.label}</h1></div></div>
          <div className="topbar-actions"><ConnectionPill connected={apiConnected} /><button className="icon-button" onClick={() => onToast({ title: 'No new alerts', message: 'Your risk queue is up to date.', tone: 'info' })} aria-label="Notifications"><Bell size={18} /><span className="notification-dot" /></button><button className="icon-button" onClick={onToggleTheme} aria-label="Toggle theme">{darkMode ? <Sun size={18} /> : <Moon size={18} />}</button></div>
        </header>
        <div className="page-wrap">{children}</div>
      </main>
    </div>
  )
}
