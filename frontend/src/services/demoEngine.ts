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

const STORAGE_KEY = 'novacode_demo_state_v1';

interface DemoQuizAnswerKey {
  [questionId: string]: { correctOptionIds: string[]; explanation: string };
}

interface DemoState {
  user: User | null;
  enrollments: Enrollment[];
  completedLessons: Record<string, string[]>;
  attempts: Record<string, { quizId: string; attemptNumber: number }>;
  customCourses: CourseDetail[];
}

const SEED_COURSES: CourseDetail[] = [
  {
    id: 'course-react-101',
    slug: 'react-interactive-mastery',
    title: 'React Interactive Mastery',
    description:
      'Master modern React from JSX and components to useState, useEffect, and data fetching with an AI teacher, live code demos, and adaptive quizzes.',
    topics: ['React', 'TypeScript', 'Hooks', 'Frontend'],
    status: 'published',
    levels: [
      {
        id: 'lvl-react-beg',
        name: 'Beginner',
        sequence: 1,
        is_default: true,
        required_score: 70,
        modules: [
          {
            id: 'mod-react-1',
            title: 'Module 1: Components, JSX & State',
            sequence: 1,
            lessons: [
              {
                id: 'les-react-1',
                title: '1.1 Your First React Component & JSX',
                sequence: 1,
                estimated_minutes: 8,
              },
              {
                id: 'les-react-2',
                title: '1.2 Interactive State with useState',
                sequence: 2,
                estimated_minutes: 10,
              },
            ],
          },
        ],
      },
      {
        id: 'lvl-react-int',
        name: 'Intermediate',
        sequence: 2,
        is_default: false,
        required_score: 75,
        modules: [
          {
            id: 'mod-react-2',
            title: 'Module 2: Side Effects & Custom Hooks',
            sequence: 1,
            lessons: [
              {
                id: 'les-react-3',
                title: '2.1 Side Effects & useEffect',
                sequence: 1,
                estimated_minutes: 12,
              },
            ],
          },
        ],
      },
    ],
  },
];

