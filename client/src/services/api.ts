import type {
  IssueType,
  NewReportInput,
  NewTankerInput,
  Report,
  ReportStatus,
  SeverityLevel,
  TankerRequest,
  TankerSize,
  TankerStatus,
  User,
} from '../types'

const rawApiUrl = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, '') || ''

export const API_BASE_URL = rawApiUrl
  ? rawApiUrl.endsWith('/api')
    ? rawApiUrl
    : `${rawApiUrl}/api`
  : 'http://localhost:5000/api'

export const AUTH_TOKEN_KEY = 'paani-alert-token'

export function getAuthHeaders(): Record<string, string> {
  try {
    const token = localStorage.getItem(AUTH_TOKEN_KEY)
    return token ? { Authorization: `Bearer ${token}` } : {}
  } catch {
    return {}
  }
}

interface ServerReport {
  _id: string
  title: string
  type: 'leak' | 'flood'
  area: string
  description: string
  lat: number
  lng: number
  photoUrl?: string
  status: 'new' | 'in_progress' | 'fixed'
  urgencyScore: number
  urgencyLevel: 'Low' | 'Medium' | 'High' | 'Critical' | 'Pending Review'
  issueDetected?: string
  aiReason?: string
  recommendedAction?: string
  aiSource?: 'gemini' | 'fallback'
  reporterId?: string | null
  reporterName?: string
  createdAt: string
}

interface ServerTanker {
  _id: string
  requesterName: string
  area: string
  address: string
  tankerSize: '1000 gal' | '2000 gal' | '3000 gal'
  status: 'queued' | 'dispatched' | 'delivered'
  queuePosition: number | null
  userId?: string | null
  createdAt: string
}

function formatRelativeTime(isoDate: string): string {
  const date = new Date(isoDate)
  const diffMs = Date.now() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  const diffHours = Math.floor(diffMins / 60)
  if (diffHours < 24) return `${diffHours}h ago`
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export function mapReportStatusToApi(status: ReportStatus): 'new' | 'in_progress' | 'fixed' {
  if (status === 'In progress') return 'in_progress'
  if (status === 'Fixed') return 'fixed'
  return 'new'
}

export function mapReportStatusFromApi(status: ServerReport['status']): ReportStatus {
  if (status === 'in_progress') return 'In progress'
  if (status === 'fixed') return 'Fixed'
  return 'New'
}

export function mapReportTypeToApi(type: IssueType): 'leak' | 'flood' {
  return type === 'Water leak' ? 'leak' : 'flood'
}

export function mapReportTypeFromApi(type: ServerReport['type']): IssueType {
  return type === 'leak' ? 'Water leak' : 'Flooded street'
}

export function mapTankerStatusToApi(status: TankerStatus): 'queued' | 'dispatched' | 'delivered' {
  if (status === 'Dispatched') return 'dispatched'
  if (status === 'Delivered') return 'delivered'
  return 'queued'
}

export function mapTankerStatusFromApi(status: ServerTanker['status']): TankerStatus {
  if (status === 'dispatched') return 'Dispatched'
  if (status === 'delivered') return 'Delivered'
  return 'Queued'
}

export function mapTankerSizeFromApi(size: ServerTanker['tankerSize']): TankerSize {
  if (size === '1000 gal') return 1000
  if (size === '3000 gal') return 3000
  return 2000
}

function toClientReport(doc: ServerReport): Report {
  const status = mapReportStatusFromApi(doc.status)
  const severity: SeverityLevel =
    status === 'Fixed' ? 'Resolved' : (doc.urgencyLevel as SeverityLevel) || 'Pending Review'

  return {
    id: doc._id,
    title: doc.title,
    area: doc.area,
    type: mapReportTypeFromApi(doc.type),
    status,
    severity,
    urgencyScore: doc.urgencyScore ?? 5,
    aiVerified: doc.aiSource === 'gemini',
    aiIssueDetected: doc.issueDetected || `${mapReportTypeFromApi(doc.type)} in ${doc.area}`,
    aiReasoning: doc.aiReason || '',
    recommendedAction: doc.recommendedAction || '',
    photoUrl: doc.photoUrl || undefined,
    time: formatRelativeTime(doc.createdAt),
    createdAt: new Date(doc.createdAt).getTime(),
    lat: doc.lat,
    lng: doc.lng,
    description: doc.description || '',
    reporterId: doc.reporterId ?? null,
    reporterName: doc.reporterName || '',
  }
}

function toClientTanker(doc: ServerTanker, userTankerId: string | null): TankerRequest {
  return {
    id: doc._id,
    name: doc.requesterName,
    area: doc.area,
    address: doc.address,
    size: mapTankerSizeFromApi(doc.tankerSize),
    status: mapTankerStatusFromApi(doc.status),
    requestedAt: new Date(doc.createdAt).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    }),
    queuePosition: doc.queuePosition ?? null,
    isCurrentUser: doc._id === userTankerId,
    userId: doc.userId ?? null,
  }
}

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  const payload = (await res.json().catch(() => ({}))) as { message?: string } & T
  if (!res.ok) {
    throw new Error(payload.message || `Request failed with HTTP ${res.status}`)
  }
  return payload
}

