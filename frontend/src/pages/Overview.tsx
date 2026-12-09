import { useMemo } from 'react'
import { ArrowUpRight, Ban, BarChart3, CircleGauge, Clock3, Database, ShieldAlert, ShieldCheck, Sparkles, TrendingUp, Users } from 'lucide-react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Panel, SectionHeader, StatCard, StatusBadge, DecisionBadge, Button } from '../components/ui'
import type { HealthResponse, ToastMessage } from '../types'

const activity = [
  { time: '00:00', transactions: 31, flagged: 2 }, { time: '04:00', transactions: 18, flagged: 1 }, { time: '08:00', transactions: 54, flagged: 5 },
  { time: '12:00', transactions: 76, flagged: 8 }, { time: '16:00', transactions: 63, flagged: 6 }, { time: '20:00', transactions: 47, flagged: 4 },
]
const decisionData = [{ name: 'Legitimate', value: 72, color: '#34d399' }, { name: 'Flagged', value: 18, color: '#f59e0b' }, { name: 'Blocked', value: 10, color: '#f43f5e' }]
const typeData = [{ type: 'TRANSFER', count: 42 }, { type: 'CASH_OUT', count: 31 }, { type: 'PAYMENT', count: 24 }, { type: 'CASH_IN', count: 18 }, { type: 'DEBIT', count: 11 }]
const riskData = [{ label: 'Low', value: 58, color: '#34d399' }, { label: 'Medium', value: 27, color: '#f59e0b' }, { label: 'High', value: 15, color: '#f43f5e' }]
const recentTransactions = [
  { id: 'TX-8A21', type: 'TRANSFER', amount: 12450, score: 82, decision: 'Step-up Verification', time: '2m ago' },
  { id: 'TX-8A20', type: 'PAYMENT', amount: 86.5, score: 12, decision: 'Approve', time: '5m ago' },
  { id: 'TX-8A19', type: 'CASH_OUT', amount: 2800, score: 67, decision: 'Step-up Verification', time: '8m ago' },
]

function formatCurrency(value: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value)
}