const SEED_LESSONS: Record<string, LessonDetail> = {
  'les-react-1': {
    id: 'les-react-1',
    module_id: 'mod-react-1',
    title: '1.1 Your First React Component & JSX',
    sequence: 1,
    estimated_minutes: 8,
    objectives: [
      'Understand what a React function component is',
      'Write valid JSX with dynamic curly-brace expressions',
      'Pass and render typed props safely',
    ],
    content_markdown:
      'React apps are built from reusable **components**—JavaScript functions that return UI.\n\nInside a component, you write **JSX**, which looks like HTML but lets you embed any JavaScript expression inside curly braces `{}`.',
    transcript:
      'Hi there! Welcome to React Interactive Mastery. Today we are building your very first React component. Think of a component like a custom HTML tag powered by a TypeScript function. Whenever you want to display dynamic data like a learner name, wrap it in curly braces inside JSX!',
    code_examples: [
      {
        id: 'code-1',
        title: 'GreetingCard.tsx',
        language: 'tsx',
        sequence: 1,
        source_code: `type GreetingProps = {
  name: string;
  streakDays: number;
};

export function GreetingCard({ name, streakDays }: GreetingProps) {
  return (
    <div className="rounded-xl border border-indigo-500/30 bg-slate-900 p-4">
      <h2 className="text-lg font-semibold">Hello, {name}!</h2>
      <p className="text-sm text-slate-300">
        Current learning streak: {streakDays} days
      </p>
    </div>
  );
}`,
        explanation: 'Curly braces {name} and {streakDays} evaluate TypeScript props directly inside JSX.',
      },
    ],
    quiz: {
      id: 'quiz-react-1',
      passing_score: 70,
      attempt_limit: 5,
      questions: [
        {
          id: 'q-1',
          type: 'single_choice',
          prompt: 'Which syntax embeds a JavaScript/TypeScript expression inside JSX?',
          points: 1,
          sequence: 1,
          options: [
            { id: 'opt-1a', text: 'Curly braces { expression }' },
            { id: 'opt-1b', text: 'Square brackets [ expression ]' },
            { id: 'opt-1c', text: 'Double quotes "expression"' },
          ],
        },
        {
          id: 'q-2',
          type: 'single_choice',
          prompt: 'How does data flow into a child React component?',
          points: 1,
          sequence: 2,
          options: [
            { id: 'opt-2a', text: 'Through props passed by its parent' },
            { id: 'opt-2b', text: 'By mutating global HTML attributes' },
          ],
        },
      ],
    },
  },
  'les-react-2': {
    id: 'les-react-2',
    module_id: 'mod-react-1',
    title: '1.2 Interactive State with useState',
    sequence: 2,
    estimated_minutes: 10,
    objectives: [
      'Initialize local component state with useState',
      'Trigger clean UI re-renders with functional state updates',
    ],
    content_markdown:
      'Props are read-only inputs from a parent, while **state** is data owned and updated by the component itself.\n\nCalling `setCount((prev) => prev + 1)` schedules a re-render with the new value.',
    transcript:
      'Now let us make our UI interactive! With the useState hook, React remembers values between renders and automatically updates the screen whenever you call the state setter function.',
    code_examples: [
      {
        id: 'code-2',
        title: 'CounterButton.tsx',
        language: 'tsx',
        sequence: 1,
        source_code: `import { useState } from 'react';

export function CounterButton() {
  const [count, setCount] = useState(0);

  return (
    <button
      onClick={() => setCount((c) => c + 1)}
      className="rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white"
    >
      Clicked {count} times
    </button>
  );
}`,
        explanation: 'Using a functional updater (c => c + 1) guarantees you always read the latest state.',
      },
    ],
    quiz: {
      id: 'quiz-react-2',
      passing_score: 70,
      attempt_limit: 5,
      questions: [
        {
          id: 'q-3',
          type: 'single_choice',
          prompt: 'What happens when you call the setter function returned by useState?',
          points: 1,
          sequence: 1,
          options: [
            { id: 'opt-3a', text: 'React updates state and schedules a re-render' },
            { id: 'opt-3b', text: 'The entire browser tab reloads' },
            { id: 'opt-3c', text: 'Nothing until you manually call render()' },
          ],
        },
      ],
    },
  },
  'les-react-3': {
    id: 'les-react-3',
    module_id: 'mod-react-2',
    title: '2.1 Side Effects & useEffect',
    sequence: 1,
    estimated_minutes: 12,
    objectives: [
      'Synchronize components with external systems using useEffect',
      'Control execution timing with dependency arrays',
    ],
    content_markdown:
      '`useEffect` runs side effects after React commits updates to the DOM—such as updating `document.title` or subscribing to events.\n\nAlways include a dependency array so your effect only re-runs when needed.',
    transcript:
      'Welcome to Intermediate React! Here we connect components to external browser APIs and timers using useEffect, and keep them predictable with clean dependency arrays.',
    code_examples: [
      {
        id: 'code-3',
        title: 'DocumentTitleSync.tsx',
        language: 'tsx',
        sequence: 1,
        source_code: `import { useEffect } from 'react';

export function DocumentTitleSync({ title }: { title: string }) {
  useEffect(() => {
    document.title = title;
  }, [title]);

  return <p>Active page title: {title}</p>;
}`,
        explanation: 'The dependency array [title] ensures the effect only runs when title changes.',
      },
    ],
    quiz: {
      id: 'quiz-react-3',
      passing_score: 70,
      attempt_limit: 5,
      questions: [
        {
          id: 'q-4',
          type: 'single_choice',
          prompt: 'Why do we pass a dependency array to useEffect?',
          points: 1,
          sequence: 1,
          options: [
            { id: 'opt-4a', text: 'To control which value changes re-run the effect' },
            { id: 'opt-4b', text: 'To skip TypeScript type checking' },
          ],
        },
      ],
    },
  },
};

const ANSWER_KEYS: DemoQuizAnswerKey = {
  'q-1': {
    correctOptionIds: ['opt-1a'],
    explanation: 'JSX uses curly braces { } to evaluate JavaScript/TypeScript expressions.',
  },
  'q-2': {
    correctOptionIds: ['opt-2a'],
    explanation: 'Props flow down from parent components to child components.',
  },
  'q-3': {
    correctOptionIds: ['opt-3a'],
    explanation: 'Calling the useState setter updates state and schedules a component re-render.',
  },
  'q-4': {
    correctOptionIds: ['opt-4a'],
    explanation: 'The dependency array tells React which values trigger the effect to re-run.',
  },
};