export async function registerApi(input: {
  name: string
  email: string
  password: string
  confirmPassword: string
  phone?: string
  avatarUrl?: string
}): Promise<{ token: string; user: User }> {
  const res = await fetch(`${API_BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  const payload = await parseJsonOrThrow<{ data: { token: string; user: User } }>(res)
  return payload.data
}

export async function updateProfileApi(input: {
  name?: string
  phone?: string
  avatarUrl?: string
}): Promise<User> {
  const res = await fetch(`${API_BASE_URL}/auth/me`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(input),
  })
  const payload = await parseJsonOrThrow<{ data: { user: User } }>(res)
  return payload.data.user
}

export async function loginApi(input: {
  email: string
  password: string
}): Promise<{ token: string; user: User }> {
  const res = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  const payload = await parseJsonOrThrow<{ data: { token: string; user: User } }>(res)
  return payload.data
}

export async function fetchMeApi(): Promise<User> {
  const res = await fetch(`${API_BASE_URL}/auth/me`, {
    headers: { ...getAuthHeaders() },
  })
  const payload = await parseJsonOrThrow<{ data: { user: User } }>(res)
  return payload.data.user
}

export async function fetchReportsApi(): Promise<Report[]> {
  const res = await fetch(`${API_BASE_URL}/reports`, {
    headers: { ...getAuthHeaders() },
  })
  const payload = await parseJsonOrThrow<{ data: ServerReport[] }>(res)
  return (payload.data || []).map(toClientReport)
}

export async function createReportApi(input: NewReportInput): Promise<Report> {
  let res: Response

  if (input.photoFile) {
    const form = new FormData()
    form.append('title', input.title)
    form.append('type', mapReportTypeToApi(input.type))
    form.append('area', input.area)
    form.append('description', input.description)
    form.append('lat', String(input.lat))
    form.append('lng', String(input.lng))
    form.append('photo', input.photoFile)
    res = await fetch(`${API_BASE_URL}/reports`, {
      method: 'POST',
      headers: { ...getAuthHeaders() },
      body: form,
    })
  } else {
    res = await fetch(`${API_BASE_URL}/reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      body: JSON.stringify({
        title: input.title,
        type: mapReportTypeToApi(input.type),
        area: input.area,
        description: input.description,
        lat: input.lat,
        lng: input.lng,
        photoUrl: input.photoUrl || '',
      }),
    })
  }

  const payload = await parseJsonOrThrow<{ data: ServerReport }>(res)
  return toClientReport(payload.data)
}

export async function updateReportStatusApi(id: string, status: ReportStatus): Promise<Report> {
  const res = await fetch(`${API_BASE_URL}/reports/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify({ status: mapReportStatusToApi(status) }),
  })
  const payload = await parseJsonOrThrow<{ data: ServerReport }>(res)
  return toClientReport(payload.data)
}

export async function deleteReportApi(id: string): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/reports/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { ...getAuthHeaders() },
  })
  await parseJsonOrThrow<{ success: boolean }>(res)
}

export interface MonthlyDigestResult {
  sent: boolean
  configured?: boolean
  recipients?: string[]
  summary: {
    monthKey: string
    monthLabel: string
    stats: {
      total: number
      newCount: number
      inProgress: number
      fixed: number
      rejected: number
    }
    tankerStats: {
      total: number
      queued: number
      dispatched: number
      delivered: number
    }
  }
}

export async function sendMonthlyDigestApi(input?: {
  year?: number
  month?: number
  recipient?: string
}): Promise<{ message: string; data: MonthlyDigestResult }> {
  const res = await fetch(`${API_BASE_URL}/reports/admin/monthly-digest`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(input || {}),
  })
  return parseJsonOrThrow<{ message: string; data: MonthlyDigestResult }>(res)
}

export async function fetchTankersApi(userTankerId: string | null): Promise<TankerRequest[]> {
  const res = await fetch(`${API_BASE_URL}/tankers`, {
    headers: { ...getAuthHeaders() },
  })
  const payload = await parseJsonOrThrow<{ data: ServerTanker[] }>(res)
  return (payload.data || []).map((item) => toClientTanker(item, userTankerId))
}

export async function createTankerApi(input: NewTankerInput): Promise<TankerRequest> {
  const res = await fetch(`${API_BASE_URL}/tankers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify({
      requesterName: input.name.trim(),
      area: input.area,
      address: input.address.trim(),
      tankerSize: `${input.size} gal`,
    }),
  })
  const payload = await parseJsonOrThrow<{ data: ServerTanker }>(res)
  return toClientTanker(payload.data, payload.data._id)
}

export async function updateTankerStatusApi(
  id: string,
  status: TankerStatus,
  userTankerId: string | null,
): Promise<TankerRequest> {
  const res = await fetch(`${API_BASE_URL}/tankers/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify({ status: mapTankerStatusToApi(status) }),
  })
  const payload = await parseJsonOrThrow<{ data: ServerTanker }>(res)
  return toClientTanker(payload.data, userTankerId)
}

export interface AiAnalyzeResult {
  urgencyScore: number
  urgencyLevel: SeverityLevel
  issueDetected: string
  reason: string
  recommendedAction: string
  aiSource: 'gemini' | 'fallback'
}

export async function analyzeReportApi(input: {
  type: IssueType
  area: string
  description: string
  photoFile?: File
}): Promise<AiAnalyzeResult | null> {
  try {
    let res: Response
    if (input.photoFile) {
      const form = new FormData()
      form.append('type', mapReportTypeToApi(input.type))
      form.append('area', input.area)
      form.append('description', input.description)
      form.append('photo', input.photoFile)
      res = await fetch(`${API_BASE_URL}/ai/analyze`, {
        method: 'POST',
        body: form,
      })
    } else {
      res = await fetch(`${API_BASE_URL}/ai/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: mapReportTypeToApi(input.type),
          area: input.area,
          description: input.description,
        }),
      })
    }
    if (!res.ok) return null
    const payload = (await res.json()) as { data?: AiAnalyzeResult }
    return payload.data ?? null
  } catch {
    return null
  }
}
