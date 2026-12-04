import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { fetchPublicSurvey, fetchSurveys, submitPublicSurveyResponse, submitSurveyResponse, SurveySubmitError } from './surveys'
import type { Survey, SurveyQuestion, SurveySkipRule } from './surveyTypes'

const FONT_STACK = "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
const DRAFT_PREFIX = 'aime-survey-draft:'

const colors = {
  panel: '#141c2f',
  panelStrong: '#1a243e',
  item: 'rgba(255,255,255,0.04)',
  border: 'rgba(255,255,255,0.12)',
  borderStrong: 'rgba(255,255,255,0.25)',
  text: '#f8fafc',
  muted: 'rgba(255,255,255,0.62)',
  primary: '#7C3AED',
  primarySoft: 'rgba(124,58,237,0.2)',
  danger: '#f87171',
}

function visibleQuestions(survey: Survey, answers: Record<string, unknown>): SurveyQuestion[] {
  const rules: SurveySkipRule[] = survey.skip_rules ?? []
  const visible: SurveyQuestion[] = []
  const visited = new Set<number>()
  let index = 0
  while (index >= 0 && index < survey.questions.length && !visited.has(index)) {
    visited.add(index)
    const question = survey.questions[index]
    visible.push(question)
    const answer = answers[question.id]
    const rule = rules.find(item => item.questionId === question.id && String(answer ?? '') === String(item.answer ?? ''))
    if (rule) {
      const jump = survey.questions.findIndex(item => item.id === rule.jumpToId)
      if (jump >= 0) {
        index = jump
        continue
      }
    }
    index += 1
  }
  return visible
}

function isMissing(question: SurveyQuestion, answers: Record<string, unknown>): boolean {
  const value = answers[question.id]
  return value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0)
}

function optionButtonStyle(selected: boolean): React.CSSProperties {
  return {
    display: 'flex', alignItems: 'center', gap: 10, width: '100%', textAlign: 'left',
    padding: '11px 14px', borderRadius: 10, cursor: 'pointer', fontFamily: 'inherit',
    border: `1px solid ${selected ? colors.primary : colors.border}`,
    background: selected ? colors.primarySoft : colors.item,
    color: colors.text, fontSize: 14,
  }
}

function NpsButtons({
  question,
  value,
  onChange,
}: {
  question: SurveyQuestion
  value: number | undefined
  onChange: (value: number) => void
}) {
  const scale = question.scale ?? { min: 0, max: 10 }
  const min = question.type === 'nps' ? 0 : scale.min
  const max = question.type === 'nps' ? 10 : scale.max
  const values = Array.from({ length: max - min + 1 }, (_, index) => min + index)
  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {values.map(option => {
          const selected = value === option
          return (
            <button
              key={option}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(option)}
              style={{
                minWidth: 38, height: 38, padding: '0 10px', borderRadius: 9, cursor: 'pointer',
                border: `1px solid ${selected ? colors.primary : colors.borderStrong}`,
                background: selected ? colors.primary : 'rgba(255,255,255,0.04)',
                color: '#fff', fontSize: 13, fontWeight: 600, fontFamily: 'inherit',
              }}
            >
              {option}
            </button>
          )
        })}
      </div>
      {(scale.minLabel || scale.maxLabel) && (
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, color: colors.muted, fontSize: 11 }}>
          <span>{scale.minLabel}</span>
          <span>{scale.maxLabel}</span>
        </div>
      )}
    </div>
  )
}

function StarRating({ question, value, onChange }: { question: SurveyQuestion; value: number | undefined; onChange: (value: number) => void }) {
  const max = question.scale?.max ?? 5
  return (
    <div role="radiogroup" aria-label={question.text} style={{ display: 'flex', gap: 6 }}>
      {Array.from({ length: max }, (_, index) => index + 1).map(star => {
        const selected = (value ?? 0) >= star
        return (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={value === star}
            aria-label={`${star} of ${max}`}
            onClick={() => onChange(star)}
            style={{ width: 34, height: 34, border: 0, background: 'transparent', cursor: 'pointer', padding: 2 }}
          >
            <svg viewBox="0 0 24 24" width="26" height="26" fill={selected ? colors.primary : 'none'} stroke={selected ? colors.primary : colors.muted} strokeWidth="1.5">
              <path d="M12 3.6l2.5 5.1 5.6.8-4 3.9.9 5.6-5-2.6-5 2.6.9-5.6-4-3.9 5.6-.8L12 3.6Z" />
            </svg>
          </button>
        )
      })}
    </div>
  )
}

