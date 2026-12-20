import { beforeEach, describe, expect, it } from 'vitest';
import { demoEngine } from '../services/demoEngine';

describe('demoEngine learning flow', () => {
  beforeEach(() => {
    const store: Record<string, string> = {};
    Object.defineProperty(globalThis, 'localStorage', {
      value: {
        getItem: (k: string) => store[k] ?? null,
        setItem: (k: string, v: string) => {
          store[k] = v;
        },
        removeItem: (k: string) => {
          delete store[k];
        },
      },
      configurable: true,
    });
  });

  it('supports login, enrollment, quiz remediation, and completion', () => {
    const auth = demoEngine.login('learner@ailearn.dev', 'LearnerPass123!');
    expect(auth.user.role).toBe('learner');

    const courses = demoEngine.listCourses();
    expect(courses.length).toBeGreaterThan(0);

    const enrollment = demoEngine.enroll(courses[0].id);
    expect(enrollment.status).toBe('active');

    const lesson = demoEngine.getLesson('les-react-1');
    const attempt = demoEngine.startAttempt(lesson.quiz!.id);
    const failed = demoEngine.submitAttempt(attempt.id, {
      'q-1': ['opt-1b'],
      'q-2': ['opt-2b'],
    });
    expect(failed.passed).toBe(false);
    expect(failed.remediation).toBeTruthy();

    const retry = demoEngine.startAttempt(lesson.quiz!.id);
    const passed = demoEngine.submitAttempt(retry.id, {
      'q-1': ['opt-1a'],
      'q-2': ['opt-2a'],
    });
    expect(passed.passed).toBe(true);

    const progress = demoEngine.completeLesson(courses[0].id, 'les-react-1');
    expect(progress.completed_lesson_ids).toContain('les-react-1');
  });
});
