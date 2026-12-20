export interface User {
  id: string;
  email: string;
  display_name: string;
  role: 'learner' | 'author' | 'admin';
}

export interface AuthResponse {
  user: User;
  access_token: string;
}

export interface CourseSummary {
  id: string;
  slug: string;
  title: string;
  description: string;
  topics: string[];
  status: string;
}

export interface LessonSummary {
  id: string;
  title: string;
  sequence: number;
  estimated_minutes: number;
}

export interface ModuleSummary {
  id: string;
  title: string;
  sequence: number;
  lessons: LessonSummary[];
}

export interface CourseLevelSummary {
  id: string;
  name: string;
  sequence: number;
  is_default: boolean;
  required_score: number;
  modules: ModuleSummary[];
}

export interface CourseDetail extends CourseSummary {
  levels: CourseLevelSummary[];
}

export interface CodeExample {
  id: string;
  title: string;
  language: string;
  source_code: string;
  explanation: string;
  sequence: number;
}

export interface QuizOptionPublic {
  id: string;
  text: string;
}

export interface QuestionPublic {
  id: string;
  type: string;
  prompt: string;
  points: number;
  sequence: number;
  options: QuizOptionPublic[];
}

export interface QuizPublic {
  id: string;
  passing_score: number;
  attempt_limit: number;
  questions: QuestionPublic[];
}

export interface LessonDetail {
  id: string;
  module_id: string;
  title: string;
  sequence: number;
  objectives: string[];
  content_markdown: string;
  transcript: string;
  estimated_minutes: number;
  code_examples: CodeExample[];
  quiz: QuizPublic | null;
}

export interface Enrollment {
  id: string;
  course_id: string;
  selected_level_id: string;
  status: string;
  enrolled_at: string;
  completed_at: string | null;
}

export interface CourseProgress {
  course_id: string;
  enrollment_id: string;
  selected_level_id: string;
  completed_lesson_ids: string[];
  total_lessons: number;
  progress_percent: number;
  course_completed: boolean;
  next_lesson_id: string | null;
}

export interface QuestionFeedback {
  question_id: string;
  correct: boolean;
  explanation: string;
}

export interface QuizAttemptResponse {
  id: string;
  quiz_id: string;
  attempt_number: number;
  score: number | null;
  passed: boolean | null;
  started_at: string;
  submitted_at: string | null;
  remediation: string | NoneOrString;
  feedback: QuestionFeedback[];
}

type NoneOrString = string | null;

export interface TutorAskResponse {
  answer: string;
  hint?: string | null;
  provider: string;
  model: string;
  fallback_used: boolean;
}