function Ranking({
  question,
  value,
  onChange,
}: {
  question: SurveyQuestion
  value: unknown
  onChange: (value: string[]) => void
}) {
  const order = Array.isArray(value) && value.length ? (value as string[]) : question.options ?? []
  const move = (index: number, delta: number) => {
    const next = [...order]
    const target = index + delta
    if (target < 0 || target >= next.length) return
    ;[next[index], next[target]] = [next[target], next[index]]
    onChange(next)
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {order.map((option, index) => (
        <div
          key={option}
          style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', border: `1px solid ${colors.border}`, borderRadius: 10, background: colors.item }}
        >
          <span style={{ width: 22, height: 22, borderRadius: 6, display: 'grid', placeItems: 'center', background: colors.border, fontSize: 12, fontWeight: 700 }}>{index + 1}</span>
          <span style={{ flex: 1, fontSize: 14 }}>{option}</span>
          <button type="button" aria-label={`Move ${option} up`} disabled={index === 0} onClick={() => move(index, -1)} style={{ background: 'transparent', border: 0, color: colors.muted, cursor: index === 0 ? 'default' : 'pointer', padding: 4 }}>↑</button>
          <button type="button" aria-label={`Move ${option} down`} disabled={index === order.length - 1} onClick={() => move(index, 1)} style={{ background: 'transparent', border: 0, color: colors.muted, cursor: index === order.length - 1 ? 'default' : 'pointer', padding: 4 }}>↓</button>
        </div>
      ))}
    </div>
  )
}

function QuestionField({
  question,
  value,
  onChange,
}: {
  question: SurveyQuestion
  value: unknown
  onChange: (value: unknown) => void
}) {
  if (question.type === 'rating') {
    return <StarRating question={question} value={typeof value === 'number' ? value : undefined} onChange={onChange} />
  }
  if (question.type === 'nps' || question.type === 'scale') {
    return <NpsButtons question={question} value={typeof value === 'number' ? value : undefined} onChange={onChange} />
  }
  if (question.type === 'boolean') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {[true, false].map(option => (
          <button key={String(option)} type="button" aria-pressed={value === option} onClick={() => onChange(option)} style={optionButtonStyle(value === option)}>
            <span style={{ width: 16, height: 16, borderRadius: '50%', border: `2px solid ${value === option ? colors.primary : colors.muted}`, display: 'grid', placeItems: 'center' }}>
              {value === option && <span style={{ width: 7, height: 7, borderRadius: '50%', background: colors.primary }} />}
            </span>
            {option ? 'True' : 'False'}
          </button>
        ))}
      </div>
    )
  }
  if (question.type === 'single') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {(question.options ?? []).map(option => (
          <button key={option} type="button" aria-pressed={value === option} onClick={() => onChange(option)} style={optionButtonStyle(value === option)}>
            <span style={{ width: 16, height: 16, borderRadius: '50%', border: `2px solid ${value === option ? colors.primary : colors.muted}`, display: 'grid', placeItems: 'center' }}>
              {value === option && <span style={{ width: 7, height: 7, borderRadius: '50%', background: colors.primary }} />}
            </span>
            {option}
          </button>
        ))}
      </div>
    )
  }
  if (question.type === 'multiple' || question.type === 'checkbox') {
    const selected = Array.isArray(value) ? (value as string[]) : []
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {(question.options ?? []).map(option => {
          const checked = selected.includes(option)
          return (
            <button
              key={option}
              type="button"
              aria-pressed={checked}
              onClick={() => onChange(checked ? selected.filter(item => item !== option) : [...selected, option])}
              style={optionButtonStyle(checked)}
            >
              <span style={{ width: 16, height: 16, borderRadius: 4, border: `2px solid ${checked ? colors.primary : colors.muted}`, display: 'grid', placeItems: 'center', fontSize: 11 }}>
                {checked ? '✓' : ''}
              </span>
              {option}
            </button>
          )
        })}
      </div>
    )
  }
  if (question.type === 'dropdown') {
    return (
      <select
        value={typeof value === 'string' ? value : ''}
        onChange={event => onChange(event.target.value)}
        style={{ width: '100%', height: 42, padding: '0 12px', borderRadius: 10, border: `1px solid ${colors.border}`, background: colors.panelStrong, color: colors.text, fontSize: 14, colorScheme: 'dark' }}
      >
        <option value="">Choose...</option>
        {(question.options ?? []).map(option => <option key={option} value={option}>{option}</option>)}
      </select>
    )
  }
  if (question.type === 'rank') {
    return <Ranking question={question} value={value} onChange={onChange} />
  }
  if (question.type === 'date' || question.type === 'time') {
    return (
      <input
        type={question.type}
        value={typeof value === 'string' ? value : ''}
        onChange={event => onChange(event.target.value)}
        style={{ height: 42, padding: '0 12px', borderRadius: 10, border: `1px solid ${colors.border}`, background: colors.item, color: colors.text, colorScheme: 'dark', fontSize: 14 }}
      />
    )
  }
  if (question.type === 'file') {
    return <p style={{ margin: 0, color: colors.muted, fontSize: 13 }}>File upload is not available for this survey.</p>
  }
  return (
    <textarea
      value={typeof value === 'string' ? value : ''}
      onChange={event => onChange(event.target.value)}
      placeholder="Type your answer..."
      rows={4}
      style={{ width: '100%', minHeight: 96, resize: 'vertical', padding: '12px 14px', borderRadius: 10, border: `1px solid ${colors.borderStrong}`, background: colors.item, color: colors.text, fontFamily: 'inherit', fontSize: 14, lineHeight: 1.5, boxSizing: 'border-box', outline: 'none' }}
    />
  )
}

