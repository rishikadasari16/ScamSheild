export type TransactionType = 'TRANSFER' | 'CASH_OUT' | 'PAYMENT' | 'CASH_IN' | 'DEBIT'

export type Decision = 'Approve' | 'Step-up Verification' | 'Block' | string

export interface ScoreRequest {
  type: TransactionType
  amount: number
  step: number
  oldbalanceOrg: number
  oldbalanceDest: number
}

export interface ScoreResponse {
  risk_score: number
  decision: Decision
  reasons?: string[]
  latency_ms?: number
  request_id?: string
  explanation?: string
  recommended_action?: string
  [key: string]: unknown
}

export interface HealthResponse {
  status: string
  model_loaded?: boolean
  [key: string]: unknown
}

export interface MetricSet {
  pr_auc?: number
  precision?: number
  recall?: number
  f1_score?: number
  confusion_matrix?: number[][]
  precision_recall_curve?: Array<{ precision: number; recall: number }>
  feature_importance?: Array<{ feature: string; importance: number }>
  fraud_distribution?: Array<{ label: string; value: number }>
  [key: string]: unknown
}

export interface ThresholdPoint {
  threshold: number
  precision?: number
  recall?: number
  f1_score?: number
  false_positive_rate?: number
  true_positive_rate?: number
  [key: string]: unknown
}

export interface ApiProbe<T> {
  data: T | null
  unavailable: boolean
  error: string | null
}

export interface MonitorTransaction {
  id: string
  type: TransactionType
  amount: number
  riskScore: number
  decision: Decision
  timestamp: string
  status: 'Processed' | 'Review' | 'Blocked' | 'Simulated'
  source: 'backend' | 'simulation'
  requestId?: string
  reasons?: string[]
}

export interface ToastMessage {
  title: string
  message: string
  tone: 'success' | 'warning' | 'danger' | 'info'
}
