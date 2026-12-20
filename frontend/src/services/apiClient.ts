import type {
  AuthResponse,
  CourseDetail,
  CourseProgress,
  CourseSummary,
  Enrollment,
  LessonDetail,
  QuizAttemptResponse,
  TutorAskResponse,
  User,
} from '../types/api';
import { demoEngine } from './demoEngine';

const API_BASE = import.meta.env.VITE_API_BASE_URL as string | undefined;
export const IS_DEMO_MODE = !API_BASE || import.meta.env.VITE_DEMO_MODE === 'true';

let memoryToken: string | null = null;

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (memoryToken) {
    headers.Authorization = `Bearer ${memoryToken}`;
  }
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body?.detail?.message || `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export const apiClient = {
  async register(email: string, password: string, displayName: string): Promise<AuthResponse> {
    if (IS_DEMO_MODE) return demoEngine.register(email, displayName);
    const data = await request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, display_name: displayName }),
    });
    memoryToken = data.access_token;
    return data;
  },

  async login(email: string, password: string): Promise<AuthResponse> {
    if (IS_DEMO_MODE) return demoEngine.login(email, password);
    const data = await request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    memoryToken = data.access_token;
    return data;
  },

  async logout(): Promise<void> {
    if (IS_DEMO_MODE) {
      demoEngine.logout();
      return;
    }
    await request('/auth/logout', { method: 'POST' });
    memoryToken = null;
  },

  async me(): Promise<User | null> {
    if (IS_DEMO_MODE) return demoEngine.me();
    try {
      return await request<User>('/auth/me');
    } catch {
      return null;
    }
  },

  async listCourses(topic?: string): Promise<CourseSummary[]> {
    if (IS_DEMO_MODE) return demoEngine.listCourses(topic);
    const query = topic ? `?topic=${encodeURIComponent(topic)}` : '';
    return request<CourseSummary[]>(`/courses${query}`);
  },

  async getCourse(courseId: string): Promise<CourseDetail> {
    if (IS_DEMO_MODE) return demoEngine.getCourse(courseId);
    return request<CourseDetail>(`/courses/${courseId}`);
  },

  async enroll(courseId: string, levelId?: string): Promise<Enrollment> {
    if (IS_DEMO_MODE) return demoEngine.enroll(courseId, levelId);
    return request<Enrollment>(`/courses/${courseId}/enroll`, {
      method: 'POST',
      body: JSON.stringify({ level_id: levelId ?? null }),
    });
  },

  async myEnrollments(): Promise<Enrollment[]> {
    if (IS_DEMO_MODE) return demoEngine.myEnrollments();
    return request<Enrollment[]>('/enrollments/me');
  },

  async getLesson(lessonId: string): Promise<LessonDetail> {
    if (IS_DEMO_MODE) return demoEngine.getLesson(lessonId);
    return request<LessonDetail>(`/lessons/${lessonId}`);
  },

  async getProgress(courseId: string): Promise<CourseProgress> {
    if (IS_DEMO_MODE) return demoEngine.getProgress(courseId);
    return request<CourseProgress>(`/progress/course/${courseId}`);
  },

  async completeLesson(courseId: string, lessonId: string): Promise<CourseProgress> {
    if (IS_DEMO_MODE) return demoEngine.completeLesson(courseId, lessonId);
    await request(`/lessons/${lessonId}/complete`, { method: 'POST' });
    return this.getProgress(courseId);
  },

  async startAttempt(quizId: string): Promise<QuizAttemptResponse> {
    if (IS_DEMO_MODE) return demoEngine.startAttempt(quizId);
    return request<QuizAttemptResponse>(`/quizzes/${quizId}/attempts`, { method: 'POST' });
  },

  async submitAttempt(
    attemptId: string,
    answers: Record<string, string[]>,
  ): Promise<QuizAttemptResponse> {
    if (IS_DEMO_MODE) return demoEngine.submitAttempt(attemptId, answers);
    return request<QuizAttemptResponse>(`/quiz-attempts/${attemptId}/submit`, {
      method: 'POST',
      body: JSON.stringify({ answers }),
    });
  },

  async askTutor(lessonId: string, question: string): Promise<TutorAskResponse> {
    if (IS_DEMO_MODE) return demoEngine.askTutor(lessonId, question);
    return request<TutorAskResponse>('/tutor/ask', {
      method: 'POST',
      body: JSON.stringify({ lesson_id: lessonId, question }),
    });
  },

  async createCourse(
    title: string,
    slug: string,
    description: string,
    topics: string[],
  ): Promise<CourseSummary> {
    if (IS_DEMO_MODE) return demoEngine.createCourse(title, slug, description, topics);
    const created = await request<CourseSummary>('/admin/courses', {
      method: 'POST',
      body: JSON.stringify({ title, slug, description, topics }),
    });
    return request<CourseSummary>(`/admin/courses/${created.id}/publish`, { method: 'POST' });
  },
};