function draftKey(projectId: string, surveyId: string) {
  return `${DRAFT_PREFIX}${projectId}:${surveyId}`
}

function participantKey(projectId: string): string {
  const storageKey = `aime-survey-respondent:${projectId}`
  try {
    const saved = localStorage.getItem(storageKey)
    if (saved && /^[a-zA-Z0-9_-]{20,64}$/.test(saved)) return saved
    const generated = typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `participant_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`
    localStorage.setItem(storageKey, generated)
    return generated
  } catch {
    return `participant_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`
  }
}

export function FillSurveyDialog({
  open,
  projectId,
  projectsMsBaseUrl,
  projectsMsToken,
  publicSurveyToken,
  initialSurveyId,
  onClose,
}: {
  open: boolean
  projectId: string
  projectsMsBaseUrl: string
  projectsMsToken: string
  publicSurveyToken?: string
  initialSurveyId?: string | null
  onClose: () => void
}) {
  const [surveys, setSurveys] = useState<Survey[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [active, setActive] = useState<Survey | null>(null)
  const [answers, setAnswers] = useState<Record<string, unknown>>({})
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [respondentName, setRespondentName] = useState('')
  const [respondentEmail, setRespondentEmail] = useState('')
  const dialogRef = useRef<HTMLDivElement>(null)
  const previousFocus = useRef<HTMLElement | null>(null)

  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true)
    setError(null)
    try {
      if (publicSurveyToken) {
        const survey = await fetchPublicSurvey(projectsMsBaseUrl, publicSurveyToken, signal)
        setSurveys([survey])
        setActive(survey)
        return
      }
      const live = await fetchSurveys(projectsMsBaseUrl, projectId, projectsMsToken, signal)
      setSurveys(live)
      if (initialSurveyId) {
        const match = live.find(survey => survey._id === initialSurveyId)
        if (match) setActive(match)
      }
    } catch (err) {
      if (!signal?.aborted) setError(err instanceof Error ? err.message : 'Could not load surveys.')
    } finally {
      if (!signal?.aborted) setLoading(false)
    }
  }, [initialSurveyId, projectId, projectsMsBaseUrl, projectsMsToken, publicSurveyToken])

  useEffect(() => {
    if (!open) return
    setActive(null)
    setAnswers({})
    setSubmitted(false)
    setError(null)
    const controller = new AbortController()
    void load(controller.signal)
    return () => controller.abort()
  }, [open, load])

  useEffect(() => {
    if (!open) return
    previousFocus.current = document.activeElement as HTMLElement | null
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const timer = window.setTimeout(() => dialogRef.current?.focus(), 20)
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }
      if (event.key !== 'Tab' || !dialogRef.current) return
      const nodes = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
        ),
      ).filter(node => node.offsetParent !== null)
      if (!nodes.length) return
      const first = nodes[0]
      const last = nodes[nodes.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      previousFocus.current?.focus()
    }
  }, [open, onClose])

  const selectSurvey = (survey: Survey) => {
    setActive(survey)
    setSubmitted(false)
    setError(null)
  }

  useEffect(() => {
    if (!active) return
    let next: Record<string, unknown> = {}
    try {
      const saved = localStorage.getItem(draftKey(projectId, active._id))
      if (saved) next = JSON.parse(saved)
    } catch {
      next = {}
    }
    for (const question of active.questions) {
      if (question.type === 'rank' && !Array.isArray(next[question.id])) {
        next[question.id] = [...(question.options ?? [])]
      }
    }
    setAnswers(next)
  }, [active, projectId])

  const answer = (questionId: string, value: unknown) => {
    setError(null)
    setAnswers(current => {
      const next = { ...current, [questionId]: value }
      if (active) {
        try { localStorage.setItem(draftKey(projectId, active._id), JSON.stringify(next)) } catch {}
      }
      return next
    })
  }

  const back = () => {
    setActive(null)
    setSubmitted(false)
    setError(null)
  }

  const currentQuestions = useMemo(() => (active ? visibleQuestions(active, answers) : []), [active, answers])

  const submit = async () => {
    if (!active || submitting) return
    const missing = currentQuestions.find(question => question.required && isMissing(question, answers))
    if (missing) {
      setError(`Please answer: ${missing.text}`)
      document.getElementById(`survey-q-${missing.id}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' })
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      if (publicSurveyToken) {
        await submitPublicSurveyResponse(projectsMsBaseUrl, publicSurveyToken, answers, {
          name: respondentName.trim() || undefined,
          email: respondentEmail.trim() || undefined,
        })
      } else {
        await submitSurveyResponse(projectsMsBaseUrl, projectId, active._id, projectsMsToken, answers, participantKey(projectId))
      }
      try { localStorage.removeItem(draftKey(projectId, active._id)) } catch {}
      setSubmitted(true)
    } catch (err) {
      if (err instanceof SurveySubmitError && err.status === 409) {
        setError('You have already responded to this survey.')
      } else {
        setError(err instanceof Error ? err.message : 'Could not submit your response.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (!open) return null

  const title = active ? active.title : 'Fill a survey'
  const subtitle = active
    ? submitted
      ? ''
      : 'Answer the questions below, then submit.'
    : 'Choose a survey to complete.'

  return createPortal(
    <div
      onClick={onClose}
      style={{ position: 'fixed', inset: 0, zIndex: 100000, background: 'rgba(5,8,15,0.6)', display: 'grid', placeItems: 'center', padding: 16, fontFamily: FONT_STACK }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        onClick={event => event.stopPropagation()}
        style={{
          width: 'min(560px, calc(100vw - 32px))',
          maxHeight: 'min(720px, calc(100vh - 32px))',
          display: 'flex', flexDirection: 'column', overflow: 'hidden',
          borderRadius: 16, background: colors.panel,
          border: `1px solid ${colors.border}`,
          boxShadow: '0 24px 80px rgba(0,0,0,0.55)',
          color: colors.text, outline: 'none',
        }}
      >
        {!submitted && (
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, padding: '20px 22px 16px', borderBottom: `1px solid ${colors.border}` }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.01em' }}>{title}</div>
              {subtitle && <div style={{ marginTop: 4, fontSize: 13, color: colors.muted }}>{subtitle}</div>}
            </div>
            <button
              type="button"
              aria-label="Close"
              title="Close"
              onClick={onClose}
              style={{ flex: '0 0 auto', width: 32, height: 32, borderRadius: 8, border: 0, background: 'transparent', color: colors.muted, cursor: 'pointer', display: 'grid', placeItems: 'center' }}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
          </div>
        )}

        {submitted ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, padding: '28px 24px 24px', textAlign: 'center' }}>
            <h2 style={{ margin: 0, fontSize: 24, lineHeight: 1.2, fontWeight: 700 }}>Thank you</h2>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5, color: colors.muted, maxWidth: 340 }}>Thanks for your response. It has been submitted successfully.</p>
            <button type="button" onClick={onClose} style={{ marginTop: 8, height: 40, padding: '0 18px', border: 0, borderRadius: 10, background: colors.primary, color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>Done</button>
          </div>
        ) : !active ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '20px 22px', overflowY: 'auto' }}>
            {loading && <div style={{ padding: 20, textAlign: 'center', color: colors.muted, fontSize: 13 }}>Loading surveys...</div>}
            {error && (
              <div style={{ padding: '12px 14px', borderRadius: 10, border: `1px solid ${colors.danger}`, background: 'rgba(239,68,68,0.1)', color: colors.danger, fontSize: 13 }}>
                {error}
                <button type="button" onClick={() => void load()} style={{ marginLeft: 10, border: 0, background: 'transparent', color: colors.text, fontSize: 12, cursor: 'pointer', textDecoration: 'underline' }}>Retry</button>
              </div>
            )}
            {!loading && !error && surveys.length === 0 && (
              <div style={{ padding: '40px 0', textAlign: 'center', color: colors.muted, fontSize: 13 }}>No surveys available.</div>
            )}
            {!loading && surveys.map(survey => (
              <button
                key={survey._id}
                type="button"
                onClick={() => selectSurvey(survey)}
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 8, textAlign: 'left', padding: '16px 18px', border: `1px solid ${colors.border}`, borderRadius: 12, background: colors.item, color: colors.text, cursor: 'pointer', fontFamily: 'inherit' }}
              >
                <span style={{ fontSize: 15, fontWeight: 600 }}>{survey.title}</span>
                {survey.description && <span style={{ fontSize: 13, lineHeight: 1.5, color: colors.muted }}>{survey.description}</span>}
                <span style={{ fontSize: 12, color: colors.muted }}>{survey.questions.length === 1 ? '1 question' : `${survey.questions.length} questions`}</span>
              </button>
            ))}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20, padding: '20px 22px', overflowY: 'auto' }}>
              {publicSurveyToken && (
                <div style={{ display: 'grid', gap: 8, gridTemplateColumns: '1fr 1fr' }}>
                  <input value={respondentName} onChange={event => setRespondentName(event.target.value)} placeholder="Your name (optional)" style={{ height: 38, padding: '0 10px', borderRadius: 9, border: `1px solid ${colors.border}`, background: colors.item, color: colors.text, fontFamily: 'inherit', fontSize: 13 }} />
                  <input value={respondentEmail} onChange={event => setRespondentEmail(event.target.value)} placeholder="Email (optional)" style={{ height: 38, padding: '0 10px', borderRadius: 9, border: `1px solid ${colors.border}`, background: colors.item, color: colors.text, fontFamily: 'inherit', fontSize: 13 }} />
                </div>
              )}
              {currentQuestions.map(question => (
                <div id={`survey-q-${question.id}`} key={question.id} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', gap: 4, fontSize: 14, fontWeight: 600, lineHeight: 1.45 }}>
                    <span>{question.text}</span>
                    {question.required && <span style={{ color: colors.danger }}>*</span>}
                  </div>
                  <QuestionField question={question} value={answers[question.id]} onChange={value => answer(question.id, value)} />
                </div>
              ))}
              {error && (
                <div role="alert" style={{ padding: '12px 14px', borderRadius: 10, border: `1px solid ${colors.danger}`, background: 'rgba(239,68,68,0.1)', color: colors.danger, fontSize: 13 }}>{error}</div>
              )}
            </div>
            <div style={{ flexShrink: 0, display: 'flex', justifyContent: 'flex-end', gap: 10, padding: '12px 22px 18px', borderTop: `1px solid ${colors.border}` }}>
              {!publicSurveyToken && (
                <button type="button" onClick={back} disabled={submitting} style={{ height: 40, padding: '0 18px', borderRadius: 10, border: `1px solid ${colors.border}`, background: 'transparent', color: colors.text, fontSize: 13, fontWeight: 600, cursor: submitting ? 'default' : 'pointer' }}>Back</button>
              )}
              <button type="button" onClick={() => void submit()} disabled={submitting} style={{ height: 40, padding: '0 18px', borderRadius: 10, border: 0, background: colors.primary, color: '#fff', fontSize: 13, fontWeight: 600, cursor: submitting ? 'wait' : 'pointer', opacity: submitting ? 0.7 : 1 }}>
                {submitting ? 'Submitting...' : 'Submit'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}
