import type {
  ApiProbe,
  HealthResponse,
  MetricSet,
  ScoreRequest,
  ScoreResponse,
  ThresholdPoint,
} from '../types'

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/$/, '')

export class ApiError extends Error {
  status?: number
  unavailable: boolean

  constructor(message: string, status?: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.unavailable = status === 404 || status === 405
  }
}

async function request<T>(path: string, options: RequestInit = {}, timeoutMs = 8000): Promise<T> {
  const controller = new AbortController()
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs)

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    })

    const body = await response.text()
    let parsed: unknown = null
    if (body) {
      try {
        parsed = JSON.parse(body)
      } catch {
        parsed = body
      }
    }

    if (!response.ok) {
      const detail = typeof parsed === 'object' && parsed !== null && 'detail' in parsed
        ? String((parsed as { detail: unknown }).detail)
        : `Request failed with status ${response.status}`
      throw new ApiError(detail, response.status)
    }

    return parsed as T
  } catch (error) {
    if (error instanceof ApiError) throw error
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiError('The API request timed out. Check that FastAPI is running.')
    }
    throw new ApiError(error instanceof Error ? error.message : 'Unable to reach the API')
  } finally {
    window.clearTimeout(timeoutId)
  }
}

async function optionalRequest<T>(path: string): Promise<ApiProbe<T>> {
  try {
    return { data: await request<T>(path), unavailable: false, error: null }
  } catch (error) {
    const apiError = error instanceof ApiError ? error : new ApiError('Optional endpoint unavailable')
    return {
      data: null,
      unavailable: apiError.unavailable || !apiError.status,
      error: apiError.message,
    }
  }
}

export const api = {
  health: () => request<HealthResponse>('/api/health'),
  score: (payload: ScoreRequest) => request<ScoreResponse>('/api/score', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  metrics: () => optionalRequest<MetricSet>('/api/metrics'),
  thresholdCurve: () => optionalRequest<ThresholdPoint[]>('/api/threshold-curve'),
  stream: () => optionalRequest<unknown[]>('/api/stream'),
}