export function Overview({ health, onNavigate, onToast }: { health: HealthResponse | null; onNavigate: (path: string) => void; onToast: (toast: ToastMessage) => void }) {
  const modelReady = Boolean(health?.model_loaded)
  const apiConnected = health?.status === 'ok'
  const sourceLabel = apiConnected ? 'Live API status · analytics sample-labelled until metrics endpoint is available' : 'Preview mode · connect FastAPI for live analytics'
  const trend = useMemo(() => activity.map((item) => ({ ...item, flaggedRate: Math.round((item.flagged / item.transactions) * 100) })), [])

  return <div className="page-stack">
    <div className="hero-strip">
      <div className="hero-copy"><div className="eyebrow-row"><span className="eyebrow">Risk intelligence / 08 Dec 2026</span><StatusBadge tone={modelReady ? 'approve' : 'review'}>{modelReady ? 'Model loaded' : 'Model status unknown'}</StatusBadge></div><h2>See the signal before it becomes a loss.</h2><p>Scam Shield turns payment behavior into an explainable risk decision, so review teams can move with context instead of guesswork.</p><div className="hero-actions"><Button onClick={() => onNavigate('/score')}>Score a payment <ArrowUpRight size={15} /></Button><span className="source-note"><span className={`status-dot ${apiConnected ? '' : 'dot-muted'}`} />{sourceLabel}</span></div></div>
      <div className="hero-orbit"><div className="orbit-ring ring-one" /><div className="orbit-ring ring-two" /><div className="orbit-core"><ShieldCheck size={25} /><span className="mono">SIGNAL</span></div><div className="orbit-chip chip-one mono">SAMPLE / 18</div><div className="orbit-chip chip-two mono">SAMPLE / —</div></div>
    </div>

    <div className="stat-grid four-up">
      <StatCard label="Transactions analyzed" value={<span className="stat-muted-value">Unavailable</span>} hint="Metrics endpoint not connected" icon={<Database size={17} />} unavailable />
      <StatCard label="Fraud detected" value={<span className="stat-muted-value">Unavailable</span>} hint="No fabricated production data" icon={<ShieldAlert size={17} />} tone="review" unavailable />
      <StatCard label="Fraud detection rate" value={<span className="stat-muted-value">—</span>} hint="Awaiting `/api/metrics`" icon={<TrendingUp size={17} />} unavailable />
      <StatCard label="Average risk score" value={<span className="stat-muted-value">—</span>} hint="Connect model telemetry" icon={<CircleGauge size={17} />} tone="accent" unavailable />
    </div>

    <div className="section-rule"><span>Activity workspace</span><span className="mono">SAMPLE VIEW / NOT PRODUCTION DATA</span></div>
    <div className="dashboard-grid dashboard-grid-main">
      <Panel className="chart-panel activity-panel"><SectionHeader eyebrow="Transaction pulse" title="Activity over time" description="A labelled UI sample for the future `/api/metrics` feed." action={<StatusBadge tone="neutral" dot={false}>6 intervals</StatusBadge>} /><div className="chart-wrap chart-large"><ResponsiveContainer width="100%" height="100%"><AreaChart data={trend} margin={{ top: 10, right: 8, left: -24, bottom: 0 }}><defs><linearGradient id="activityGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#7c83fd" stopOpacity={0.35} /><stop offset="100%" stopColor="#7c83fd" stopOpacity={0} /></linearGradient></defs><CartesianGrid stroke="#252936" strokeDasharray="3 3" vertical={false} /><XAxis dataKey="time" tick={{ fill: '#697184', fontSize: 11 }} axisLine={false} tickLine={false} /><YAxis tick={{ fill: '#697184', fontSize: 11 }} axisLine={false} tickLine={false} /><Tooltip contentStyle={{ background: '#181b23', border: '1px solid #303546', borderRadius: 10, color: '#f4f5f7' }} labelStyle={{ color: '#9299a8' }} /><Area type="monotone" dataKey="transactions" stroke="#7c83fd" strokeWidth={2} fill="url(#activityGradient)" name="Transactions" /><Area type="monotone" dataKey="flagged" stroke="#f59e0b" strokeWidth={2} fill="transparent" name="Flagged" /></AreaChart></ResponsiveContainer></div><div className="chart-legend"><span><i className="legend-dot legend-indigo" />Transactions</span><span><i className="legend-dot legend-amber" />Flagged</span></div></Panel>
      <Panel className="chart-panel distribution-panel"><SectionHeader eyebrow="Decision mix" title="Risk outcomes" description="Illustrative distribution only." /><div className="donut-layout"><div className="donut-chart"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={decisionData} dataKey="value" innerRadius={51} outerRadius={72} paddingAngle={3} stroke="none">{decisionData.map((entry) => <Cell key={entry.name} fill={entry.color} />)}</Pie><Tooltip contentStyle={{ background: '#181b23', border: '1px solid #303546', borderRadius: 10, color: '#f4f5f7' }} /></PieChart></ResponsiveContainer><div className="donut-center"><strong className="mono">100%</strong><span>sample</span></div></div><div className="legend-list">{decisionData.map((item) => <div className="legend-row" key={item.name}><span><i className="legend-dot" style={{ background: item.color }} />{item.name}</span><strong className="mono">{item.value}%</strong></div>)}</div></div></Panel>
    </div>

    <div className="dashboard-grid dashboard-grid-three">
      <Panel className="chart-panel"><SectionHeader eyebrow="By type" title="Transaction mix" description="Sample-labelled volume." /><div className="chart-wrap chart-medium"><ResponsiveContainer width="100%" height="100%"><BarChart data={typeData} layout="vertical" margin={{ top: 0, right: 12, left: 12, bottom: 0 }}><CartesianGrid stroke="#252936" horizontal={false} /><XAxis type="number" hide /><YAxis type="category" dataKey="type" tick={{ fill: '#9299a8', fontSize: 10, fontFamily: 'JetBrains Mono' }} axisLine={false} tickLine={false} width={76} /><Tooltip cursor={{ fill: '#20232d' }} contentStyle={{ background: '#181b23', border: '1px solid #303546', borderRadius: 10, color: '#f4f5f7' }} /><Bar dataKey="count" fill="#7c83fd" radius={[0, 4, 4, 0]} barSize={12} /></BarChart></ResponsiveContainer></div></Panel>
      <Panel className="chart-panel"><SectionHeader eyebrow="Risk band" title="Risk distribution" description="Sample-labelled bands." /><div className="risk-bars">{riskData.map((item) => <div className="risk-bar-row" key={item.label}><div className="risk-bar-head"><span>{item.label}</span><strong className="mono">{item.value}%</strong></div><div className="risk-track"><span style={{ width: `${item.value}%`, background: item.color }} /></div></div>)}</div><div className="risk-footnote"><ShieldCheck size={14} /> Production bands appear after metrics integration.</div></Panel>
      <Panel className="quick-panel"><SectionHeader eyebrow="System pulse" title="Control plane" /><div className="system-list"><div><span className="system-icon green"><ShieldCheck size={15} /></span><span>API connection</span><strong>{apiConnected ? 'Online' : 'Offline'}</strong></div><div><span className="system-icon indigo"><Sparkles size={15} /></span><span>Model registry</span><strong>{modelReady ? 'Loaded' : 'Unknown'}</strong></div><div><span className="system-icon amber"><Clock3 size={15} /></span><span>Last sync</span><strong>Not available</strong></div></div><Button variant="secondary" size="sm" className="full-width" onClick={() => onToast({ title: 'Telemetry scope', message: 'Live KPI ingestion is ready for the planned metrics endpoint.', tone: 'info' })}>View telemetry scope <ArrowUpRight size={14} /></Button></Panel>
    </div>

    <div className="dashboard-grid dashboard-grid-bottom">
      <Panel><SectionHeader eyebrow="Latest activity" title="Recent transactions" action={<div className="section-action-group"><StatusBadge tone="neutral" dot={false}>Sample-labelled</StatusBadge><Button variant="ghost" size="sm" onClick={() => onNavigate('/monitor')}>Open monitor <ArrowUpRight size={14} /></Button></div>} /><div className="table-wrap"><table className="data-table"><thead><tr><th>Transaction</th><th>Type</th><th>Amount</th><th>Risk</th><th>Decision</th><th>Age</th></tr></thead><tbody>{recentTransactions.map((item) => <tr key={item.id}><td><span className="mono tx-id">{item.id}</span></td><td><span className="mono muted-cell">{item.type}</span></td><td className="mono">{formatCurrency(item.amount)}</td><td><span className={`score-inline ${item.score > 75 ? 'score-high' : item.score > 40 ? 'score-medium' : 'score-low'}`}>{item.score}</span></td><td><DecisionBadge decision={item.decision} /></td><td className="muted-cell">{item.time}</td></tr>)}</tbody></table></div></Panel>
      <Panel className="risk-callout"><div className="callout-mark"><Ban size={18} /></div><div><p className="eyebrow">Highest-risk queue</p><h3>Review context, not just the score.</h3><p>Open the scorer to see the API reasons behind a decision and capture a request ID for audit trails.</p><Button variant="secondary" size="sm" onClick={() => onNavigate('/score')}>Run a check <ArrowUpRight size={14} /></Button></div></Panel>
    </div>
  </div>
}
