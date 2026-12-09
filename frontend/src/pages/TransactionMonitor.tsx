import { useEffect, useMemo, useState } from 'react'
import { ArrowDownAZ, ArrowUpAZ, CalendarClock, ChevronDown, Filter, Pause, Play, Search, SlidersHorizontal, X } from 'lucide-react'
import { api } from '../services/api'
import type { Decision, MonitorTransaction, TransactionType } from '../types'
import { Button, DecisionBadge, EmptyState, Panel, SectionHeader, StatusBadge } from '../components/ui'

const simulationSeed: MonitorTransaction[] = [
  { id: 'SIM-1042', type: 'TRANSFER', amount: 250000, riskScore: 98, decision: 'Block', timestamp: 'just now', status: 'Simulated', source: 'simulation', reasons: ['Transaction drains the available sender balance'] },
  { id: 'SIM-1041', type: 'CASH_OUT', amount: 500, riskScore: 18, decision: 'Approve', timestamp: '1m ago', status: 'Simulated', source: 'simulation' },
  { id: 'SIM-1040', type: 'PAYMENT', amount: 86.5, riskScore: 9, decision: 'Approve', timestamp: '2m ago', status: 'Simulated', source: 'simulation' },
  { id: 'SIM-1039', type: 'TRANSFER', amount: 12450, riskScore: 82, decision: 'Step-up Verification', timestamp: '4m ago', status: 'Simulated', source: 'simulation' },
  { id: 'SIM-1038', type: 'DEBIT', amount: 1420, riskScore: 46, decision: 'Step-up Verification', timestamp: '5m ago', status: 'Simulated', source: 'simulation' },
  { id: 'SIM-1037', type: 'CASH_IN', amount: 6000, riskScore: 22, decision: 'Approve', timestamp: '7m ago', status: 'Simulated', source: 'simulation' },
]
const types: Array<'ALL' | TransactionType> = ['ALL', 'TRANSFER', 'CASH_OUT', 'PAYMENT', 'CASH_IN', 'DEBIT']
const decisions = ['ALL', 'Approve', 'Step-up Verification', 'Block']
function formatCurrency(value: number) { return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(value) }

function mapStreamItem(item: unknown, index: number): MonitorTransaction | null {
  if (typeof item !== 'object' || item === null) return null
  const source = item as Record<string, unknown>
  const type = String(source.type || 'PAYMENT') as TransactionType
  const riskScore = Number(source.risk_score ?? source.riskScore)
  if (!Number.isFinite(riskScore)) return null
  return { id: String(source.request_id || source.id || `API-${index + 1}`), type, amount: Number(source.amount || 0), riskScore, decision: String(source.decision || 'Approve') as Decision, timestamp: String(source.timestamp || 'just now'), status: 'Processed', source: 'backend', requestId: typeof source.request_id === 'string' ? source.request_id : undefined, reasons: Array.isArray(source.reasons) ? source.reasons.map(String) : undefined }
}

