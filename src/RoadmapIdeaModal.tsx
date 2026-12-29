import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { submitFeedback } from './api'
import { FONT_STACK } from './fonts'
import type { FeedbackSubmission } from './types'

export const DEFAULT_ROADMAP_IDEA_TAGS = ['idea', 'roadmap']

const inputStyle: React.CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  background: '#0f1a33',
  border: '1px solid rgba(255,255,255,0.12)',
  borderRadius: 8,
  color: 'white',
  padding: '10px 12px',
  fontSize: 14,
  fontFamily: 'inherit',
  outline: 'none',
}

const primaryButtonStyle: React.CSSProperties = {
  height: 38,
  padding: '0 18px',
  borderRadius: 8,
  border: 'none',
  background: 'linear-gradient(135deg, #4540E8, #7c3aed)',
  color: 'white',
  fontSize: 14,
  fontWeight: 600,
  cursor: 'pointer',
  fontFamily: 'inherit',
}

const secondaryButtonStyle: React.CSSProperties = {
  height: 38,
  padding: '0 16px',
  borderRadius: 8,
  border: '1px solid rgba(255,255,255,0.14)',
  background: 'transparent',
  color: 'rgba(255,255,255,0.82)',
  fontSize: 14,
  fontWeight: 500,
  cursor: 'pointer',
  fontFamily: 'inherit',
}

interface RoadmapColumnOption {
  _id: string
  name: string
}

