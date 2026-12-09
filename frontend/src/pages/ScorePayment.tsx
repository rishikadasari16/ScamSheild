import { useMemo, useState } from 'react'
import { AlertTriangle, ArrowRight, Check, Clipboard, Clock3, FileText, RotateCcw, ShieldAlert, Sparkles, Zap } from 'lucide-react'
import { motion } from 'framer-motion'
import { api, ApiError } from '../services/api'
import type { ScoreRequest, ScoreResponse, ToastMessage, TransactionType } from '../types'
import { Button, DecisionBadge, ErrorState, Panel, SectionHeader, StatusBadge } from '../components/ui'

const defaultForm: ScoreRequest = { type: 'TRANSFER', amount: 250000, step: 100, oldbalanceOrg: 250000, oldbalanceDest: 0 }
const normalExample: ScoreRequest = { type: 'CASH_OUT', amount: 500, step: 100, oldbalanceOrg: 10000, oldbalanceDest: 2000 }
const transactionTypes: TransactionType[] = ['TRANSFER', 'CASH_OUT', 'PAYMENT', 'CASH_IN', 'DEBIT']

function formatCurrency(value: number) { return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(value) }

function RiskGauge({ score, decision }: { score: number; decision: string }) {
  const tone = decision.toLowerCase().includes('block') ? 'danger' : decision.toLowerCase().includes('step') ? 'warning' : 'success'
  const safeScore = Math.max(0, Math.min(100, score))
  return <div className={`risk-gauge risk-${tone}`}><div className="gauge-track"><motion.div className="gauge-progress" initial={{ rotate: -135 }} animate={{ rotate: -135 + safeScore * 2.7 }} transition={{ duration: 0.9, ease: 'easeOut' }} /></div><div className="gauge-center"><span className="gauge-label">RISK SCORE</span><strong className="gauge-value mono">{safeScore}</strong><span className="gauge-max mono">/ 100</span></div><div className="gauge-endpoints mono"><span>0</span><span>100</span></div></div>
}

function ResultDetail({ result, request }: { result: ScoreResponse; request: ScoreRequest }) {
  const reasons = Array.isArray(result.reasons) ? result.reasons : []
  const backendExplanation = typeof result.explanation === 'string' && result.explanation.trim() ? result.explanation : null
  const recommended = result.recommended_action || (result.decision.toLowerCase().includes('block') ? 'Hold the payment and route it for investigation.' : result.decision.toLowerCase().includes('step') ? 'Ask for an additional verification signal before release.' : 'Release the payment and continue passive monitoring.')
  return <motion.div className="result-column" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
    <Panel className="result-card"><div className="result-card-head"><div><p className="eyebrow">Decision output</p><h2>Transaction assessed</h2></div><DecisionBadge decision={result.decision} /></div><div className="gauge-stage"><RiskGauge score={Number(result.risk_score) || 0} decision={result.decision} /></div><div className="result-meta"><div><span>Decision</span><strong>{result.decision}</strong></div><div><span>Latency</span><strong className="mono">{result.latency_ms != null ? `${Number(result.latency_ms).toFixed(2)} ms` : 'Not provided'}</strong></div><div><span>Request ID</span><strong className="mono request-id" title={result.request_id || 'Not provided'}>{result.request_id || 'Not provided'}</strong></div></div></Panel>
    <Panel><SectionHeader eyebrow="Explainability" title="Why this signal?" description="Reasons shown exactly as returned by the backend." />{reasons.length > 0 ? <div className="reason-list">{reasons.map((reason, index) => <div className="reason-row" key={`${reason}-${index}`}><span className="reason-index mono">0{index + 1}</span><span>{reason}</span></div>)}</div> : <div className="inline-state state-neutral"><FileText size={17} /><div><strong>No explanation fields returned</strong><span>The backend did not provide reasons for this response. No SHAP explanation was invented.</span></div></div>}{backendExplanation && <div className="auto-approval-note"><Sparkles size={16} /><div><strong>Backend explanation</strong><span>{backendExplanation}</span></div></div>}</Panel>
    <div className="summary-grid"><Panel><p className="eyebrow">Transaction summary</p><div className="summary-lines"><div><span>Type</span><strong className="mono">{request.type}</strong></div><div><span>Amount</span><strong className="mono">{formatCurrency(request.amount)}</strong></div><div><span>Step</span><strong className="mono">{request.step}</strong></div><div><span>Sender balance</span><strong className="mono">{formatCurrency(request.oldbalanceOrg)}</strong></div></div></Panel><Panel><p className="eyebrow">Recommended action</p><div className="recommendation"><div className="recommendation-icon"><Zap size={16} /></div><p>{recommended}</p></div></Panel></div>
  </motion.div>
}

