import { FiCamera, FiCheck, FiInfo } from 'react-icons/fi'
import { HiSparkles } from 'react-icons/hi2'
import type { TriageResult } from '../services/geminiTriage'

interface AiTriagePanelProps {
  previewUrl: string
  hasInput: boolean
  hasUploadedPhoto: boolean
  isAnalyzing: boolean
  isGeminiReady: boolean
  evaluation: TriageResult
  submitted: boolean
}

export default function AiTriagePanel({
  previewUrl,
  hasInput,
  hasUploadedPhoto,
  isAnalyzing,
  isGeminiReady,
  evaluation,
  submitted,
}: AiTriagePanelProps) {
  const scoreModifier = hasInput ? evaluation.severity.toLowerCase() : 'medium'
  const statusLabel = isAnalyzing
    ? 'Analyzing...'
    : evaluation.source === 'gemini'
      ? 'Gemini Live'
      : isGeminiReady
        ? 'Gemini Ready'
        : 'Preview Mode'

  return (
    <aside className="surface-card" aria-label="AI Vision Triage preview">
      <div className="ai-panel-head">
        <h2>Gemini AI Vision Triage</h2>
        <span className={`status-pill ${evaluation.source === 'gemini' ? 'coverage' : 'ai'}`}>
          <span className="status-dot" aria-hidden="true" />
          {statusLabel}
        </span>
      </div>

      <div className="ai-summary-box">
        {previewUrl ? (
          <img
            src={previewUrl}
            alt="Uploaded report preview for AI analysis"
            className="ai-summary-img"
          />
        ) : (
          <div className="ai-summary-placeholder" aria-label="No photo uploaded yet">
            <FiCamera aria-hidden="true" />
            <span>No photo yet</span>
          </div>
        )}

        <div>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink-secondary)' }}>
            {isAnalyzing
              ? 'Running Gemini Vision...'
              : evaluation.source === 'gemini'
                ? 'Gemini AI Verified'
                : hasInput
                  ? 'Estimated Urgency Score'
                  : 'Awaiting Report Input'}
          </div>
          <div className={`ai-summary-score ${scoreModifier}`}>
            {hasInput ? `${evaluation.urgencyScore} / 10` : '— / 10'}
          </div>
          <span className={`severity-chip ${scoreModifier}`}>
            {hasInput ? `${evaluation.severity} Severity` : 'Pending'}
          </span>
        </div>
      </div>

      <div className="ai-info-block">
        <h3>Issue Detected</h3>
        <p>
          {hasInput
            ? evaluation.issueDetected
            : 'Enter a description or upload a photo to analyze with Gemini AI.'}
        </p>
      </div>

      <div className="ai-info-block">
        <h3>Urgency Level</h3>
        <p>{hasInput ? evaluation.urgencyLabel : 'Waiting for report details.'}</p>
      </div>

      <div className="ai-info-block">
        <h3>AI Reasoning</h3>
        <p>{hasInput ? evaluation.reasoning : 'No reasoning generated yet.'}</p>
      </div>

      <div className="ai-info-block">
        <h3>Recommended Action</h3>
        <p>
          {hasInput ? evaluation.recommendedAction : 'Action recommendation appears once analyzed.'}
        </p>
      </div>

      <ul className="step-checklist" aria-label="Triage progress">
        <li className={hasUploadedPhoto ? 'done' : 'active'}>
          <span className="step-icon">
            {hasUploadedPhoto ? <FiCheck size={11} aria-hidden="true" /> : '1'}
          </span>
          {hasUploadedPhoto ? 'Photo Uploaded' : 'Upload a photo (optional)'}
        </li>
        <li className={hasInput ? 'done' : ''}>
          <span className="step-icon">
            {hasInput ? <FiCheck size={11} aria-hidden="true" /> : '2'}
          </span>
          {evaluation.source === 'gemini'
            ? `Gemini Evaluated (${evaluation.urgencyScore}/10)`
            : hasInput
              ? `Ready for Gemini (${evaluation.urgencyScore}/10 preview)`
              : 'Add description to score urgency'}
        </li>
        <li className={submitted ? 'done' : ''}>
          <span className="step-icon">
            {submitted ? (
              <FiCheck size={11} aria-hidden="true" />
            ) : (
              <HiSparkles size={10} aria-hidden="true" />
            )}
          </span>
          {submitted ? 'Pinned on Live Map' : 'Ready to Publish on Live Map'}
        </li>
      </ul>

      <div className="ai-disclaimer">
        <FiInfo aria-hidden="true" />
        {evaluation.note ??
          (evaluation.source === 'gemini'
            ? 'Scored live using Google Gemini Vision API.'
            : isGeminiReady
              ? 'Gemini API key detected in .env.local — click Submit or Analyze to run live.'
              : 'Add VITE_GEMINI_API_KEY in client/.env.local to enable live Gemini triage.')}
      </div>
    </aside>
  )
}
