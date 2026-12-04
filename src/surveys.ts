import type { Survey } from './surveyTypes'

export class SurveySubmitError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = 'SurveySubmitError'
    this.status = status
  }
}

function authHeaders(token: string): HeadersInit {
  return {
    'Content-Type': 'application/json',
    Authorization: token,
  }
}

async function readJson(res: Response): Promise<any> {
  try {
    return await res.json()
  } catch {
    return null
  }
}

export async function fetchSurveys(
  projectsMsBaseUrl: string,
  projectId: string,
  token: string,
  signal?: AbortSignal,
): Promise<Survey[]> {
  const res = await fetch(`${projectsMsBaseUrl}/${projectId}/surveys`, {
    headers: authHeaders(token),
    signal,
  })
  const json = await readJson(res)
  if (!res.ok || json?.hasError) {
    const message = res.status === 401 ? 'Your session has expired. Reopen the preview to continue.' : json?.message || 'Could not load surveys.'
    throw new SurveySubmitError(message, res.status)
  }
  const surveys: Survey[] = json?.data?.surveys ?? []
  return surveys.filter(survey => survey.status === 'live')
}

export async function submitSurveyResponse(
  projectsMsBaseUrl: string,
  projectId: string,
  surveyId: string,
  token: string,
  answers: Record<string, unknown>,
  respondentKey?: string,
  signal?: AbortSignal,
): Promise<void> {
  const res = await fetch(`${projectsMsBaseUrl}/${projectId}/surveys/${surveyId}/responses`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ answers, status: 'completed', channel: 'in_app', respondent_key: respondentKey ?? undefined }),
    signal,
  })
  const json = await readJson(res)
  if (!res.ok || json?.hasError) {
    const message = res.status === 401 ? 'Your session has expired. Reopen the preview to continue.' : json?.message || 'Could not submit your response.'
    throw new SurveySubmitError(message, res.status)
  }
}

function publicSurveysRoot(projectsMsBaseUrl: string): string {
  return `${projectsMsBaseUrl.replace(/\/projects\/?$/, '')}/surveys/public`
}

export async function fetchPublicSurvey(
  projectsMsBaseUrl: string,
  token: string,
  signal?: AbortSignal,
): Promise<Survey> {
  const res = await fetch(`${publicSurveysRoot(projectsMsBaseUrl)}/${token}`, { signal })
  const json = await readJson(res)
  if (!res.ok || json?.hasError) {
    const message = res.status === 404 ? 'This survey link is invalid or has expired.' : json?.message || 'Could not load this survey.'
    throw new SurveySubmitError(message, res.status)
  }
  return json?.data as Survey
}

export async function submitPublicSurveyResponse(
  projectsMsBaseUrl: string,
  token: string,
  answers: Record<string, unknown>,
  respondent?: { name?: string; email?: string },
  signal?: AbortSignal,
): Promise<void> {
  const res = await fetch(`${publicSurveysRoot(projectsMsBaseUrl)}/${token}/responses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      answers,
      respondent_name: respondent?.name || undefined,
      respondent_email: respondent?.email || undefined,
    }),
    signal,
  })
  const json = await readJson(res)
  if (!res.ok || json?.hasError) {
    throw new SurveySubmitError(json?.message || 'Could not submit your response.', res.status)
  }
}
