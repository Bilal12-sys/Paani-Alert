import type { IssueType, SeverityLevel } from '../types'
import { API_BASE_URL, mapReportTypeToApi } from './api'

export interface TriageResult {
  urgencyScore: number
  severity: SeverityLevel
  issueDetected: string
  urgencyLabel: string
  reasoning: string
  recommendedAction: string
  source: 'gemini' | 'fallback'
  note?: string
}

// Gemini key lives strictly in server/.env (never exposed in React)
export const isGeminiConfigured = true

/** Neutral fallback shown only before a report is sent to the server. */
export function evaluateFallbackTriage(
  type: IssueType,
  description: string,
  _hasPhoto: boolean,
  note?: string,
): TriageResult {
  return {
    urgencyScore: 5,
    severity: 'Pending Review',
    issueDetected: `${type} pending AI analysis`,
    urgencyLabel: 'Pending Review (5/10) — Submit or click Preview',
    reasoning:
      note ||
      description ||
      'Click "Preview with Gemini" or submit the report to run server-side AI triage.',
    recommendedAction: 'Pending municipal review after backend triage.',
    source: 'fallback',
    note,
  }
}

/**
 * Calls the backend POST /api/ai/analyze endpoint so the Gemini API key stays
 * strictly on the server (per the Paani Alert Blueprint).
 */
export async function analyzeReportWithGemini(params: {
  type: IssueType
  area: string
  description: string
  photoFile?: File
  photoDataUrl?: string
}): Promise<TriageResult> {
  const { type, area, description, photoFile, photoDataUrl } = params

  try {
    let res: Response

    if (photoFile) {
      const form = new FormData()
      form.append('type', mapReportTypeToApi(type))
      form.append('area', area)
      form.append('description', description || '')
      form.append('photo', photoFile)
      res = await fetch(`${API_BASE_URL}/ai/analyze`, {
        method: 'POST',
        body: form,
      })
    } else {
      res = await fetch(`${API_BASE_URL}/ai/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: mapReportTypeToApi(type),
          area,
          description: description || '',
          photoUrl: photoDataUrl || '',
        }),
      })
    }

    if (!res.ok) {
      return evaluateFallbackTriage(
        type,
        description,
        Boolean(photoFile || photoDataUrl),
        `Backend AI preview returned HTTP ${res.status}.`,
      )
    }

    const payload = (await res.json()) as {
      data: {
        urgencyScore: number
        urgencyLevel: SeverityLevel
        issueDetected: string
        reason: string
        recommendedAction: string
        aiSource: 'gemini' | 'fallback'
      }
    }

    const data = payload.data
    return {
      urgencyScore: data.urgencyScore,
      severity: data.urgencyLevel,
      issueDetected: data.issueDetected,
      urgencyLabel: `${data.urgencyLevel} (${data.urgencyScore}/10)`,
      reasoning: data.reason,
      recommendedAction: data.recommendedAction,
      source: data.aiSource,
      note: data.aiSource === 'fallback' ? data.reason : undefined,
    }
  } catch {
    return evaluateFallbackTriage(
      type,
      description,
      Boolean(photoFile || photoDataUrl),
      'Could not reach backend AI endpoint.',
    )
  }
}