export function ScorePayment({ onToast }: { onToast: (toast: ToastMessage) => void }) {
  const [form, setForm] = useState<ScoreRequest>(defaultForm)
  const [result, setResult] = useState<ScoreResponse | null>(null)
  const [submittedRequest, setSubmittedRequest] = useState<ScoreRequest | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [touched, setTouched] = useState(false)

  const errors = useMemo(() => {
    const next: Record<string, string> = {}
    if (!form.type) next.type = 'Select a transaction type.'
    if (Number.isNaN(form.amount) || form.amount < 0) next.amount = 'Amount cannot be negative.'
    if (Number.isNaN(form.step) || form.step < 0) next.step = 'Step cannot be negative.'
    if (Number.isNaN(form.oldbalanceOrg) || form.oldbalanceOrg < 0) next.oldbalanceOrg = 'Balance cannot be negative.'
    if (Number.isNaN(form.oldbalanceDest) || form.oldbalanceDest < 0) next.oldbalanceDest = 'Balance cannot be negative.'
    return next
  }, [form])

  const updateNumber = (field: keyof ScoreRequest, value: string) => setForm((current) => ({ ...current, [field]: value === '' ? Number.NaN : Number(value) }))
  const loadExample = (next: ScoreRequest) => { setForm(next); setResult(null); setSubmittedRequest(null); setError(null); setTouched(false) }
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setTouched(true); setError(null)
    if (Object.keys(errors).length > 0) return
    setLoading(true)
    try {
      const response = await api.score(form)
      setResult(response); setSubmittedRequest({ ...form }); onToast({ title: 'Transaction analyzed', message: 'The backend returned a new risk decision.', tone: 'success' })
    } catch (requestError) {
      const message = requestError instanceof ApiError ? requestError.message : 'Unable to analyze this transaction.'
      setError(message); onToast({ title: 'Analysis failed', message, tone: 'danger' })
    } finally { setLoading(false) }
  }

  return <div className="page-stack">
    <div className="page-intro"><div><p className="eyebrow">Real-time decisioning</p><h2>Score a payment before it moves.</h2><p>Send a transaction to the existing model and get a decision with the backend’s own reasons, latency, and request ID.</p></div><div className="intro-side-note"><ShieldAlert size={17} /><span>Decision support, not proof of fraud.</span></div></div>
    <div className="score-layout">
      <div className="form-column"><Panel className="score-form-panel"><SectionHeader eyebrow="Transaction input" title="Build a payment signal" description="Required fields are sent directly to POST /api/score." /><form onSubmit={submit} noValidate><div className="field-grid"><label className="field"><span>Transaction type <em>required</em></span><select value={form.type} onChange={(event) => setForm((current) => ({ ...current, type: event.target.value as TransactionType }))}>{transactionTypes.map((type) => <option value={type} key={type}>{type}</option>)}</select>{touched && errors.type && <small className="field-error">{errors.type}</small>}</label><label className="field"><span>Transaction amount <em>required</em></span><div className="input-with-prefix"><span>$</span><input type="number" min="0" step="0.01" value={Number.isNaN(form.amount) ? '' : form.amount} onChange={(event) => updateNumber('amount', event.target.value)} placeholder="0.00" /></div>{touched && errors.amount && <small className="field-error">{errors.amount}</small>}</label><label className="field"><span>Transaction step <em>required</em></span><input type="number" min="0" step="1" value={Number.isNaN(form.step) ? '' : form.step} onChange={(event) => updateNumber('step', event.target.value)} placeholder="100" />{touched && errors.step && <small className="field-error">{errors.step}</small>}</label><div className="field-spacer" /><label className="field"><span>Sender previous balance <em>required</em></span><div className="input-with-prefix"><span>$</span><input type="number" min="0" step="0.01" value={Number.isNaN(form.oldbalanceOrg) ? '' : form.oldbalanceOrg} onChange={(event) => updateNumber('oldbalanceOrg', event.target.value)} placeholder="0.00" /></div>{touched && errors.oldbalanceOrg && <small className="field-error">{errors.oldbalanceOrg}</small>}</label><label className="field"><span>Receiver previous balance <em>required</em></span><div className="input-with-prefix"><span>$</span><input type="number" min="0" step="0.01" value={Number.isNaN(form.oldbalanceDest) ? '' : form.oldbalanceDest} onChange={(event) => updateNumber('oldbalanceDest', event.target.value)} placeholder="0.00" /></div>{touched && errors.oldbalanceDest && <small className="field-error">{errors.oldbalanceDest}</small>}</label></div><div className="form-submit-row"><div className="form-validation-note"><Check size={15} /> Validated before API call</div><Button type="submit" size="lg" disabled={loading}>{loading ? <><span className="button-spinner" />Analyzing…</> : <>Analyze transaction <ArrowRight size={16} /></>}</Button></div></form></Panel>
        <Panel className="examples-panel"><div className="examples-head"><div><p className="eyebrow">Fast test inputs</p><h3>Load a known scenario</h3></div><StatusBadge tone="neutral" dot={false}>Does not auto-submit</StatusBadge></div><div className="example-buttons"><button className="example-card example-high" onClick={() => loadExample(defaultForm)}><span className="example-icon"><AlertTriangle size={16} /></span><span><strong>High-risk transaction</strong><small>TRANSFER · $250,000 · drains balance</small></span><ArrowRight size={15} /></button><button className="example-card example-normal" onClick={() => loadExample(normalExample)}><span className="example-icon"><Check size={16} /></span><span><strong>Normal transaction</strong><small>CASH_OUT · $500 · balanced context</small></span><ArrowRight size={15} /></button><button className="example-card" onClick={() => loadExample({ type: 'PAYMENT', amount: 86.5, step: 42, oldbalanceOrg: 500, oldbalanceDest: 120 })}><span className="example-icon"><Clipboard size={16} /></span><span><strong>Custom transaction</strong><small>Start with editable fields</small></span><ArrowRight size={15} /></button></div></Panel>
      </div>
      <div className="result-column-wrap">{loading ? <Panel className="result-loading"><div className="loading-orbit"><span /><span /><span /></div><h3>Reading transaction signal</h3><p>Waiting for the FastAPI decision engine to respond.</p><span className="mono loading-endpoint">POST /api/score</span></Panel> : error ? <Panel><ErrorState title="The API did not return a decision" message={error} onRetry={() => setError(null)} /></Panel> : result && submittedRequest ? <ResultDetail result={result} request={submittedRequest} /> : <Panel className="result-empty"><div className="empty-illustration"><div className="empty-line" /><div className="empty-line short" /><div className="empty-ring"><Zap size={19} /></div></div><p className="eyebrow">Awaiting transaction</p><h3>Your risk signal will appear here.</h3><p>Fill in the transaction context, then analyze it against the connected backend. The score gauge and explanations will replace this panel.</p><div className="empty-hints"><span><Clock3 size={14} />Latency returned by API</span><span><FileText size={14} />Reasons kept verbatim</span></div></Panel>}</div>
    </div>
    <div className="security-note"><ShieldAlert size={16} /><span><strong>Model boundary:</strong> the score is an operational signal. Verify suspicious activity with your existing investigation process before taking irreversible action.</span><button className="icon-button" onClick={() => onToast({ title: 'Boundary noted', message: 'Decision-support language is part of this product’s audit posture.', tone: 'info' })} aria-label="Learn more"><RotateCcw size={15} /></button></div>
  </div>
}