function loadState(): DemoState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as DemoState;
  } catch {
    // ignore storage parse errors
  }
  return {
    user: null,
    enrollments: [],
    completedLessons: {},
    attempts: {},
    customCourses: [],
  };
}

function saveState(state: DemoState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export const demoEngine = {
  register(email: string, displayName: string): AuthResponse {
    const state = loadState();
    const user: User = {
      id: 'demo-user-1',
      email: email.trim().toLowerCase(),
      display_name: displayName.trim(),
      role: email.includes('admin') ? 'admin' : 'learner',
    };
    state.user = user;
    saveState(state);
    return { user, access_token: 'demo-token' };
  },

  login(email: string, password: string): AuthResponse {
    if (password.length < 4) {
      throw new Error('Invalid email or password');
    }
    const state = loadState();
    const normalized = email.trim().toLowerCase();
    const user: User = {
      id: 'demo-user-1',
      email: normalized,
      display_name: normalized.startsWith('admin') ? 'Course Author' : 'Alex Learner',
      role: normalized.startsWith('admin') ? 'admin' : 'learner',
    };
    state.user = user;
    saveState(state);
    return { user, access_token: 'demo-token' };
  },

  logout(): void {
    const state = loadState();
    state.user = null;
    saveState(state);
  },

  me(): User | null {
    return loadState().user;
  },

  listCourses(topic?: string): CourseSummary[] {
    const state = loadState();
    const all = [...SEED_COURSES, ...state.customCourses];
    if (!topic) return all;
    const q = topic.toLowerCase();
    return all.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.topics.some((t) => t.toLowerCase().includes(q)),
    );
  },

  getCourse(courseId: string): CourseDetail {
    const state = loadState();
    const found = [...SEED_COURSES, ...state.customCourses].find((c) => c.id === courseId);
    if (!found) throw new Error('Course not found');
    return found;
  },

  enroll(courseId: string, levelId?: string): Enrollment {
    const state = loadState();
    if (!state.user) throw new Error('Please sign in first');
    const course = this.getCourse(courseId);
    const chosenLevel =
      course.levels.find((l) => l.id === levelId) ||
      course.levels.find((l) => l.is_default) ||
      course.levels[0];

    const existing = state.enrollments.find((e) => e.course_id === courseId);
    if (existing) {
      existing.selected_level_id = chosenLevel.id;
      saveState(state);
      return existing;
    }

    const enrollment: Enrollment = {
      id: `enr-${Date.now()}`,
      course_id: courseId,
      selected_level_id: chosenLevel.id,
      status: 'active',
      enrolled_at: new Date().toISOString(),
      completed_at: null,
    };
    state.enrollments.push(enrollment);
    saveState(state);
    return enrollment;
  },

  myEnrollments(): Enrollment[] {
    return loadState().enrollments;
  },

  getLesson(lessonId: string): LessonDetail {
    const lesson = SEED_LESSONS[lessonId];
    if (!lesson) throw new Error('Lesson not found');
    return lesson;
  },

  getProgress(courseId: string): CourseProgress {
    const state = loadState();
    const enrollment = state.enrollments.find((e) => e.course_id === courseId);
    if (!enrollment) throw new Error('Not enrolled');
    const course = this.getCourse(courseId);
    const level = course.levels.find((l) => l.id === enrollment.selected_level_id) || course.levels[0];
    const orderedLessons = level.modules.flatMap((m) => m.lessons);
    const completed = state.completedLessons[courseId] || [];
    const total = orderedLessons.length;
    const pct = total > 0 ? Math.round((completed.length / total) * 100) : 0;
    const next = orderedLessons.find((l) => !completed.includes(l.id))?.id || null;
    return {
      course_id: courseId,
      enrollment_id: enrollment.id,
      selected_level_id: level.id,
      completed_lesson_ids: completed,
      total_lessons: total,
      progress_percent: pct,
      course_completed: total > 0 && completed.length >= total,
      next_lesson_id: next,
    };
  },

  completeLesson(courseId: string, lessonId: string): CourseProgress {
    const state = loadState();
    const list = state.completedLessons[courseId] || [];
    if (!list.includes(lessonId)) {
      list.push(lessonId);
      state.completedLessons[courseId] = list;
    }
    const enr = state.enrollments.find((e) => e.course_id === courseId);
    const course = this.getCourse(courseId);
    const level = course.levels.find((l) => l.id === enr?.selected_level_id) || course.levels[0];
    const total = level.modules.flatMap((m) => m.lessons).length;
    if (enr && list.length >= total) {
      enr.status = 'completed';
      enr.completed_at = new Date().toISOString();
    }
    saveState(state);
    return this.getProgress(courseId);
  },

  startAttempt(quizId: string): QuizAttemptResponse {
    const state = loadState();
    const prevCount = Object.values(state.attempts).filter((a) => a.quizId === quizId).length;
    const id = `att-${Date.now()}`;
    state.attempts[id] = { quizId, attemptNumber: prevCount + 1 };
    saveState(state);
    return {
      id,
      quiz_id: quizId,
      attempt_number: prevCount + 1,
      score: null,
      passed: null,
      started_at: new Date().toISOString(),
      submitted_at: null,
      remediation: null,
      feedback: [],
    };
  },

  submitAttempt(attemptId: string, answers: Record<string, string[]>): QuizAttemptResponse {
    const state = loadState();
    const meta = state.attempts[attemptId];
    if (!meta) throw new Error('Attempt not found');
    const lesson = Object.values(SEED_LESSONS).find((l) => l.quiz?.id === meta.quizId);
    if (!lesson?.quiz) throw new Error('Quiz not found');

    let earned = 0;
    let total = 0;
    const missed: string[] = [];
    const feedback = lesson.quiz.questions.map((q) => {
      total += q.points;
      const key = ANSWER_KEYS[q.id];
      const selected = answers[q.id] || [];
      const correct =
        key &&
        selected.length === key.correctOptionIds.length &&
        selected.every((id) => key.correctOptionIds.includes(id));
      if (correct) earned += q.points;
      else missed.push(q.prompt);
      return {
        question_id: q.id,
        correct: Boolean(correct),
        explanation: key?.explanation || '',
      };
    });

    const score = total > 0 ? Math.round((earned / total) * 100) : 0;
    const passed = score >= lesson.quiz.passing_score;

    return {
      id: attemptId,
      quiz_id: meta.quizId,
      attempt_number: meta.attemptNumber,
      score,
      passed,
      started_at: new Date().toISOString(),
      submitted_at: new Date().toISOString(),
      remediation: passed
        ? null
        : `You scored ${score}% (need ${lesson.quiz.passing_score}%). Let's review: ${missed.join(' ')}. Tip: Check the highlighted code demo above and try again!`,
      feedback,
    };
  },

  askTutor(lessonId: string, question: string): TutorAskResponse {
    const lesson = this.getLesson(lessonId);
    const q = question.toLowerCase();
    let answer = `Great question about **${lesson.title}**! `;
    if (q.includes('jsx') || q.includes('brace')) {
      answer +=
        'JSX lets you write HTML-like markup inside TypeScript/JavaScript. Whenever you want to insert a variable or expression, wrap it in `{ curlyBraces }`.';
    } else if (q.includes('state') || q.includes('usestate')) {
      answer +=
        '`useState` gives your component memory across renders. Calling the setter function schedules a fresh render with the updated value.';
    } else if (q.includes('effect') || q.includes('dependency')) {
      answer +=
        '`useEffect` synchronizes your component with external systems. Its dependency array `[dep]` controls exactly when the effect re-runs.';
    } else {
      answer += `Here is the key takeaway: ${lesson.objectives[0]}. Try reading the code example "${lesson.code_examples[0]?.title}" line by line!`;
    }
    return {
      answer,
      provider: 'demo-tutor',
      model: 'grok-demo-simulator',
      fallback_used: false,
    };
  },

  createCourse(title: string, slug: string, description: string, topics: string[]): CourseSummary {
    const state = loadState();
    const course: CourseDetail = {
      id: `course-${Date.now()}`,
      slug,
      title,
      description,
      topics,
      status: 'published',
      levels: [
        {
          id: `lvl-${Date.now()}`,
          name: 'Beginner',
          sequence: 1,
          is_default: true,
          required_score: 70,
          modules: [],
        },
      ],
    };
    state.customCourses.push(course);
    saveState(state);
    return course;
  },
};
