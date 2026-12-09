import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { ArrowUpRight, CircleAlert, CircleCheck, Info, LoaderCircle } from 'lucide-react'

export type Tone = 'neutral' | 'approve' | 'review' | 'block' | 'accent'

export function Panel({ children, className = '', padded = true }: { children: ReactNode; className?: string; padded?: boolean }) {
  return <section className={`panel ${padded ? 'panel-padded' : ''} ${className}`}>{children}</section>
}

export function SectionHeader({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="section-header">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2>{title}</h2>
        {description && <p className="section-description">{description}</p>}
      </div>
      {action && <div className="section-action">{action}</div>}
    </div>
  )
}

export function Button({ children, variant = 'primary', size = 'md', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; size?: 'sm' | 'md' | 'lg' }) {
  return <button className={`btn btn-${variant} btn-${size} ${className}`} {...props}>{children}</button>
}

export function StatusBadge({ children, tone = 'neutral', dot = true }: { children: ReactNode; tone?: Tone; dot?: boolean }) {
  return <span className={`status-badge badge-${tone}`}>{dot && <span className="status-dot" />}{children}</span>
}

export function StatCard({ label, value, hint, icon, tone = 'neutral', unavailable = false }: { label: string; value: ReactNode; hint?: string; icon: ReactNode; tone?: Tone; unavailable?: boolean }) {
  return (
    <div className={`stat-card stat-${tone}`}>
      <div className="stat-topline"><span className="stat-label">{label}</span><span className="stat-icon">{icon}</span></div>
      <div className={`stat-value mono ${unavailable ? 'stat-unavailable' : ''}`}>{value}</div>
      {hint && <div className="stat-hint">{hint}</div>}
    </div>
  )
}

export function EmptyState({ icon = <Info size={18} />, title, message, action }: { icon?: ReactNode; title: string; message: string; action?: ReactNode }) {
  return <div className="empty-state"><div className="empty-icon">{icon}</div><h3>{title}</h3><p>{message}</p>{action}</div>
}

export function ErrorState({ title = 'Connection unavailable', message, onRetry }: { title?: string; message: string; onRetry?: () => void }) {
  return <div className="inline-state state-danger"><CircleAlert size={18} /><div><strong>{title}</strong><span>{message}</span></div>{onRetry && <Button variant="ghost" size="sm" onClick={onRetry}>Retry <ArrowUpRight size={14} /></Button>}</div>
}

export function LoadingState({ label = 'Loading signal' }: { label?: string }) {
  return <div className="loading-state"><LoaderCircle className="spin" size={18} /><span>{label}</span></div>
}

export function ConnectionPill({ connected, label }: { connected: boolean; label?: string }) {
  return <span className={`connection-pill ${connected ? 'connection-ok' : 'connection-off'} `}><span className="status-dot" />{label || (connected ? 'API connected' : 'API offline')}</span>
}

export function DecisionBadge({ decision }: { decision: string }) {
  const tone = decision.toLowerCase().includes('block') ? 'block' : decision.toLowerCase().includes('step') || decision.toLowerCase().includes('review') ? 'review' : 'approve'
  return <StatusBadge tone={tone}>{decision}</StatusBadge>
}

export function CheckLine({ children }: { children: ReactNode }) {
  return <div className="check-line"><CircleCheck size={16} />{children}</div>
}
