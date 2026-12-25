import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FiArrowUpRight, FiShield, FiX } from 'react-icons/fi'
import { toast } from 'sonner'
import { useAppData } from '../context/AppDataContext'
import { findAreaByName, KARACHI_AREAS } from '../data/areas'
import type { IssueType, Report } from '../types'

interface ReportModalProps {
  open: boolean
  onClose: () => void
  onCreated: (report: Report) => void
}

export default function ReportModal({ open, onClose, onCreated }: ReportModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const navigate = useNavigate()
  const { addReport } = useAppData()

  const [type, setType] = useState<IssueType>('Flooded street')
  const [area, setArea] = useState(KARACHI_AREAS[0].name)
  const [description, setDescription] = useState('')

  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open && !dialog.open) {
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    const matchedArea = findAreaByName(area)
    const cleanDesc =
      description.trim() ||
      `${type} reported near ${matchedArea.name}. Residents advised to use caution.`

    setIsSubmitting(true)
    try {
      const newReport = await addReport({
        title: `${type} near ${matchedArea.name.split(',')[0]}`,
        area: matchedArea.name,
        type,
        description: cleanDesc,
        lat: matchedArea.lat,
        lng: matchedArea.lng,
      })

      setDescription('')
      toast.success(`Report saved for ${newReport.area}`)
      onCreated(newReport)
      dialogRef.current?.close()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to submit report.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog"
      aria-labelledby="quick-report-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          event.currentTarget.close()
        }
      }}
    >
      <div className="dialog-inner">
        <div className="dialog-header">
          <div>
            <h2 id="quick-report-title">Quick Water Report</h2>
            <p className="dialog-subtitle">Pin an issue right onto the live Karachi map.</p>
          </div>
          <button
            type="button"
            className="dialog-close-btn"
            aria-label="Close report dialog"
            autoFocus
            onClick={() => dialogRef.current?.close()}
          >
            <FiX aria-hidden="true" />
          </button>
        </div>

        <form className="form-stack" onSubmit={handleSubmit}>
          <label className="field-label">
            Issue Type
            <select
              className="field-select"
              value={type}
              onChange={(event) => setType(event.target.value as IssueType)}
            >
              <option value="Flooded street">Flooded street</option>
              <option value="Water leak">Water leak</option>
            </select>
          </label>

          <label className="field-label">
            Karachi Area / Neighborhood
            <select
              className="field-select"
              value={area}
              onChange={(event) => setArea(event.target.value)}
            >
              {KARACHI_AREAS.map((item) => (
                <option key={item.name} value={item.name}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>

          <label className="field-label">
            Short Description
            <textarea
              className="field-textarea"
              rows={3}
              required
              placeholder="e.g., Standing water blocking one lane near the main roundabout..."
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </label>

          <div className="dialog-hint">
            <FiShield aria-hidden="true" />
            Saved directly to MongoDB. Want photo upload &amp; AI Triage?
            <button
              type="button"
              style={{
                border: 0,
                background: 'none',
                padding: 0,
                color: 'var(--brand)',
                fontWeight: 700,
                textDecoration: 'underline',
              }}
              onClick={() => {
                dialogRef.current?.close()
                navigate('/report')
              }}
            >
              Open full form
            </button>
          </div>

          <div className="dialog-actions">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => dialogRef.current?.close()}
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : 'Add to Live Map'}
              <FiArrowUpRight aria-hidden="true" />
            </button>
          </div>
        </form>
      </div>
    </dialog>
  )
}