export function RoadmapIdeaModal({
  open,
  onClose,
  projectId,
  projectsMsToken,
  projectsMsBaseUrl,
  teamsUrl,
  userName,
  userEmail,
  defaultTags,
}: {
  open: boolean
  onClose: () => void
  projectId: string
  projectsMsToken: string
  projectsMsBaseUrl: string
  teamsUrl?: string
  userName?: string
  userEmail?: string
  defaultTags?: string[]
}) {
  const resolvedDefaultTags = defaultTags && defaultTags.length > 0 ? defaultTags : DEFAULT_ROADMAP_IDEA_TAGS
  const defaultTagsText = resolvedDefaultTags.join(', ')

  const [description, setDescription] = useState('')
  const [tagsText, setTagsText] = useState(defaultTagsText)
  const [columns, setColumns] = useState<RoadmapColumnOption[]>([])
  const [selectedColumnId, setSelectedColumnId] = useState('')
  const [columnsLoading, setColumnsLoading] = useState(false)
  const [columnsError, setColumnsError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [ticket, setTicket] = useState<FeedbackSubmission | null>(null)
  const [submittedColumnName, setSubmittedColumnName] = useState('')
  const descriptionRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (!open) return
    setDescription('')
    setTagsText(defaultTagsText)
    setSelectedColumnId('')
    setColumns([])
    setColumnsError(null)
    setError(null)
    setSuccess(false)
    setTicket(null)
    setSubmittedColumnName('')
    setSubmitting(false)
    const timer = window.setTimeout(() => descriptionRef.current?.focus(), 0)
    return () => window.clearTimeout(timer)
  }, [open, defaultTagsText])

  useEffect(() => {
    if (!open) return
    let cancelled = false
    let timedOut = false
    const controller = new AbortController()
    const timeout = window.setTimeout(() => {
      timedOut = true
      controller.abort()
    }, 8000)
    setColumnsLoading(true)
    setColumnsError(null)
    const base = projectsMsBaseUrl.replace(/\/+$/, '')
    fetch(`${base}/${encodeURIComponent(projectId)}/product-roadmap`, {
      headers: { Authorization: `Bearer ${projectsMsToken}` },
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) throw new Error(`Could not load roadmap columns (${res.status})`)
        const json = await res.json()
        const rawColumns = json?.data?.columns
        if (!Array.isArray(rawColumns)) throw new Error('Could not load roadmap columns')
        const nextColumns: RoadmapColumnOption[] = rawColumns
          .filter((column: any) => column && column._id)
          .map((column: any) => ({ _id: String(column._id), name: String(column.name || 'Untitled column') }))
        if (cancelled) return
        setColumns(nextColumns)
        setSelectedColumnId((prev) => {
          if (nextColumns.some((column) => column._id === prev)) return prev
          return nextColumns.find((column) => /^ideas$/i.test(column.name))?._id ?? nextColumns[0]?._id ?? ''
        })
      })
      .catch((err) => {
        if (cancelled) return
        if (err?.name === 'AbortError' && !timedOut) return
        setColumnsError(timedOut ? 'Could not load roadmap columns (timed out)' : err instanceof Error ? err.message : 'Could not load roadmap columns')
      })
      .finally(() => {
        window.clearTimeout(timeout)
        if (!cancelled) setColumnsLoading(false)
      })
    return () => {
      cancelled = true
      window.clearTimeout(timeout)
      controller.abort()
    }
  }, [open, projectId, projectsMsBaseUrl, projectsMsToken, reloadKey])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open || typeof document === 'undefined') return null

  const canSubmit = !!description.trim() && !!selectedColumnId && !submitting && !columnsLoading && !columnsError

  const handleSubmit = async () => {
    if (!canSubmit) return
    setSubmitting(true)
    setError(null)
    const trimmedDescription = description.trim()
    const tags = [...new Set(tagsText.split(',').map((tag) => tag.trim()).filter(Boolean))]
    const columnName = columns.find((column) => column._id === selectedColumnId)?.name ?? ''
    try {
      const submission = await submitFeedback(projectsMsBaseUrl, projectId, projectsMsToken, {
        title: trimmedDescription.slice(0, 200),
        description: trimmedDescription,
        type: 'roadmap_idea',
        priority: 'medium',
        tags: tags.length > 0 ? tags : resolvedDefaultTags,
        images: [],
        comments: [],
        submitted_by_name: userName || 'Aime',
        submitted_by_email: userEmail || undefined,
        teams_url: teamsUrl,
        roadmap_column_id: selectedColumnId,
        client_submission_id: typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `ri-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      })
      setTicket(submission)
      setSubmittedColumnName(columnName)
      setSuccess(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to add roadmap idea. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return createPortal(
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 999999,
        background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(6px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: 16, boxSizing: 'border-box',
        fontFamily: FONT_STACK,
      }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="aime-roadmap-idea-title"
        style={{
          width: '100%', maxWidth: 520,
          background: '#1A243E',
          border: '1px solid rgba(255,255,255,0.1)',
          borderRadius: 16,
          boxShadow: '0 30px 80px rgba(0,0,0,0.7)',
          color: 'white',
          overflow: 'hidden',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, padding: '18px 20px 14px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(245,158,11,0.16)', color: '#fbbf24', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 18h6" /><path d="M10 22h4" /><path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .23 2.23 1.5 3.5A4.61 4.61 0 0 1 8.91 14" />
              </svg>
            </span>
            <div>
              <div id="aime-roadmap-idea-title" style={{ fontSize: 16, fontWeight: 650, lineHeight: 1.25 }}>Add Roadmap Idea</div>
              <div style={{ marginTop: 2, fontSize: 12, color: 'rgba(255,255,255,0.55)' }}>
                Adds an item to a column in this project’s Product Roadmap.
              </div>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.6)', padding: 4, lineHeight: 0 }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div style={{ padding: '18px 20px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
          {success ? (
            <>
              <div role="status" aria-live="polite" style={{ padding: '12px 14px', background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.3)', borderRadius: 10, color: '#86efac', fontSize: 13, lineHeight: 1.5 }}>
                <div style={{ fontWeight: 600 }}>
                  Added to the project Product Roadmap{submittedColumnName ? ` (${submittedColumnName})` : ''}.
                </div>
                <div style={{ marginTop: 3, color: 'rgba(187,247,208,0.8)' }}>
                  It is kept out of Feedback &amp; Actions.
                  {ticket?.feedbackNumber ? ` Reference #${ticket.feedbackNumber}.` : ''}
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="button" onClick={onClose} style={primaryButtonStyle}>Done</button>
              </div>
            </>
          ) : (
            <>
              <div>
                <label htmlFor="aime-roadmap-idea-column" style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#dbe7ff', marginBottom: 6 }}>
                  Roadmap column <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <select
                  id="aime-roadmap-idea-column"
                  value={selectedColumnId}
                  onChange={(e) => setSelectedColumnId(e.target.value)}
                  disabled={columnsLoading || submitting || columns.length === 0}
                  style={{ ...inputStyle, cursor: columns.length === 0 ? 'not-allowed' : 'pointer', opacity: columnsLoading || columns.length === 0 ? 0.7 : 1 }}
                >
                  {columnsLoading && <option value="">Loading columns…</option>}
                  {!columnsLoading && columns.length === 0 && <option value="">No columns available</option>}
                  {columns.map((column) => (
                    <option key={column._id} value={column._id} style={{ background: '#1A243E' }}>
                      {column.name}
                    </option>
                  ))}
                </select>
                {columnsError && (
                  <div role="alert" style={{ marginTop: 6, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, fontSize: 12, color: '#fca5a5' }}>
                    <span>{columnsError}</span>
                    <button
                      type="button"
                      onClick={() => setReloadKey((key) => key + 1)}
                      style={{ background: 'transparent', border: 'none', color: '#bbf7d0', textDecoration: 'underline', cursor: 'pointer', fontSize: 12, fontFamily: 'inherit', padding: 0 }}
                    >
                      Retry
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="aime-roadmap-idea-description" style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#dbe7ff', marginBottom: 6 }}>
                  Description <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <textarea
                  id="aime-roadmap-idea-description"
                  ref={descriptionRef}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the idea or improvement. This text becomes the roadmap item."
                  rows={6}
                  style={{ ...inputStyle, resize: 'vertical', minHeight: 130 }}
                />
              </div>

              <div>
                <label htmlFor="aime-roadmap-idea-tags" style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#dbe7ff', marginBottom: 6 }}>
                  Tags
                </label>
                <input
                  id="aime-roadmap-idea-tags"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="idea, roadmap"
                  style={inputStyle}
                />
                <div style={{ marginTop: 5, fontSize: 11, color: 'rgba(255,255,255,0.48)' }}>
                  Default tags are applied automatically; edit them if needed.
                </div>
              </div>

              <div style={{ padding: '9px 12px', background: 'rgba(69,64,232,0.12)', border: '1px solid rgba(69,64,232,0.28)', borderRadius: 8, fontSize: 12, lineHeight: 1.45, color: '#c7d2fe' }}>
                Creates a Product Roadmap item in the selected column. It won’t appear in the Feedback &amp; Actions list.
              </div>

              {error && (
                <div role="alert" style={{ padding: '8px 12px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 8, color: '#fca5a5', fontSize: 13 }}>
                  {error}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 2 }}>
                <button type="button" onClick={onClose} disabled={submitting} style={secondaryButtonStyle}>Cancel</button>
                <button type="button" onClick={() => void handleSubmit()} disabled={!canSubmit} style={{ ...primaryButtonStyle, opacity: canSubmit ? 1 : 0.55, cursor: canSubmit ? 'pointer' : 'not-allowed' }}>
                  {submitting ? 'Adding…' : 'Add to Roadmap'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}
