export type ReportStatus = 'New' | 'In progress' | 'Fixed'

export type UserRole = 'citizen' | 'admin'

export interface User {
  id: string
  name: string
  email: string
  role: UserRole
  phone?: string
  avatarUrl?: string
}

export type IssueType = 'Water leak' | 'Flooded street'

export type SeverityLevel = 'Critical' | 'High' | 'Medium' | 'Low' | 'Pending Review' | 'Resolved'

export type TankerSize = 1000 | 2000 | 3000

export type TankerStatus = 'Queued' | 'Dispatched' | 'Delivered'

export type MapLayerKey = 'light' | 'voyager' | 'satellite'

export interface KarachiArea {
  name: string
  hub: string
  lat: number
  lng: number
}

export interface Report {
  id: string
  title: string
  area: string
  type: IssueType
  status: ReportStatus
  severity: SeverityLevel
  urgencyScore: number
  aiVerified: boolean
  aiIssueDetected: string
  aiReasoning: string
  recommendedAction: string
  photoUrl?: string
  time: string
  createdAt: number
  lat: number
  lng: number
  description: string
  reporterId?: string | null
  reporterName?: string
}

export interface NewReportInput {
  title: string
  area: string
  type: IssueType
  description: string
  lat: number
  lng: number
  photoFile?: File
  photoUrl?: string
}

export interface TankerRequest {
  id: string
  name: string
  area: string
  address: string
  size: TankerSize
  status: TankerStatus
  requestedAt: string
  queuePosition: number | null
  isCurrentUser?: boolean
  userId?: string | null
}

export interface NewTankerInput {
  name: string
  area: string
  address: string
  size: TankerSize
}