export function TransactionMonitor() {
  const [rows, setRows] = useState<MonitorTransaction[]>(simulationSeed)
  const [source, setSource] = useState<'simulation' | 'backend'>('simulation')
  const [paused, setPaused] = useState(false)
  const [query, setQuery] = useState('')
  const [decision, setDecision] = useState('ALL')
  const [type, setType] = useState<'ALL' | TransactionType>('ALL')
  const [sort, setSort] = useState<'risk' | 'amount'>('risk')
  const [ascending, setAscending] = useState(false)
  const [selected, setSelected] = useState<MonitorTransaction | null>(null)

  useEffect(() => { let mounted = true; api.stream().then((probe) => { if (!mounted || !probe.data || !Array.isArray(probe.data)) return; const parsed = probe.data.map(mapStreamItem).filter((item): item is MonitorTransaction => Boolean(item)); if (parsed.length > 0) { setRows(parsed); setSource('backend') } }).catch(() => undefined); return () => { mounted = false } }, [])
  useEffect(() => { if (paused || source !== 'simulation') return; const timer = window.setInterval(() => setRows((current) => { const newest = current[0]; const nextScore = newest ? Math.max(4, Math.min(96, newest.riskScore + (Math.random() > 0.5 ? 7 : -5))) : 22; const next: MonitorTransaction = { id: `SIM-${1043 + current.length}`, type: nextScore > 70 ? 'TRANSFER' : 'PAYMENT', amount: nextScore > 70 ? 8200 : 142.5, riskScore: nextScore, decision: nextScore > 78 ? 'Block' : nextScore > 45 ? 'Step-up Verification' : 'Approve', timestamp: 'just now', status: 'Simulated', source: 'simulation' }; return [next, ...current.map((item, index) => index === 0 ? { ...item, timestamp: '1m ago' } : item)].slice(0, 8) }), 9000); return () => window.clearInterval(timer) }, [paused, source])

  const filteredRows = useMemo(() => rows.filter((row) => { const matchesQuery = !query || `${row.id} ${row.type} ${row.decision}`.toLowerCase().includes(query.toLowerCase()); const matchesDecision = decision === 'ALL' || row.decision === decision; const matchesType = type === 'ALL' || row.type === type; return matchesQuery && matchesDecision && matchesType }).sort((a, b) => { const difference = sort === 'risk' ? a.riskScore - b.riskScore : a.amount - b.amount; return ascending ? difference : -difference }), [rows, query, decision, type, sort, ascending])
  return <div className="page-stack">
    <div className="page-intro monitor-intro"><div><p className="eyebrow">Transaction observability</p><h2>Watch the risk queue as it changes.</h2><p>Search, filter, and inspect transaction decisions in one operational view.</p></div><div className="monitor-mode"><span className={`live-indicator ${source === 'backend' ? 'backend-mode' : ''}`} /><div><strong>{source === 'backend' ? 'Backend stream connected' : 'Simulation mode'}</strong><span>{source === 'backend' ? 'GET /api/stream' : 'Clearly labelled local activity'}</span></div><Button variant="secondary" size="sm" onClick={() => setPaused((value) => !value)}>{paused ? <><Play size={14} />Resume</> : <><Pause size={14} />Pause</>}</Button></div></div>
    {source === 'simulation' && <div className="simulation-banner"><SlidersHorizontal size={15} /><span><strong>Simulation mode:</strong> the backend stream endpoint is not available, so these rows are generated locally for interaction testing. They are not real transactions.</span></div>}
    <Panel padded={false}><div className="monitor-toolbar"><div className="search-field"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search ID, type, or decision" /></div><div className="filter-group"><div className="select-wrap"><Filter size={14} /><select value={decision} onChange={(event) => setDecision(event.target.value)}>{decisions.map((item) => <option key={item} value={item}>{item === 'ALL' ? 'All decisions' : item}</option>)}</select><ChevronDown size={13} /></div><div className="select-wrap"><select value={type} onChange={(event) => setType(event.target.value as 'ALL' | TransactionType)}>{types.map((item) => <option key={item} value={item}>{item === 'ALL' ? 'All types' : item}</option>)}</select><ChevronDown size={13} /></div><button className="sort-button" onClick={() => setAscending((value) => !value)}>{ascending ? <ArrowUpAZ size={15} /> : <ArrowDownAZ size={15} />}<span>Sort {sort}</span></button><button className="icon-button" onClick={() => setSort((value) => value === 'risk' ? 'amount' : 'risk')} aria-label="Switch sort field"><SlidersHorizontal size={16} /></button></div></div><div className="table-wrap monitor-table-wrap"><table className="data-table monitor-table"><thead><tr><th>Transaction</th><th>Type</th><th>Amount</th><th>Risk score</th><th>Decision</th><th>Timestamp</th><th>Status</th></tr></thead><tbody>{filteredRows.map((row) => <tr key={row.id} className={row.riskScore > 75 ? 'high-risk-row' : ''} onClick={() => setSelected(row)}><td><span className="mono tx-id">{row.id}</span></td><td><span className="mono muted-cell">{row.type}</span></td><td className="mono">{formatCurrency(row.amount)}</td><td><span className={`score-inline ${row.riskScore > 75 ? 'score-high' : row.riskScore > 40 ? 'score-medium' : 'score-low'}`}>{row.riskScore}</span></td><td><DecisionBadge decision={row.decision} /></td><td className="muted-cell"><CalendarClock size={13} /> {row.timestamp}</td><td><StatusBadge tone={row.source === 'simulation' ? 'neutral' : row.status === 'Blocked' ? 'block' : 'approve'}>{row.status}</StatusBadge></td></tr>)}</tbody></table>{filteredRows.length === 0 && <EmptyState title="No transactions match" message="Try a different search or reset the filters." />}</div></Panel>
    {selected && <div className="detail-drawer"><div className="drawer-head"><div><p className="eyebrow">Transaction detail</p><h3 className="mono">{selected.id}</h3></div><button className="icon-button" onClick={() => setSelected(null)} aria-label="Close detail"><X size={17} /></button></div><div className="drawer-score"><span className={`score-orb ${selected.riskScore > 75 ? 'orb-high' : selected.riskScore > 40 ? 'orb-medium' : 'orb-low'}`}>{selected.riskScore}</span><div><span>Risk score / 100</span><DecisionBadge decision={selected.decision} /></div></div><div className="drawer-lines"><div><span>Type</span><strong className="mono">{selected.type}</strong></div><div><span>Amount</span><strong className="mono">{formatCurrency(selected.amount)}</strong></div><div><span>Source</span><strong>{selected.source === 'simulation' ? 'Local simulation' : 'FastAPI stream'}</strong></div></div>{selected.reasons && selected.reasons.length > 0 && <div className="drawer-reasons"><p className="eyebrow">Reasons</p>{selected.reasons.map((reason) => <div key={reason}>→ {reason}</div>)}</div>}</div>}
  </div>
}
