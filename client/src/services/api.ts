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
} from '../types'

export const API_BASE_URL =
  import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, '') || 'http://localhost:1000/api'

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
  }
}

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  const payload = (await res.json().catch(() => ({}))) as { message?: string } & T
  if (!res.ok) {
    throw new Error(payload.message || `Request failed with HTTP ${res.status}`)
  }
  return payload
}

export async function fetchReportsApi(): Promise<Report[]> {
  const res = await fetch(`${API_BASE_URL}/reports`)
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
    res = await fetch(`${API_BASE_URL}/reports`, { method: 'POST', body: form })
  } else {
    res = await fetch(`${API_BASE_URL}/reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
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
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: mapReportStatusToApi(status) }),
  })
  const payload = await parseJsonOrThrow<{ data: ServerReport }>(res)
  return toClientReport(payload.data)
}

export async function fetchTankersApi(userTankerId: string | null): Promise<TankerRequest[]> {
  const res = await fetch(`${API_BASE_URL}/tankers`)
  const payload = await parseJsonOrThrow<{ data: ServerTanker[] }>(res)
  return (payload.data || []).map((item) => toClientTanker(item, userTankerId))
}

export async function createTankerApi(input: NewTankerInput): Promise<TankerRequest> {
  const res = await fetch(`${API_BASE_URL}/tankers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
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
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: mapTankerStatusToApi(status) }),
  })
  const payload = await parseJsonOrThrow<{ data: ServerTanker }>(res)
  return toClientTanker(payload.data, userTankerId)
}
