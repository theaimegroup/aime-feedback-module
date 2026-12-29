import type { ReactNode } from 'react'

export type FeedbackType = 'bug' | 'feature_request' | 'improvement' | 'question' | 'roadmap_idea'
export type FeedbackPriority = 'low' | 'medium' | 'high' | 'critical'
export type FeedbackStatus = 'new' | 'triaged' | 'in_progress' | 'resolved' | 'closed'

export interface NotifyUser {
  id: string
  name: string
}

export interface FeedbackImage {
  id: string
  url: string
  name: string
  type: string
}

export interface FeedbackComment {
  text: string
  author_name: string
  source: 'user' | 'annotation'
  metadata?: { note_color?: string }
}

export interface FeedbackMeta {
  url: string
  page_title?: string
  browser?: string
  os?: string
  screen?: string
}

export interface FeedbackPayload {
  title: string
  description: string
  type: FeedbackType
  status?: FeedbackStatus
  priority: FeedbackPriority
  tags: string[]
  images: FeedbackImage[]
  comments: FeedbackComment[]
  metadata?: FeedbackMeta
  submitted_by_name?: string
  submitted_by_email?: string
  notify_user_ids?: string[]
  teams_url?: string
  /** Stable client-generated idempotency key for safe retries. */
  client_submission_id?: string
  roadmap_column_id?: string
}

export interface FeedbackSubmission {
  id?: string
  feedbackNumber?: number
  status?: FeedbackStatus
  statusUrl?: string
  roadmapTaskId?: string
}

export interface FeedbackProviderProps {
  projectId: string
  projectsMsToken: string
  projectsMsBaseUrl: string
  filesMsApiBaseUrl: string
  filesMsToken: string
  fabBackground?: string
  /** Render the built-in floating action button. Set to `false` if you'll trigger the widget from a custom UI via `useFeedback()`. Defaults to `true`. */
  showFab?: boolean
  /** Show the Fill Survey menu entry. Defaults to true when a projects token is present. */
  enableSurveys?: boolean
  /** Signed public survey token. When set, the widget can answer that survey without a project login. */
  publicSurveyToken?: string
  /** Default tags applied to FAB roadmap-idea submissions. Defaults to ["idea", "roadmap"]. */
  roadmapDefaultTags?: string[]
  /** Optional URL of the AIME teams app (e.g. `https://teams.aime.works`). When provided, the modal header renders an "AIME Teams" link that deep-links to the project's feedback inbox. An env badge (DEV/BETA) is auto-derived from this URL. */
  teamsUrl?: string
  /** Name shown as the comment author when the user submits feedback with annotations */
  userName?: string
  /** Submitter's email from the host app's session. When provided, the email field is pre-filled and "Notify me when resolved" is pre-checked. */
  userEmail?: string
  /**
   * Project members available for targeted notifications. When provided, a
   * multi-select appears in the form (max 5).
   *
   * Accepts either a `NotifyUser[]` or a raw string (e.g. straight from
   * `import.meta.env.VITE_FEEDBACK_NOTIFY_USERS`) — the provider parses it
   * defensively and ignores anything malformed, so a bad env value can't crash
   * the host app.
   */
  notifyUsers?: NotifyUser[] | string
  children: ReactNode
}

export interface FeedbackContextValue {
  /** Open the feedback widget (triggers screenshot capture then renders the modal). */
  open: () => void
  /** Close the feedback widget. */
  close: () => void
  /** Whether the widget modal is currently open. */
  isOpen: boolean
  /** Whether a screenshot capture is in progress. */
  isCapturing: boolean
  /** Open the live survey picker. */
  openSurveys: () => void
  /** Open one live survey by id. */
  openSurvey: (surveyId: string) => void
  /** Open the separate product-roadmap idea form. */
  openRoadmapIdea: () => void
}

export interface FeedbackWidgetHandle {
  open: () => void
  close: () => void
  openSurveys: () => void
  openSurvey: (surveyId: string) => void
  openRoadmapIdea: () => void
}
