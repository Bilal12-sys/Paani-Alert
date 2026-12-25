import type { Report, ReportStatus } from '../types'

export const STATUS_COLORS: Record<ReportStatus, string> = {
  New: '#d96467',
  'In progress': '#dfa23d',
  Fixed: '#3f9872',
}

export const STATUS_ORDER: ReportStatus[] = ['New', 'In progress', 'Fixed']

export function getNextReportStatus(status: ReportStatus): ReportStatus {
  const index = STATUS_ORDER.indexOf(status)
  return STATUS_ORDER[(index + 1) % STATUS_ORDER.length]
}

// Starts empty — real user-submitted reports are persisted locally in the browser.
export const initialReports: Report[] = []
