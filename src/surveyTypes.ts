export type SurveyQuestionType =
  | 'nps'
  | 'boolean'
  | 'single'
  | 'multiple'
  | 'checkbox'
  | 'dropdown'
  | 'rank'
  | 'scale'
  | 'rating'
  | 'text'
  | 'date'
  | 'time'
  | 'file'

export interface SurveyQuestion {
  id: string
  text: string
  type: SurveyQuestionType
  required?: boolean
  options?: string[]
  scale?: { min: number; max: number; minLabel?: string; maxLabel?: string }
}

export interface SurveySkipRule {
  id: string
  questionId: string
  answer: string
  jumpToId: string
}

export interface Survey {
  _id: string
  project_id: string
  kind: 'survey' | 'questionnaire'
  title: string
  description: string
  status: 'draft' | 'live' | 'closed'
  questions: SurveyQuestion[]
  skip_rules?: SurveySkipRule[]
}
